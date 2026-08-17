# Task #2 — deploy with Task #1

Serverless notify path (marks: Lambda, API Gateway, SNS, SQS, S3, CloudWatch):

```
Officer publishes a warning  (Elastic Beanstalk / Express)
        │
        ▼
   Amazon SQS  (flood-guardians-notices)
        │
        ▼
   Lambda NotifyWorker
        ├─ Amazon SNS  → email to confirmed Gmail
        └─ Amazon S3   → JSON copy of the notice

Also: API Gateway POST /notify → Lambda NotifyHttp  (same code, for the report)
```

CloudWatch: open the two Lambda log groups after you send a notice. JSON lines include `ms` (latency) and `error`.

---

## 1. Deploy this stack (once)

On a machine with AWS CLI + [SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html):

```bash
export AWS_REGION=ap-south-1
bash scripts/deploy-task2.sh
```

Or first time with prompts: `sam build && sam deploy --guided`

Copy the outputs.

## 2. Put them on Elastic Beanstalk

| EB property | SAM output |
|-------------|------------|
| `AWS_REGION` | Region |
| `SNS_TOPIC_ARN` | SnsTopicArn |
| `SQS_QUEUE_URL` | SqsQueueUrl |
| `S3_BUCKET` | S3BucketName |
| `NOTIFY_LAMBDA_URL` | NotifyApiUrl |

Redeploy / restart the EB environment.

EB instance role also needs `sqs:SendMessage` on that queue if you only set SQS (SAM already lets Lambda read the queue). Attach `aws/web-iam-policy.json` to `aws-elasticbeanstalk-ec2-role`.

## 3. Confirm email

Staff → **Email** → invite people. Each Gmail must click Amazon’s confirm link.

## 4. Screenshots for the Word report

- CloudFormation / SAM stack resources  
- API Gateway route `POST /notify`  
- Two Lambda functions  
- SQS queue + SNS topic + S3 bucket  
- CloudWatch log stream after publish (look for `"event":"delivered"`)  
- Public site + Staff Email page working  

## 5. If SAM is not installed yet

You can still deploy Task #1 (EB + RDS) today. Task #2 stack can go up the same week; the website stays up with notify **off** until the env vars are set.
