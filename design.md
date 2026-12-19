# WarmthLink — System Design

> Synchronized architecture, data model, API routes, frontend route map, and visual design reference.

## 1. High-Level Serverless Architecture

```text
[User Browser (Mobile / Tablet / Desktop)]
       │
       ├──► AWS Amplify Hosting (React 19 + Vite SPA + Security Headers)
       │
       ├──► Amazon Cognito User Pool (Groups: requester, donor, volunteer, admin)
       │
       ├──► Amazon S3 (Private Bucket — Direct PUT via 60s Presigned URL, 7-day expiry)
       │
       └──► Amazon API Gateway (HTTP API v2 + CORS + Stage Throttling 20/40)
                  │
                  ├──► Public Routes (/health, GET /requests, GET /requests/{id}, GET /stats)
                  │
                  └──► Protected Routes [Cognito JWT Authorizer]
                                │
                                ▼
                  AWS Lambda (Python 3.12, arm64, FastAPI + Mangum)
                                │
                                ├──► Amazon DynamoDB (3 Provisioned Tables: 18 RCU / 18 WCU total)
                                ├──► AWS SSM Parameter Store (SecureString: GROQ_API_KEY + kms:Decrypt via ssm)
                                ├──► Groq API (Advisory parsing & translation; 12s timeout + fallback)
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
| `warmthlink-rate-limits-{env}` | PK: `pk` (+ TTL `ttl`) | `2 RCU / 2 WCU` | Daily per-user AI rate limit counter |
| **Total** | | **`18 RCU / 18 WCU`** | **Strictly inside Always Free `25/25`** |

## 3. Backend API Routes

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
| `POST /api/ai/parse` | JWT (Rate-limited) | Advisory structured extraction from natural language |
| `POST /api/ai/translate` | JWT (Rate-limited) | Advisory text translation |
| `POST /api/geocode` | JWT | Throttled/cached Nominatim proxy returning rounded coordinates |

## 4. Frontend Route Map (`AppShell` + Global `AppFooter`)

| Route | Component | Access |
| :--- | :--- | :--- |
| `/` | `LandingPage` (editorial hero photo, live open neighbor needs, 3 ways to help, 3-step story, Glacier Mist CTA band) | Public |
| `/browse` | `BrowseRequestsPage` (borderless filters, underline Cards/Map switcher, editorial `RequestCard` grid, `PrivacyAreaMap`, modals) | Public |
| `/map` | `CommunityMapPage` (interactive neighborhood zone map + active needs) | Public |
| `/how-it-works` | `HowItWorksPage` (open 4-step lifecycle, underline role tabs, Glacier Mist CTA band) | Public |
| `/privacy` | `PrivacySafetyPage` (public vs. volunteer comparison with icon checklists, open 6-point safety grid) | Public |
| `/login` | `LoginPage` (centered card with Cognito SRP sign-in/up/confirm, or divided role-selector list in local preview) | Public |
| `/dashboard` | `DashboardPage` (Midnight Blue header, borderless metric strip, borderless role actions, divided latest requests list) | Authenticated |
| `/requests/new` | `NewRequestPage` (2-step private delivery card + `AidRequestForm` + quick-fill helper/map/upload) | `requester`, `admin` |
| `/requests/:id` | `RequestDetailPage` (map, bulleted items, `PledgeFormModal`, explicit click-to-reveal private address) | Public (private block authorized-only) |
| `/volunteer` | `VolunteerDeliveryPage` (Midnight Blue delivery header with inline counts, divided active & completed lists) | `volunteer`, `admin` |
| `/admin` | `AdminTriagePage` (Mist Blue Coordinator Desk, borderless summary strip, underline status tabs, divided queue, production-aware volunteer picker, `CategorySummaryChart`) | `admin` |
| `*` | `NotFoundPage` | Public |

## 5. Visual Design System — "Alpine Twilight"

- **Primary:** Midnight Winter Blue `#0F223D` (navigation & dark banners), Glacier Ice `#EDF3F8` (workspace background), Winter Cranberry `#C43E3E` (primary actions), Frosted Amber `#E09F3E` (warm highlights)
- **Supporting:** Pure Snow White `#FFFFFF`, Soft Frost `#E2ECF5`, Glacier Mist `#DCE7F2`, Deep Navy Ink `#10243E`, Ice Slate `#4B6078`, Border `#CBD8E6`
- **Semantic:** Success `#1E7A5B`, Warning `#B4690E`, Danger `#B91C1C`
- **Typography:** `Manrope` (600–700) headings; `Inter` (400 / 600) body and buttons.
- **UI Primitives:** Tailwind CSS v4 + `shadcn/ui` components in `frontend/src/components/ui/`.
