# WarmthLink — Architectural & Technical Decisions

> Living log of key decisions made, alternatives considered, and why each choice was selected.

## 1. AWS Cost & Infrastructure Decisions

| Decision | Chosen Option | Alternative Rejected | Why We Chose This |
| :--- | :--- | :--- | :--- |
| **Secret Storage** | AWS SSM Parameter Store (Standard `SecureString`) | AWS Secrets Manager | Secrets Manager has no permanent free tier (`$0.40/secret/mo`). SSM Standard is `$0` and uses AWS-managed KMS. |
| **API Entry Point** | Amazon API Gateway HTTP API (v2) | API Gateway REST API / ALB | HTTP API has 1M free calls/mo (12-month free tier) and is ~71% cheaper after (`$1/M` vs `$3.50/M`), with built-in JWT authorizer. |
| **Compute** | AWS Lambda (Python 3.12, `arm64`, FastAPI + Mangum) | EC2 / ECS / Fargate | Serverless pay-per-use fits Always Free tier (1M requests + 400k GB-s/mo). `arm64` gives ~20% lower compute usage. |
| **Networking** | No VPC / No NAT Gateway for Lambda | Lambda inside private VPC + NAT | NAT Gateways cost `~$32/mo`. DynamoDB, S3, SSM, Groq, and Nominatim are all reachable over HTTPS without a VPC. |
| **Database** | Amazon DynamoDB (Provisioned ≤ 25 RCU / ≤ 25 WCU total) | RDS / Aurora / On-Demand DynamoDB | 25 RCU + 25 WCU + 25 GB is **Always Free** on DynamoDB. RDS/Aurora incur hourly charges. |
| **File Storage** | Private Amazon S3 + short-lived Presigned URLs + 7-day lifecycle | Public S3 / Lambda file proxy | Keeps bucket 100% private, enforces MIME/size limits, and avoids Lambda payload limits. |
| **Rate Limiting** | HTTP API Stage Throttling + DynamoDB per-user counter on `/ai/*` | AWS WAF | AWS WAF costs `$5+/mo` + rule fees. Stage throttling + DynamoDB counters cost `$0`. |
| **Logging** | CloudWatch Logs with **7-day retention** + PII scrubbing | Default "Never Expire" retention | Prevents log storage creep beyond the 5 GB/mo Always Free limit and protects user PII. |

## 2. Security & Privacy Decisions
- **Cognito Groups for RBAC (`requester`, `donor`, `volunteer`, `admin`):** Prevents users from self-assigning `admin` or `volunteer` roles via mutable attributes during sign-up.
- **JWT Verification at API Gateway:** API Gateway HTTP API's built-in JWT Authorizer rejects invalid tokens before Lambda is invoked, saving compute and cold starts.
- **Location Redaction:** Public endpoints return only rounded/jittered `approxLat`/`approxLng` (~500m–1km) and `neighborhood`. `exactAddress` is returned only to the assigned volunteer, the requester, or an admin.

## 3. Application & Team Decisions
- **Backend Nominatim Proxy:** Browser `fetch` cannot set a custom `User-Agent` header and typing can violate Nominatim's 1 req/sec policy. Proxying via FastAPI (`POST /api/geocode`) with caching keeps us compliant.
- **No `axios` on Frontend:** Removed `axios` in favor of a typed native `fetch` wrapper with TanStack Query to reduce bundle size.
- **Name-Based Branches + Strict Folder Ownership:** Prevents merge conflicts across the 3-person team while allowing parallel frontend/backend development via shared TypeScript/Pydantic contracts.
