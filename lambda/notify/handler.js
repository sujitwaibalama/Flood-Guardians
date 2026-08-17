/**
 * Notify microservice — used by API Gateway and by SQS.
 * 1) Email via Amazon SNS
 * 2) Archive a JSON copy to Amazon S3
 * Logs JSON lines for CloudWatch (latency, errors).
 */
const { SNSClient, PublishCommand } = require('@aws-sdk/client-sns');
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');

const REGION = process.env.AWS_REGION || 'ap-south-1';
const sns = new SNSClient({ region: REGION });
const s3 = new S3Client({ region: REGION });

function log(event, extra) {
  console.log(JSON.stringify({ service: 'notify', event, ...extra, ts: new Date().toISOString() }));
}

function formatAlert(alert) {
  return {
    kind: 'alert',
    subject: `[Flood Guardians] ${alert.level}: ${String(alert.title || '').slice(0, 70)}`.slice(0, 100),
    message: [
      'Flood Guardians — a warning is now in force.',
      `Level: ${alert.level}`,
      `Area: ${alert.affected_area}`,
      '',
      alert.title,
      '',
      alert.message,
      '',
      'Do not walk or drive through flood water.',
    ].join('\n'),
    alert,
  };
}

function parseBody(raw) {
  if (raw == null) return {};
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function toPayload(body) {
  if (body.subject && body.message) {
    return { kind: body.kind || 'broadcast', subject: body.subject, message: body.message };
  }
  if (body.title && body.level) return formatAlert(body);
  return null;
}

async function deliver(payload) {
  const started = Date.now();
  const topic = process.env.SNS_TOPIC_ARN;
  if (!topic) {
    const err = new Error('SNS_TOPIC_ARN missing');
    err.statusCode = 503;
    throw err;
  }

  const out = await sns.send(
    new PublishCommand({
      TopicArn: topic,
      Subject: String(payload.subject).slice(0, 100),
      Message: String(payload.message).slice(0, 8000),
    })
  );

  let archived = false;
  if (process.env.S3_BUCKET) {
    await s3.send(
      new PutObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: `notices/${new Date().toISOString().slice(0, 10)}/${Date.now()}.json`,
        Body: JSON.stringify({
          payload,
          messageId: out.MessageId,
          at: new Date().toISOString(),
        }),
        ContentType: 'application/json',
      })
    );
    archived = true;
  }

  log('delivered', {
    messageId: out.MessageId,
    archived,
    ms: Date.now() - started,
    kind: payload.kind,
  });
  return { messageId: out.MessageId, archived };
}

function http(statusCode, body) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  };
}

exports.handler = async (event) => {
  // SQS batch
  if (event && Array.isArray(event.Records)) {
    for (const rec of event.Records) {
      const body = parseBody(rec.body);
      const payload = toPayload(body);
      if (!payload) {
        log('skip', { reason: 'bad_payload', id: rec.messageId });
        continue;
      }
      await deliver(payload);
    }
    return { ok: true, count: event.Records.length };
  }

  // API Gateway / Function URL / direct
  const body = event && event.body != null ? parseBody(event.body) : parseBody(event);
  const payload = toPayload(body);
  if (!payload) {
    return http(400, { success: false, message: 'Send subject and message, or a published alert' });
  }

  try {
    const result = await deliver(payload);
    return http(200, { success: true, ...result });
  } catch (err) {
    log('error', { message: err.message });
    return http(err.statusCode || 500, { success: false, message: err.message });
  }
};
