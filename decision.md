# WarmthLink — Architectural & Technical Decisions

> Living decision log documenting choices made, alternatives rejected, and technical/cost rationale.

## 1. AWS Cost & Infrastructure Decisions (`$0` Target)

| Decision | Chosen Option | Alternative Rejected | Why We Chose This |
| :--- | :--- | :--- | :--- |
| **Secret Storage** | AWS SSM Parameter Store (Standard `SecureString`) + IAM `kms:Decrypt` conditioned on `kms:ViaService: ssm.<region>.amazonaws.com` | AWS Secrets Manager / Custom KMS Key | Secrets Manager costs `$0.40/secret/mo` with no permanent free tier; SSM Standard + AWS-managed key costs `$0`. |
| **API Entry Point** | Amazon API Gateway HTTP API (v2) with stage throttling (`20 req/s`, burst `40`) | REST API / ALB / AWS WAF | HTTP API includes 1M calls/mo (12-mo free tier) and avoids ALB/WAF monthly fees (`$5+/mo`). |
| **Compute** | AWS Lambda (Python 3.12, `arm64`, 256 MB, FastAPI + Mangum `lifespan="off"`) | EC2 / ECS / Fargate | Always Free (`1M req + 400k GB-s/mo`). `arm64` lowers compute cost ~20%; `boto3` excluded from zip to shrink cold starts. |
| **Networking** | No VPC / No NAT Gateway for Lambda | Lambda inside private VPC + NAT | NAT Gateways cost `~$32/mo`; DynamoDB, S3, SSM, Groq, and Nominatim are all reachable over HTTPS without a VPC. |
| **Database** | Amazon DynamoDB Provisioned (`18 RCU / 18 WCU` total across 3 tables + GSIs) | RDS / Aurora / On-Demand DynamoDB | Stays strictly inside Always Free `25 RCU / 25 WCU / 25 GB` allowance. |
| **File Storage** | Private Amazon S3 + 60s Presigned PUT + 7-day lifecycle expiration | Public S3 / Lambda upload proxy | Keeps bucket 100% private, enforces MIME/5 MB validation, and stays below the 5 GB free limit. |
| **Observability** | CloudWatch Logs (`RetentionInDays: 7`) + PII-scrubbing JSON formatter | Default "Never Expire" retention | Stays within 5 GB/mo Always Free limit and prevents PII leaks into logs. |

## 2. Security, Privacy & Auth Decisions
- **Cognito Groups for RBAC:** `requester`, `donor`, `volunteer`, and `admin` are stored as Cognito Groups (`cognito:groups` JWT claim). Self-registered users default to `requester` and cannot escalate privileges via mutable attributes.
- **Dedicated Authorized Detail Route (`GET /api/requests/{id}/authorized`):** Keeps `GET /api/requests/{id}` public and always redacted while allowing API Gateway's built-in Cognito JWT Authorizer to verify tokens at the edge for authorized address reveal (assigned volunteer, requester, or admin).
- **`amazon-cognito-identity-js` v10 with `sessionStorageAdapter`:** Zero Amplify/AWS SDK bloat; stores tokens in `sessionStorage` instead of `localStorage` so sessions clear when the browser tab closes.
- **Strict API Client & Amplify Security Headers:** `apiClient.ts` enforces HTTPS outside localhost, rejects absolute URLs (preventing Bearer JWT leakage), and sanitizes 5xx errors. `amplify.yml` applies `HSTS`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Permissions-Policy`.
- **Two-Layer Location Privacy:** Coordinates are rounded to 2 decimal places (`~700m–1.1km` grid) on both backend and frontend. Public maps render shaded 700m `<Circle>` zones only; exact delivery details require explicit click-to-reveal even for authorized users.

## 3. Local Development, Testing & Integration Decisions
- **`InMemoryRepository` (Local Zero-AWS Mode):** Enabled strictly when `ENV=local` and `USE_IN_MEMORY_DB=true` so the entire FastAPI + React stack can be tested locally without AWS credentials or DynamoDB Local. Production rejects `X-Dev-User-Id` / `X-Dev-User-Groups` headers completely.
- **Contract Alignment:** Standardized `filename` (`POST /api/uploads/presign`) and `languageHint` (`POST /api/ai/parse`) across Pydantic schemas, TypeScript types, and hooks.
- **Unified App Shell & Single Footer:** Moved `<AppFooter />` exclusively into `AppShell.tsx` and removed nested `<main>` tags from individual pages to prevent duplicate footers and accessibility landmark violations.
- **Vite Vendor Chunk Splitting:** Separated `react-vendor`, `query-forms`, `maps-vendor`, `charts-vendor`, and `cognito-vendor` bundles to improve caching on Amplify Hosting.
- **Backend Nominatim Proxy:** Proxies geocoding via FastAPI with `User-Agent: WarmthLink/1.0`, 1 req/sec throttle, and caching to comply with OSM Nominatim policy.

## 4. Product Design & UX Decisions
- **Alpine Twilight Palette (`#0F223D` / `#EDF3F8` / `#C43E3E` / `#E09F3E`):** Upgraded from the initial pale warm-cream palette to a crisp, high-contrast winter palette with Midnight Winter Blue navigation, Glacier Ice workspace canvas, Winter Cranberry primary actions, and Frosted Amber highlights.
- **Editorial, De-Boxed UI Hierarchy:** Replaced pill/tag badge clouds, boxed filter containers, and repetitive card grids with clean typography, colored status dots, borderless metric strips, divided lists, and underline tabs—reserving rounded filled buttons strictly for primary actions and using borderless arrow links for secondary navigation.
- **Visitor-Focused Home Page:** Moved internal Recharts analytics off the public homepage (into the Coordinator Desk `/admin`) and led `/` with an editorial winter community photograph, live actionable neighbor requests, and clear role pathways.
- **Plain Human Language:** Removed cloud/auth implementation jargon (`JWT`, `S3`, `Cognito`, `presigned URLs`, `assignedVolunteerId`) and repetitive disclaimer pills from user-facing pages so everyday neighbors can focus cleanly on their task.
