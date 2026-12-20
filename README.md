# WarmthLink

WarmthLink is a privacy-first community winter-aid coordination platform built for an AWS Hackathon. It connects neighbours requesting urgent essentials (winter clothing, food, heating, shelter, and basic medical supplies) with donors, verified volunteers, and local coordinators—without publicly exposing sensitive home addresses.

- **Live Deployment (AWS Amplify):** https://warmthlink.d35m2n0iy5p4vj.amplifyapp.com
- **Hackathon Submission Writeup:** [SUBMISSION.md](./SUBMISSION.md)

---

## Problem & Solution

**The Problem:** During winter cold snaps and urgent community needs, aid requests are often scattered across informal chats and spreadsheets—slowing down coordination and risking the exposure of personal addresses and contact information.

**The Solution:**
- **Advisory Multilingual AI Intake:** Neighbours describe what they need in plain or mixed language (including Hinglish, Hindi, Urdu, Arabic, French, or Spanish). Groq LLM (`qwen/qwen3.8-27b` with automatic `openai/gpt-oss-20b` + deterministic fallback) turns rough notes into a clear title, structured items, category, advisory priority, and a respectful 2–3 sentence English description (`advisory: true`) requiring explicit user review before filling the form.
- **Privacy-Safe Public Discovery:** Public APIs and the interactive Leaflet map display only approximate neighbourhood zones (~780 m – 1.1 km precision)—never exact street addresses.
- **Role Selection & Lead Coordinator Approval:** Users select their desired account type during sign-up (**Requester**, **Donor**, **Volunteer Driver**, or **Coordinator**). Requesters gain immediate access, while elevated role applications stay `pending` until approved by the Lead Coordinator in `/admin`, which assigns the real **Amazon Cognito Group** server-side.
- **Verified Volunteer Delivery:** Coordinators verify requests and assign vetted volunteers. Only the assigned volunteer, requester, or an admin can unlock exact delivery details via `GET /api/requests/{id}/authorized` behind an explicit reveal button.
- **Zero-Cost Serverless AWS Architecture:** Deployed via AWS SAM (`ap-southeast-2`) within AWS Free Tier / Always Free limits—no NAT Gateways, no ALB, no WAF, no Secrets Manager, and DynamoDB provisioned at `18 RCU / 18 WCU` (≤ `25/25` Always Free).

---

## Architecture & Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 6, Tailwind CSS v4 (**Alpine Twilight** theme), `shadcn/ui` (Radix), TanStack Query v5, React Hook Form + Zod, React Leaflet (OpenStreetMap), Recharts, Lucide React, `amazon-cognito-identity-js` v10 |
| **Backend** | Python 3.12, FastAPI, Mangum (`lifespan="off"`), Pydantic v2, `httpx`, `boto3` (runtime-provided on Lambda) |
| **AWS Services** | AWS Amplify Hosting, Amazon API Gateway HTTP API (v2), AWS Lambda (`arm64`), Amazon Cognito User Pool (4 Groups + Admin approval), Amazon DynamoDB (Provisioned `18 RCU / 18 WCU`), Private Amazon S3 (60s Presigned PUT + 7-day lifecycle), AWS SSM Parameter Store (Standard `SecureString`), Amazon CloudWatch Logs (7-day retention), AWS IAM, AWS SAM, AWS Budgets |
| **AI & Maps** | Groq API (`qwen/qwen3.8-27b` + `openai/gpt-oss-20b` fallback + deterministic fallback, 12s timeout, 20 calls/user/day DynamoDB rate limit), OpenStreetMap Nominatim (server-side proxy with `User-Agent`, 1 req/sec throttle, and caching) |

---

## Security & Ethics Guardrails

- **Cognito Groups RBAC & Server-Side Approval:** `requester`, `donor`, `volunteer`, and `admin` are enforced server-side via JWT claims (`cognito:groups`). Elevated roles are never self-granted on the client; Lead Admin approval invokes scoped `cognito-idp:AdminAddUserToGroup`.
- **API Gateway JWT Authorizer:** Validates signatures at the edge before Lambda executes on all protected routes.
- **Location Privacy:** Coordinates rounded to 2 decimal places; `exactAddress` and `contactNotes` are redacted from all public responses and masked behind an explicit click-to-reveal toggle for authorized users.
- **Advisory AI Only:** Human coordinators make all verification, prioritization, and volunteer assignment decisions.
- **PII-Scrubbed Logging:** Structured JSON logs redact emails, phone numbers, JWTs, API keys, and private addresses.
- **No Fake Statistics:** All KPI cards and Recharts visualizations compute strictly from stored backend records.

---

## Repository Structure

```text
WarmthLink/
├── infra/                # AWS SAM template (template.yaml) & sample config
├── backend/              # FastAPI app, Cognito/RBAC, DynamoDB/Memory repos, S3, AI, geocode, pytest
├── frontend/             # React 19 + Vite SPA (Alpine Twilight theme, hero media, pages, hooks, Vitest)
├── docs/api-contract.md  # Shared REST, RBAC & privacy contract
├── scripts/              # build_lambda.py (zero-Docker arm64), seed_demo_data.py, teardown_aws.ps1
├── amplify.yml           # AWS Amplify build & HTTP security header configuration
├── SUBMISSION.md         # Hackathon judge writeup (problem, build, AWS architecture & cost rationale)
├── context.md            # Project context, roles, team roster, and completed milestones
├── decision.md           # Architectural, security, and $0 cost decision log
└── design.md             # System design, routes, DynamoDB capacity, and visual system
```

---

## Team

- **Nadeem Siddique (`nadeem`)** — AWS Infrastructure, Security & Backend Lead
- **Muhammad Laraib Jamal (`laraib`)** — Frontend Architecture, Auth, Maps, Uploads, Integration & AWS Deployment Lead
- **Huzaifa Irfan (`huzaifa`)** — Frontend Shared UI, Forms (RHF + Zod), Stats Chart & Public Pages

---

## Running Locally (Zero-AWS Mode)

### 1. Backend (FastAPI + In-Memory Store)
From the repository root:

```powershell
# Install dev dependencies (if backend/.venv does not exist yet)
python -m venv backend/.venv
backend\.venv\Scripts\pip install -r backend/requirements-dev.txt

# Start API with zero AWS credentials required
cd backend
$env:ENV="local"
$env:USE_IN_MEMORY_DB="true"
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```

Run backend tests (`10` tests):
```powershell
cd backend
.\.venv\Scripts\pytest.exe -v
```

### 2. Frontend (React + Vite)
Run in PowerShell connected to the local backend:

```powershell
cd frontend
npm install
$env:VITE_API_BASE_URL="http://localhost:8000"
$env:VITE_USE_MOCK_API="false"
npm run dev
```

*(Set `$env:VITE_USE_MOCK_API="true"` to run the frontend standalone without the backend.)*

Run frontend tests (`31` tests) and production build:
```powershell
cd frontend
npm run test
npm run build
```

---

## Deploying & Tearing Down on AWS

```powershell
# 1. Build Linux arm64 Python 3.12 Lambda bundle (no Docker required on Windows)
.\backend\.venv\Scripts\python.exe .\scripts\build_lambda.py

# 2. Deploy serverless backend via AWS SAM
cd infra
sam deploy --guided

# 3. Clean teardown after judging (removes Amplify, SAM stack, versioned S3 buckets & SSM secret)
.\scripts\teardown_aws.ps1
```
