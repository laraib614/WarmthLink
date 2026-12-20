<#
.SYNOPSIS
    Cleanly deletes 100% of WarmthLink AWS resources after hackathon judging so $0 remains billed.
.USAGE
    .\scripts\teardown_aws.ps1
    .\scripts\teardown_aws.ps1 -Region ap-southeast-2
#>

param(
    [string]$Region = "ap-southeast-2",
    [string]$StackName = "warmthlink-prod",
    [string]$AmplifyAppName = "warmthlink-web",
    [string]$SsmParamName = "/warmthlink/prod/groq-api-key"
)

$ErrorActionPreference = "Continue"

Write-Host "============================================================" -ForegroundColor Yellow
Write-Host " WarmthLink FULL AWS TEARDOWN ($Region)" -ForegroundColor Yellow
Write-Host "============================================================" -ForegroundColor Yellow
Write-Host "This will permanently delete:"
Write-Host "  - AWS Amplify app named: $AmplifyAppName"
Write-Host "  - CloudFormation stack: $StackName (Cognito, DynamoDB, S3, API Gateway, Lambda, Logs)"
Write-Host "  - SAM managed artifact bucket stack (aws-sam-cli-managed-default)"
Write-Host "  - SSM Parameter Store secret: $SsmParamName"
Write-Host ""

$confirm = Read-Host "Type DELETE to permanently remove all WarmthLink AWS resources"
if ($confirm -ne "DELETE") {
    Write-Host "Aborted. No AWS resources were modified." -ForegroundColor Cyan
    exit 0
}

Write-Host "`n1/5 Deleting AWS Amplify app ($AmplifyAppName)..." -ForegroundColor Cyan
$appId = (aws amplify list-apps --region $Region --query "apps[?name=='$AmplifyAppName'].appId | [0]" --output text 2>$null)
if ($appId -and $appId -ne "None") {
    aws amplify delete-app --app-id $appId --region $Region
    Write-Host "  Deleted Amplify app: $appId"
} else {
    Write-Host "  No Amplify app found named $AmplifyAppName."
}

Write-Host "`n2/5 Emptying private uploads S3 bucket (if present)..." -ForegroundColor Cyan
$uploadsBucket = (aws cloudformation describe-stacks --stack-name $StackName --region $Region --query "Stacks[0].Outputs[?OutputKey=='UploadsBucketName'].OutputValue | [0]" --output text 2>$null)
if ($uploadsBucket -and $uploadsBucket -ne "None") {
    aws s3 rm "s3://$uploadsBucket" --recursive --region $Region
}

Write-Host "`n3/5 Deleting SAM / CloudFormation backend stack ($StackName)..." -ForegroundColor Cyan
aws cloudformation delete-stack --stack-name $StackName --region $Region
Write-Host "Waiting for stack deletion to complete..."
aws cloudformation wait stack-delete-complete --stack-name $StackName --region $Region

Write-Host "`n4/5 Emptying & removing SAM managed deployment bucket (including object versions)..." -ForegroundColor Cyan
$samBucket = (aws cloudformation describe-stacks --stack-name "aws-sam-cli-managed-default" --region $Region --query "Stacks[0].Outputs[?OutputKey=='SourceBucket'].OutputValue | [0]" --output text 2>$null)
if ($samBucket -and $samBucket -ne "None") {
    $py = ".\backend\.venv\Scripts\python.exe"
    if (Test-Path $py) {
        & $py -c "import boto3, sys; b = boto3.resource('s3', region_name=sys.argv[1]).Bucket(sys.argv[2]); b.object_versions.delete(); print('Emptied versioned bucket:', sys.argv[2])" $Region $samBucket
    } else {
        aws s3 rm "s3://$samBucket" --recursive --region $Region 2>$null
    }
    aws cloudformation delete-stack --stack-name "aws-sam-cli-managed-default" --region $Region 2>$null
}

Write-Host "`n5/5 Deleting SSM Parameter Store Groq key ($SsmParamName)..." -ForegroundColor Cyan
aws ssm delete-parameter --name $SsmParamName --region $Region 2>$null

Write-Host "`n============================================================" -ForegroundColor Green
Write-Host " Teardown Complete!" -ForegroundColor Green
Write-Host "============================================================" -ForegroundColor Green
Write-Host "Final manual security step:"
Write-Host "  - Open AWS IAM -> Users -> warmthlink-deployer -> Security credentials -> Delete access key (or delete user)."
Write-Host "  - Keep your WarmthLink-ZeroSpend-Alert budget active (free) to confirm $0 spend."
