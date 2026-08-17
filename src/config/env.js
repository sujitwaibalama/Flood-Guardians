require('dotenv').config();

const nodeEnv = process.env.NODE_ENV || 'development';
const isProd = nodeEnv === 'production';

const jwtSecret = process.env.JWT_SECRET || '';
if (isProd && jwtSecret.length < 32) {
  console.error('FATAL: Set JWT_SECRET to a random string of at least 32 characters before deploying.');
  process.exit(1);
}

const env = {
  nodeEnv,
  isProd,
  port: Number(process.env.PORT) || 3000,
  host: process.env.HOST || '0.0.0.0',
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'flood_guardians',
    ssl: parseSsl(),
  },
  jwt: {
    secret: jwtSecret || 'dev_only_change_me_in_production_32chars',
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  },
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || '',
  },
  aws: {
    region: process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION || 'ap-south-1',
    snsTopicArn: process.env.SNS_TOPIC_ARN || '',
    s3Bucket: process.env.S3_BUCKET || '',
    notifyLambdaUrl: process.env.NOTIFY_LAMBDA_URL || '',
    sqsQueueUrl: process.env.SQS_QUEUE_URL || '',
  },
};

if (isProd && (!env.db.host || !env.db.user || !env.db.database)) {
  console.error('FATAL: DB_HOST, DB_USER, and DB_NAME are required in production.');
  process.exit(1);
}

function parseSsl() {
  const flag = String(process.env.DB_SSL || '').toLowerCase();
  const host = process.env.DB_HOST || '';
  const inferred = isProd && host.includes('rds.amazonaws.com');
  const enabled = flag === 'true' || flag === '1' || (flag !== 'false' && inferred);
  if (!enabled) return undefined;
  return {
    rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false',
  };
}

module.exports = env;
