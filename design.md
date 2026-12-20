# WarmthLink — System Design

> Synchronized production architecture (`ap-southeast-2`), DynamoDB capacity model, API routes, frontend route map, and visual design reference.

## 1. High-Level Serverless Architecture

```text
[User Browser (Mobile / Tablet / Desktop)]
       │
       ├──► AWS Amplify Hosting (https://warmthlink.d35m2n0iy5p4vj.amplifyapp.com)
       │        └─ React 19 + Vite SPA + SPA 200 Rewrite + HSTS/Security Headers
       │
       ├──► Amazon Cognito User Pool (Groups: requester, donor, volunteer, admin)
       │
       ├──► Amazon S3 (Private Bucket — Direct PUT via 60s Presigned URL, 7-day expiry)
       │
       └──► Amazon API Gateway (HTTP API v2 + Strict CORS + Stage Throttling 20/40)
                  │
                  ├──► Public Routes (/health, GET /requests, GET /requests/{id}, GET /stats)
                  │
                  └──► Protected Routes [Cognito JWT Authorizer]
                                │
                                ▼
                  AWS Lambda (Python 3.12, Graviton arm64, 256 MB, FastAPI + Mangum)
                                │
                                ├──► Amazon DynamoDB (3 Provisioned Tables: 18 RCU / 18 WCU total)
                                ├──► Amazon Cognito Admin API (Scoped AdminAddUserToGroup on approval)
                                ├──► AWS SSM Parameter Store (Standard SecureString + kms:ViaService)
                                ├──► Groq API (qwen/qwen3.8-27b + openai/gpt-oss-20b fallback)
                                ├──► OpenStreetMap Nominatim (Proxy + User-Agent + 1 req/s + cache)
                                └──► Amazon CloudWatch Logs (7-day retention, PII-scrubbed JSON)
```

## 2. DynamoDB Capacity Budget (18 RCU / 18 WCU ≤ 25 Always Free)

| Table / GSI | Key Schema | Provisioned Capacity | Purpose |
| :--- | :--- | :--- | :--- |
| `warmthlink-aid-requests-{env}` | PK: `id` | `5 RCU / 5 WCU` | Aid requests (public + private delivery fields) |
| ↳ `StatusCreatedAtIndex` (GSI) | PK: `status`, SK: `createdAt` | `3 RCU / 3 WCU` | Queue filtering by status |
| ↳ `CategoryCreatedAtIndex` (GSI) | PK: `category`, SK: `createdAt` | `3 RCU / 3 WCU` | Filtering by category |
| `warmthlink-pledges-{env}` | PK: `id` | `3 RCU / 3 WCU` | Donor item pledges |
| ↳ `RequestIdIndex` (GSI) | PK: `requestId` | `2 RCU / 2 WCU` | Lookup pledges per request |
| `warmthlink-rate-limits-{env}` | PK: `pk` (+ optional TTL `ttl`) | `2 RCU / 2 WCU` | Daily per-user AI rate limit (`ai:<sub>:<day>` with TTL) & Role Approval Applications (`ROLE_REQ#<sub>`, no TTL) |
| **Total** | | **`18 RCU / 18 WCU`** | **Strictly inside Always Free `25/25`** |

## 3. Backend API Routes (16 Endpoints)

