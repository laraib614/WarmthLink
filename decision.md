# WarmthLink — Architectural & Technical Decisions

> Living decision log documenting choices made, alternatives rejected, and technical/cost rationale.

## 1. AWS Cost & Infrastructure Decisions (`$0` Target)

| Decision | Chosen Option | Alternative Rejected | Why We Chose This |
| :--- | :--- | :--- | :--- |
| **Deployment Region** | `ap-southeast-2` (Sydney) | `ap-south-1` / `us-east-1` | Organization sandbox SCP restricts active resources strictly to `ap-southeast-2`; all 9 stack services are natively supported there. |
| **Secret Storage** | AWS SSM Parameter Store (Standard `SecureString`) + IAM `kms:Decrypt` conditioned on `kms:ViaService: ssm.<region>.amazonaws.com` | AWS Secrets Manager / Custom KMS Key | Secrets Manager costs `$0.40/secret/mo` with no permanent free tier; SSM Standard + AWS-managed key costs `$0`. |
| **API Entry Point** | Amazon API Gateway HTTP API (v2) with stage throttling (`20 req/s`, burst `40`) and single-origin CORS | REST API / ALB / AWS WAF | HTTP API includes 1M calls/mo (12-mo free tier) and avoids ALB/WAF monthly fees (`$5+/mo`). |
| **Compute** | AWS Lambda (Python 3.12, Graviton `arm64`, 256 MB, FastAPI + Mangum `lifespan="off"`) | EC2 / ECS / Fargate | Always Free (`1M req + 400k GB-s/mo`). `arm64` lowers compute cost ~20%; `boto3` excluded from zip (~10.3 MB bundle, ~131 MB RAM used). |
| **Zero-Docker Packaging** | `scripts/build_lambda.py` using `pip --platform manylinux2014_aarch64 --python-version 3.12 --only-binary=:all:` | Requiring Docker Desktop on Windows | Produces verified Linux `arm64` `pydantic_core` `.so` wheels in ~15 seconds on Windows without a 1 GB Docker/WSL2 setup. |
| **Networking** | No VPC / No NAT Gateway for Lambda | Lambda inside private VPC + NAT | NAT Gateways cost `~$32/mo`; DynamoDB, S3, Cognito, SSM, Groq, and Nominatim are all reachable over TLS without a VPC. |
| **Database** | Amazon DynamoDB Provisioned (`18 RCU / 18 WCU` total across 3 tables + 3 GSIs) | RDS / Aurora / Extra Role Table | Stays strictly inside Always Free `25 RCU / 25 WCU / 25 GB`. Role approval requests reuse `RateLimitsTable` (`pk="ROLE_REQ#<sub>"`, no `ttl`) at `$0` extra capacity. |
| **File Storage** | Private Amazon S3 + 60s Presigned PUT + 7-day lifecycle expiration | Public S3 / Lambda upload proxy | Keeps bucket 100% private, enforces MIME/5 MB validation, and stays well below the 5 GB free limit. |
| **Observability & Teardown** | CloudWatch Logs (`RetentionInDays: 7`) + PII-scrubbing JSON formatter + `$0.01` AWS Budget + `scripts/teardown_aws.ps1` | Never-expire logs / manual deletion | Stays within 5 GB Always Free limit, prevents PII leaks, alerts on any spend, and deletes versioned S3 buckets cleanly post-hackathon. |

## 2. Security, Privacy & Auth Decisions
- **Cognito Groups + Lead Admin Approval Workflow:** `requester`, `donor`, `volunteer`, and `admin` are stored as Cognito Groups (`cognito:groups` JWT claim). Self-registered users start as `requester` and may submit a role application for `donor`, `volunteer`, or `admin`. Only an authenticated `admin` can approve applications via `PATCH /api/role-requests/{user_sub}`, invoking least-privilege `cognito-idp:AdminAddUserToGroup` scoped strictly to our single User Pool ARN.
- **Dedicated Authorized Detail Route (`GET /api/requests/{id}/authorized`):** Keeps `GET /api/requests/{id}` public and always redacted while allowing API Gateway's built-in Cognito JWT Authorizer to verify tokens at the edge for authorized address reveal (assigned volunteer, requester, or admin).
- **`amazon-cognito-identity-js` v10 with `sessionStorageAdapter`:** Zero Amplify/AWS SDK bloat; stores tokens in `sessionStorage` instead of `localStorage` so sessions clear when the browser tab closes.
- **Strict API Client & Amplify Security Headers:** `apiClient.ts` enforces HTTPS outside localhost, rejects absolute URLs (preventing Bearer JWT leakage), and sanitizes 5xx errors. Amplify applies `HSTS`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Permissions-Policy`, plus SPA `200` rewrite rules.
- **Two-Layer Location Privacy:** Coordinates are rounded to 2 decimal places (`~780m–1.1km` grid) on both backend and frontend. Public maps render shaded 700m `<Circle>` zones only; exact delivery details require explicit click-to-reveal even for authorized users.

## 3. AI, Geocoding & Local Development Decisions
- **Groq Free-Tier Model Resilience (`qwen/qwen3.8-27b` → `openai/gpt-oss-20b` → deterministic fallback):** Switched from deprecated `llama-3.1-8b-instant` to active `qwen/qwen3.8-27b` with explicit `max_tokens` caps (preventing 8,000 TPM burst `429`s), automatic secondary free-model fallback (`openai/gpt-oss-20b`), per-user DynamoDB daily cap (`20/day`), and deterministic fallback so the app never returns a 500 if AI quota is hit.
- **Polished Multilingual Description Generation:** Quick-Fill converts rough or mixed-language notes (including Hinglish/Hindi/Urdu) into a respectful 2–3 sentence English description that populates the form's Description field directly upon user approval.
- **`InMemoryRepository` (Local Zero-AWS Mode):** Enabled strictly when `ENV=local` and `USE_IN_MEMORY_DB=true` so FastAPI + React can be tested offline without AWS credentials. Production rejects `X-Dev-User-Id` / `X-Dev-User-Groups` headers completely.
- **Backend Nominatim Proxy:** Proxies geocoding via FastAPI with `User-Agent: WarmthLink/1.0`, 1 req/sec throttle, and caching to comply with OSM Nominatim usage policy.

## 4. Product Design & UX Decisions
- **Alpine Twilight Palette (`#0F223D` / `#EDF3F8` / `#C43E3E` / `#E09F3E`):** Crisp winter palette with Midnight Winter Blue navigation, Glacier Ice workspace canvas, Winter Cranberry primary actions, and Frosted Amber highlights.
- **Modern Balanced Surface Hierarchy:** Clean `rounded-xl`/`rounded-2xl` white cards with subtle elevation and tinted icon tiles paired with clean non-pill typography inside cards (colored status dots, borderless metric strips, underline tabs, filled primary buttons vs. clean arrow links).
- **Single Unified Role-Aware Header:** Signed-out visitors see public navigation (`Home`, `Community Needs`, `Area Map`, `How It Works`, `Sign In`). Signing in replaces those links directly in the single Midnight Blue header with that role's workspace tools, and signing out redirects cleanly back to Home (`/`).
- **Visitor-Focused Home Page & Plain Language:** Internal Recharts analytics live in `/admin`; `/` leads with a bespoke golden-hour hero photo and live open neighbour requests. Technical jargon (`JWT`, `S3`, `Cognito`, `presigned URLs`) is kept out of user-facing copy, and British/Indian English (`neighbour` / `neighbourhood`) is used consistently across all pages.
