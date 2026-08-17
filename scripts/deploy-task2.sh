#!/usr/bin/env bash
# Deploy Task #2 serverless stack (Lambda, API Gateway, SQS, SNS, S3).
# Needs: AWS CLI + SAM CLI, credentials with permission to create those services.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
STACK="${STACK_NAME:-flood-guardians-task2}"
REGION="${AWS_REGION:-ap-south-1}"

if ! command -v sam >/dev/null 2>&1; then
  echo "Install SAM CLI first: https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html"
  exit 1
fi

echo "Building $STACK in $REGION …"
sam build --template-file template.yaml
sam deploy \
  --stack-name "$STACK" \
  --region "$REGION" \
  --capabilities CAPABILITY_IAM \
  --resolve-s3 \
  --no-confirm-changeset \
  --no-fail-on-empty-changeset

echo
echo "Stack outputs (copy into Elastic Beanstalk environment properties):"
aws cloudformation describe-stacks \
  --stack-name "$STACK" \
  --region "$REGION" \
  --query 'Stacks[0].Outputs' \
  --output table