| Method & Path | Auth | Purpose |
| :--- | :--- | :--- |
| `GET /api/health` | Public | Liveness check |
| `GET /api/requests` | Public | List public requests (approximate coordinates only) |
| `GET /api/requests/{id}` | Public | Public detail view (`deliveryDetails` always redacted for anon) |
| `GET /api/requests/{id}/authorized` | JWT | Authorized detail view (`deliveryDetails` only for assigned volunteer, requester, or admin) |
| `POST /api/requests` | JWT (`requester`, `admin`) | Create request (rounds coordinates, starts as `pending`) |
| `PATCH /api/requests/{id}/status` | JWT (`admin`, assigned `volunteer`) | Verify, assign volunteer (admin only), or mark delivered |
| `POST /api/requests/{id}/pledge` | JWT (`donor`) | Record a donor pledge |
| `GET /api/stats` | Public | Real aggregated counts by category and status |
| `POST /api/uploads/presign` | JWT | Issue 60s S3 PUT presigned URL (JPG/PNG/WebP/PDF, ≤ 5 MB) |
| `POST /api/ai/parse` | JWT (Rate-limited 20/day) | Advisory structured extraction & polished English description from multilingual/Hinglish text |
| `POST /api/ai/translate` | JWT (Rate-limited 20/day) | Advisory text translation |
| `POST /api/geocode` | JWT | Throttled/cached Nominatim proxy returning rounded coordinates |
| `POST /api/role-requests` | JWT | Submit a pending application for `donor`, `volunteer`, or `admin` role |
| `GET /api/role-requests/me` | JWT | Fetch the signed-in user's own role application status |
| `GET /api/role-requests` | JWT (`admin`) | List all pending and reviewed role applications |
| `PATCH /api/role-requests/{user_sub}` | JWT (`admin`) | Approve (invokes Cognito `AdminAddUserToGroup`) or decline a role application |

## 4. Frontend Route Map (`AppShell` Unified Role-Aware Header + Global `AppFooter`)

| Route | Component | Access |
| :--- | :--- | :--- |
| `/` | `LandingPage` (golden-hour editorial hero photo, live open neighbour needs, 3 clickable pathways, 3-step story, Glacier Mist CTA band) | Public |
| `/browse` | `BrowseRequestsPage` (rounded filter toolbar, underline Cards/Map switcher, elevated `RequestCard` grid, `PrivacyAreaMap`, modals) | Public |
| `/map` | `CommunityMapPage` (interactive neighbourhood zone map + hover-elevated active needs) | Public |
| `/how-it-works` | `HowItWorksPage` (4-step lifecycle, underline role tabs in rounded panel, Glacier Mist CTA band) | Public |
| `/privacy` | `PrivacySafetyPage` (public vs. volunteer comparison cards, 6 safety promise tiles) | Public |
| `/login` | `LoginPage` (Cognito SRP sign-in, sign-up with 4-role account type selector + optional coordinator note, email verification) | Public |
| `/dashboard` | `DashboardPage` (Midnight Blue header, role application status/apply card for non-admins, metric strip, 3 clickable role action cards, rounded latest requests list) | Authenticated |
| `/requests/new` | `NewRequestPage` (2-step private delivery card + `AidRequestForm` + Groq AI Quick-Fill / map picker / S3 upload) | `requester`, `admin` |
| `/requests/:id` | `RequestDetailPage` (map, bulleted items, `PledgeFormModal`, explicit click-to-reveal private address) | Public (private block authorized-only) |
| `/volunteer` | `VolunteerDeliveryPage` (Midnight Blue delivery header with inline counts, rounded active & completed delivery lists) | `volunteer`, `admin` |
| `/admin` | `AdminTriagePage` (Lead Coordinator Desk: summary strip, **Account Role Approvals** panel, underline status tabs, request triage queue with live approved volunteers, `CategorySummaryChart`) | `admin` |
| `*` | `NotFoundPage` | Public |

## 5. Visual Design System — "Alpine Twilight"

- **Primary:** Midnight Winter Blue `#0F223D` (navigation & dark banners), Glacier Ice `#EDF3F8` (workspace canvas), Winter Cranberry `#C43E3E` (primary actions), Frosted Amber `#E09F3E` (warm highlights)
- **Supporting:** Pure Snow White `#FFFFFF`, Soft Frost `#E2ECF5`, Glacier Mist `#DCE7F2`, Deep Navy Ink `#10243E`, Ice Slate `#4B6078`, Border `#CBD8E6`
- **Semantic:** Success `#1E7A5B`, Warning `#B4690E`, Danger `#B91C1C`
- **Typography:** `Manrope` (600–700) headings; `Inter` (400 / 600) body and buttons.
- **UI Primitives:** Tailwind CSS v4 + `shadcn/ui` components (`rounded-xl` / `rounded-2xl` modern elevated surfaces, crisp icon badges, clean non-pill inner metadata).
