# WarmthLink — Hackathon Submission Writeup

- **Live Application:** https://warmthlink.d35m2n0iy5p4vj.amplifyapp.com
- **Public Repository:** https://github.com/laraib614/WarmthLink
- **Team:** Muhammad Laraib Jamal (`laraib`), Nadeem Siddique (`nadeem`), Huzaifa Irfan (`huzaifa`)

---

## 1. The Problem

Every winter, families, elderly residents, and local shelters urgently need blankets, warm coats, safe heating, and pantry essentials. Today, neighbourhood aid is usually coordinated through informal messaging groups and shared spreadsheets, creating three critical failures:

1. **Privacy & Safety Exposure:** People asking for help are forced to share home addresses and phone numbers in public chats or loosely shared sheets, discouraging vulnerable households from seeking aid.
2. **Unstructured & Multilingual Requests:** Urgent requests arrive as rough, mixed-language messages (such as Hindi/Hinglish, Urdu, or regional phrasing), making it slow for coordinators and donors to see exactly what items are needed and where.
3. **Unverified Roles & Coordination Chaos:** Without clear separation between requesters, donors, vetted volunteers, and coordinators, items are duplicated, missed, or left undelivered.

---

## 2. The Build — What We Built & Why

**WarmthLink** is a production-deployed, privacy-first community winter-aid coordination platform built with a **React 19 + TypeScript + Tailwind CSS v4** frontend (**Alpine Twilight** visual design system) and a **Python 3.12 + FastAPI + Mangum** serverless backend.

### Core Capabilities

- **Two-Layer Location Privacy:** Every submitted location is rounded to 2 decimal places (~780 m – 1.1 km precision) on both client and server. Public listings (`/browse`) and interactive OpenStreetMap/Leaflet maps (`/map`) show **general shaded neighbourhood zones only**. Exact street addresses and drop-off notes are stripped from all public endpoints and unlocked strictly via `GET /api/requests/{id}/authorized` for the assigned volunteer, requester, or Lead Coordinator—behind an explicit click-to-reveal toggle.
- **Advisory Multilingual AI Quick-Fill (Groq Free Tier):** Neighbours can describe what they need in plain, everyday, or mixed-language text (including Hinglish, Hindi, Urdu, Arabic, French, or Spanish). The backend calls Groq (`qwen/qwen3.8-27b` with automatic `openai/gpt-oss-20b` + deterministic fallback) to draft a clean title, category, item list, advisory urgency level, and a respectful 2–3 sentence English description. **AI outputs are strictly advisory (`advisory: true`)**—users explicitly review before filling the form, and real human coordinators make every approval and assignment decision.
- **Zero-Trust Role Lock & Lead Admin Approval:** Users choose their desired role at sign-up (**Requester**, **Donor**, **Volunteer Driver**, or **Coordinator**). Newly registered accounts start strictly **browse-only (`groups = []`)**—every mutating API, AI, geocode, and S3 upload route returns `403 Forbidden` until the **Lead Coordinator** approves their application in `/admin`, which assigns their real **Amazon Cognito Group** server-side.
- **Role-Aware Navigation & Clean UX:** Signing in dynamically replaces public site navigation (`Home`, `Community Needs`, `Area Map`, `How It Works`) with role-specific workspace tools (`Dashboard`, `Coordinator Desk`, `My Deliveries`, `Ask for Help`, `Browse Needs`), and signing out returns cleanly to the public home page.
- **Real Data Only:** All dashboard counters and Coordinator Desk Recharts breakdowns compute directly from live DynamoDB records—no mock or hardcoded statistics.

### Verification & Security Hardening
- **Backend (`pytest`):** `11/11` unit & security tests passing (unassigned-account `403` enforcement, RBAC isolation, URL path regex validation, cross-user S3 `attachmentKey` IDOR blocking, DynamoDB public field projections, prompt-injection enum sanitization, production Swagger disablement, `Cache-Control: no-store` headers, PII log scrubbing, Cognito approval flow).
- **Frontend (`vitest` & Bundle Optimization):** `31/31` tests across `10` suites passing (open-redirect/backslash/protocol blocking, safe request ID validation, S3 HTTPS host verification, role-aware navigation). Route-level `React.lazy` splitting reduced the initial bundle by **43%** (`535 kB` → `303 kB`, zero chunk warnings) with production source maps disabled and a strict **Content-Security-Policy (CSP)** enforced on AWS Amplify.
- **Live Production Verification:** Verified live against `ap-southeast-2` covering Amplify SPA routing & security headers, CORS isolation, Cognito JWT RBAC, live Groq Hinglish-to-English extraction & Hindi translation, 60-second private S3 presigned PUT URLs, live Cognito `AdminAddUserToGroup` approval, and PII-free CloudWatch Logs.

---

## 3. Where AWS Fits — Services Used & Why We Chose Each

WarmthLink is architected as a **100% serverless, Infrastructure-as-Code (`infra/template.yaml`) AWS stack** engineered to run inside **AWS Free Tier / Always Free allowances** with zero always-on paid infrastructure.

