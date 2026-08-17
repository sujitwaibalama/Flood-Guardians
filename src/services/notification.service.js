/**
 * Amazon SNS email notices.
 * If SNS_TOPIC_ARN is missing, every call is a safe no-op so local/dev still works.
 */
const { query } = require('../config/db');
const env = require('../config/env');

let snsClient = null;

function isConfigured() {
  return Boolean(env.aws.snsTopicArn);
}

function canSend() {
  return Boolean(env.aws.sqsQueueUrl || env.aws.notifyLambdaUrl || env.aws.snsTopicArn);
}

async function getSns() {
  if (!isConfigured()) return null;
  if (snsClient) return snsClient;
  const { SNSClient } = require('@aws-sdk/client-sns');
  snsClient = new SNSClient({ region: env.aws.region });
  return snsClient;
}

function formatAlertMessage(alert) {
  const subject = `[Flood Guardians] ${alert.level}: ${String(alert.title || '').slice(0, 70)}`;
  const message = [
    'Flood Guardians — a warning is now in force.',
    '',
    `Level: ${alert.level}`,
    `Area: ${alert.affected_area}`,
    '',
    alert.title,
    '',
    alert.message,
    '',
    'Do not walk or drive through flood water. Use a listed shelter if you must leave.',
    'Open the site for the latest board and shelters.',
  ].join('\n');
  return { subject: subject.slice(0, 100), message };
}

async function archiveNotice(payload) {
  if (!env.aws.s3Bucket) return;
  try {
    const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
    const s3 = new S3Client({ region: env.aws.region });
    await s3.send(
      new PutObjectCommand({
        Bucket: env.aws.s3Bucket,
        Key: `notices/${Date.now()}.json`,
        Body: JSON.stringify({ ...payload, at: new Date().toISOString() }),
        ContentType: 'application/json',
      })
    );
  } catch (err) {
    console.error('[notification] S3 archive skipped:', err.message);
  }
}

async function enqueueSqs(payload) {
  const { SQSClient, SendMessageCommand } = require('@aws-sdk/client-sqs');
  const sqs = new SQSClient({ region: env.aws.region });
  const out = await sqs.send(
    new SendMessageCommand({
      QueueUrl: env.aws.sqsQueueUrl,
      MessageBody: JSON.stringify(payload),
    })
  );
  console.log(JSON.stringify({ service: 'web', event: 'notice_queued', id: out.MessageId }));
  return { sent: true, queued: true, messageId: out.MessageId, via: 'sqs' };
}

