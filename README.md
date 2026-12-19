# WarmthLink

WarmthLink is a privacy-first community aid coordination platform built for an AWS Hackathon. It connects people requesting urgent community aid (winter clothing, food, heating, shelter, and basic medical supplies) with donors, verified volunteers, and NGO coordinators—without publicly exposing sensitive home addresses.

---

## Problem & Solution

**The Problem:** During urgent community needs, aid requests are often scattered across informal chats and spreadsheets—slowing down coordination and risking the exposure of personal addresses and contact information.

**The Solution:**
- **Advisory AI-Assisted Intake:** Requesters describe needs in plain language; Groq LLM extracts structured fields, urgency signals, and translations strictly as **advisory drafts** (`advisory: true`) requiring explicit human review before submission.
- **Privacy-Safe Public Discovery:** Public APIs and the interactive Leaflet map display only approximate neighborhood zones (~700m–1.1km precision)—never exact street addresses.
- **Verified Volunteer Delivery:** NGO/Admin coordinators verify requests and assign trusted volunteers. Only the assigned volunteer, requester, or an admin can unlock exact delivery details via `GET /api/requests/{id}/authorized`.
- **Zero-Cost Serverless Architecture:** Built for AWS Free Tier and student credits—no NAT Gateways, no ALB, no WAF, no Secrets Manager, and DynamoDB provisioned within the Always Free `25 RCU / 25 WCU` cap.

---

## Architecture & Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 6, Tailwind CSS v4 (Alpine Twilight theme), `shadcn/ui` (Radix), TanStack Query v5, React Hook Form + Zod, React Leaflet (OpenStreetMap), Recharts, Lucide React, `amazon-cognito-identity-js` v10 |
| **Backend** | Python 3.12, FastAPI, Mangum (`lifespan="off"`), Pydantic v2, `httpx`, `boto3` (runtime-provided on Lambda) |
| **AWS Services** | AWS Amplify Hosting, Amazon API Gateway HTTP API (v2), AWS Lambda (`arm64`), Amazon Cognito User Pool (4 Groups), Amazon DynamoDB (Provisioned `18 RCU / 18 WCU`), Private Amazon S3 (60s Presigned PUT + 7-day lifecycle), AWS SSM Parameter Store (Standard `SecureString`), Amazon CloudWatch Logs (7-day retention), IAM least privilege |
| **AI & Maps** | Groq API (12s timeout + deterministic fallback), OpenStreetMap Nominatim (server-side proxy with `User-Agent`, 1 req/sec throttle, and caching) |

---

## Security & Ethics Guardrails

- **Cognito Groups RBAC:** `requester`, `donor`, `volunteer`, and `admin` are enforced server-side via JWT claims (`cognito:groups`). Users cannot self-assign privileged roles during sign-up.
- **API Gateway JWT Authorizer:** Validates signatures at the edge before Lambda runs on protected routes.
- **Location Privacy:** Coordinates rounded to 2 decimal places; `exactAddress` and `contactNotes` are redacted from all public responses and masked behind an explicit reveal toggle for authorized users.
- **Advisory AI Only:** Human coordinators make all verification, prioritization, and volunteer assignment decisions.
- **PII-Scrubbed Logging:** Structured JSON logs redact emails, phone numbers, JWTs, and private addresses.
- **No Fake Statistics:** All KPI cards and Recharts visualizations compute strictly from stored backend records.

---

## Repository Structure

```text
WarmthLink/
├── infra/                # AWS SAM template (template.yaml) and sample config
├── backend/              # FastAPI app, auth/RBAC, DynamoDB/Memory repos, S3, AI, geocode, pytest
├── frontend/             # React 19 + Vite SPA (Alpine Twilight theme, hero media, pages, hooks, Vitest)
├── docs/api-contract.md  # Shared REST & privacy contract
├── scripts/              # Demo data seeding script (seed_demo_data.py)
├── amplify.yml           # AWS Amplify build & HTTP security header configuration
├── context.md            # Project context, roles, team roster, and milestones
├── decision.md           # Architectural, security, and $0 cost decision log
└── design.md             # System design, routes, DynamoDB capacity, and visual system
```

---

## Team

- **Nadeem (`nadeem`)** — AWS Infrastructure, Security & Backend Lead
- **Laraib (`laraib`)** — Frontend Architecture, Auth, Maps, Uploads & Integration Lead
- **Huzaifa (`huzaifa`)** — Frontend Shared UI, Forms (RHF + Zod), Stats Chart & Public Pages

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

Run backend tests:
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

*(Or create `frontend/.env.local` with those two lines, or set `$env:VITE_USE_MOCK_API="true"` to run frontend standalone.)*

Run frontend tests (`31` tests) and production build:
```powershell
cd frontend
npm run test
npm run build
```

> **Note:** Cloud deployment (AWS SAM + Amplify + Cognito + SSM) is intentionally held until local verification is approved.