```text
Browser ──► AWS Amplify Hosting (React 19 + Vite SPA + Security Headers)
   ├──► Amazon Cognito User Pool (SRP Auth + 4 RBAC Groups)
   ├──► Private Amazon S3 (Direct 60s Presigned PUT, Public Access Blocked, 7-day expiry)
   └──► Amazon API Gateway HTTP API v2 (Cognito JWT Authorizer + 20/40 Throttling + Strict CORS)
           └──► AWS Lambda (Python 3.12, Graviton arm64, 256 MB, FastAPI + Mangum)
                   ├──► Amazon DynamoDB (3 Provisioned Tables, 18/25 Free-Tier RCU/WCU)
                   ├──► AWS SSM Parameter Store (Standard SecureString = $0 for GROQ_API_KEY)
                   ├──► Amazon Cognito Admin API (Scoped AdminAddUserToGroup on Admin Approval)
                   ├──► Groq API (qwen/qwen3.8-27b + openai/gpt-oss-20b fallback) & OSM Nominatim
                   └──► Amazon CloudWatch Logs (7-day retention, PII-scrubbed JSON)
```

| AWS Service | What It Does in WarmthLink | Why We Chose It (Technical & Cost Reason) |
| :--- | :--- | :--- |
| **AWS Amplify Hosting** | Serves the production React 19 + Vite SPA over HTTPS with SPA `200` rewrites and security headers (`HSTS`, `X-Frame-Options: DENY`, `nosniff`, `Permissions-Policy`). | Global HTTPS CDN hosting with built-in security headers and zero server management—within Free Tier / `$0` basic allowance. |
| **Amazon API Gateway (HTTP API v2)** | Single HTTPS API entry point with edge **Cognito JWT Authorizer**, strict single-origin CORS, and stage throttling (`20 req/s`, burst `40`). | Validates JWT signatures *before* Lambda executes, prevents unauthenticated abuse, and avoids REST API / ALB / WAF monthly charges. |
| **AWS Lambda (Python 3.12, Graviton `arm64`)** | Runs the FastAPI backend via Mangum (`lifespan="off"`), packaged as a lean ~10.3 MB Linux `arm64` bundle (`scripts/build_lambda.py`). | Always Free (`1M req + 400k GB-s/mo`), ~20% better price-performance on Graviton `arm64`, uses only ~131 MB RAM, and requires no VPC or NAT Gateway. |
| **Amazon DynamoDB** | Persists Aid Requests, Donor Pledges, TTL-expiring per-user AI rate limits (20/day), and Role Approval Applications across 3 provisioned tables + 3 GSIs. | Provisioned at **18 RCU / 18 WCU total**—strictly inside the Always Free **25 RCU / 25 WCU / 25 GB** tier with fast indexed queries (`StatusCreatedAtIndex`, `CategoryCreatedAtIndex`, `RequestIdIndex`). |
| **Amazon Cognito** | Handles user sign-up, email verification, SRP login, JWT issuance, and 4 server-enforced RBAC groups (`requester`, `donor`, `volunteer`, `admin`). | Always Free up to 10,000 MAUs; cryptographically signed `cognito:groups` claims prevent client-side role tampering. |
| **Amazon S3 (Private)** | Stores optional requester attachments (JPG, PNG, WebP, PDF ≤ 5 MB) via 60-second presigned PUT URLs. | Block Public Access fully enabled, direct browser-to-S3 upload keeps Lambda lightweight, and a 7-day lifecycle rule automatically expires temporary files to stay inside Free Tier storage. |
| **AWS Systems Manager (SSM) Parameter Store** | Stores `GROQ_API_KEY` as an encrypted Standard `SecureString` decrypted via IAM `kms:Decrypt` conditioned on `kms:ViaService`. | Provides encrypted secret storage at **`$0/month`**, replacing AWS Secrets Manager (`$0.40/secret/mo`) and custom KMS keys (`$1/key/mo`). |
| **Amazon CloudWatch Logs** | Captures structured, PII-scrubbed JSON telemetry from Lambda with `RetentionInDays: 7`. | Keeps observability inside the 5 GB Always Free allowance while ensuring emails, phone numbers, API keys, JWTs, and home addresses never appear in logs. |
| **AWS IAM, AWS SAM & AWS Budgets** | Defines the entire backend declaratively (`infra/template.yaml`) with least-privilege roles, a `$0.01` zero-spend budget alert, and one-command teardown (`scripts/teardown_aws.ps1`). | Guarantees reproducible, auditable deployments and clean resource removal with zero lingering bills. |

### Cost-Conscious Choices (What We Deliberately Avoided)
- **No NAT Gateway / VPC** (saves `~$32/month` — all target AWS and HTTPS services are securely reachable over TLS without private VPC routing).
- **No ALB / AWS WAF / Secrets Manager / Custom KMS Key / Cognito Advanced Security** (avoids fixed monthly bills while preserving strong edge JWT auth, API Gateway throttling, encrypted SSM parameters, and strict RBAC).