async function publishToTopic(subject, message) {
  const payload = {
    kind: 'broadcast',
    subject: String(subject || 'Flood Guardians').slice(0, 100),
    message: String(message || '').slice(0, 8000),
  };

  if (env.aws.sqsQueueUrl) {
    return enqueueSqs(payload);
  }

  if (env.aws.notifyLambdaUrl) {
    const res = await fetch(env.aws.notifyLambdaUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const body = await res.json().catch(() => ({}));
    return { sent: res.ok, messageId: body.messageId, reason: body.message, via: 'lambda' };
  }

  if (!isConfigured()) {
    console.log(`[notification] cloud notify off — would send: ${payload.subject}`);
    return { sent: false, reason: 'Set SQS_QUEUE_URL, NOTIFY_LAMBDA_URL, or SNS_TOPIC_ARN' };
  }

  const client = await getSns();
  const { PublishCommand } = require('@aws-sdk/client-sns');
  const out = await client.send(
    new PublishCommand({
      TopicArn: env.aws.snsTopicArn,
      Subject: payload.subject,
      Message: payload.message,
    })
  );
  await archiveNotice({ via: 'sns', payload, messageId: out.MessageId });
  return { sent: true, messageId: out.MessageId, via: 'sns' };
}

async function publishAlertNotification(alert) {
  try {
    const { subject, message } = formatAlertMessage(alert);
    return await publishToTopic(subject, message);
  } catch (err) {
    console.error('[notification] publish failed:', err.message);
    return { sent: false, reason: err.message };
  }
}

async function sendBroadcast({ subject, message }) {
  if (!subject || !message) {
    const error = new Error('Subject and message are required');
    error.status = 400;
    throw error;
  }
  return publishToTopic(subject, message);
}

async function subscribeEmail(email) {
  if (!isConfigured()) {
    return { status: 'none', subscriptionArn: null, reason: 'SNS_TOPIC_ARN not set' };
  }

  const client = await getSns();
  const { SubscribeCommand } = require('@aws-sdk/client-sns');
  const out = await client.send(
    new SubscribeCommand({
      TopicArn: env.aws.snsTopicArn,
      Protocol: 'email',
      Endpoint: email,
      ReturnSubscriptionArn: true,
    })
  );

  const arn = out.SubscriptionArn || null;
  const pending = !arn || arn === 'pending confirmation';
  return {
    status: pending ? 'pending' : 'subscribed',
    subscriptionArn: pending ? null : arn,
  };
}

async function subscribeUser(userId) {
  const rows = await query(
    'SELECT id, email, notify_status, sns_subscription_arn FROM users WHERE id = ?',
    [userId]
  );
  if (!rows.length) {
    const error = new Error('User not found');
    error.status = 404;
    throw error;
  }

  try {
    const result = await subscribeEmail(rows[0].email);
    await query(
      'UPDATE users SET notify_status = ?, sns_subscription_arn = ? WHERE id = ?',
      [result.status, result.subscriptionArn, userId]
    );
    return { email: rows[0].email, ...result };
  } catch (err) {
    await query('UPDATE users SET notify_status = ? WHERE id = ?', ['failed', userId]);
    console.error('[notification] subscribe failed:', err.message);
    return { email: rows[0].email, status: 'failed', reason: err.message };
  }
}

async function refreshSubscriptionStatuses() {
  if (!isConfigured()) {
    return { configured: false, pending: 0, subscribed: 0 };
  }

  const client = await getSns();
  const { ListSubscriptionsByTopicCommand } = require('@aws-sdk/client-sns');
  const live = [];
  let next = undefined;
  do {
    const page = await client.send(
      new ListSubscriptionsByTopicCommand({
        TopicArn: env.aws.snsTopicArn,
        NextToken: next,
      })
    );
    live.push(...(page.Subscriptions || []));
    next = page.NextToken;
  } while (next);

  const byEmail = new Map();
  live.forEach((sub) => {
    if (!sub.Endpoint) return;
    const email = String(sub.Endpoint).toLowerCase();
    const confirmed = sub.SubscriptionArn && sub.SubscriptionArn !== 'PendingConfirmation';
    byEmail.set(email, {
      status: confirmed ? 'subscribed' : 'pending',
      arn: confirmed ? sub.SubscriptionArn : null,
    });
  });

  const users = await query('SELECT id, email FROM users');
  let pending = 0;
  let subscribed = 0;
  for (const user of users) {
    const hit = byEmail.get(String(user.email).toLowerCase());
    if (!hit) continue;
    await query(
      'UPDATE users SET notify_status = ?, sns_subscription_arn = ? WHERE id = ?',
      [hit.status, hit.arn, user.id]
    );
    if (hit.status === 'subscribed') subscribed += 1;
    if (hit.status === 'pending') pending += 1;
  }

  return { configured: true, pending, subscribed, topic: env.aws.snsTopicArn };
}

function publicStatus() {
  return {
    configured: canSend(),
    region: env.aws.region,
    sns: env.aws.snsTopicArn ? 'ready' : 'off',
    sqs: env.aws.sqsQueueUrl ? 'ready' : 'off',
    s3: env.aws.s3Bucket ? 'ready' : 'off',
    lambda: env.aws.notifyLambdaUrl ? 'ready' : 'off',
  };
}

module.exports = {
  isConfigured,
  canSend,
  publishAlertNotification,
  sendBroadcast,
  subscribeUser,
  refreshSubscriptionStatuses,
  publicStatus,
};
