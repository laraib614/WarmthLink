# WarmthLink — System Design

> Living architecture and design reference for the WarmthLink MVP.

## 1. High-Level Architecture

```text
[User Browser (Mobile / Tablet / Desktop)]
       │
       ├──► AWS Amplify Hosting (React 19 + Vite SPA)
       │
       ├──► Amazon Cognito User Pool (Auth + Groups: requester, donor, volunteer, admin)
       │
       ├──► Amazon S3 (Private Bucket — Direct PUT via 60s Presigned URL)
       │
       └──► Amazon API Gateway (HTTP API v2 + CORS + Stage Throttling)
                  │
                  ▼  [Cognito JWT Authorizer]
            AWS Lambda (Python 3.12, arm64, FastAPI + Mangum)
                  │
                  ├──► Amazon DynamoDB (Users / AidRequests / Pledges, ≤ 25 RCU/WCU)
                  ├──► AWS SSM Parameter Store (Standard SecureString: GROQ_API_KEY)
                  ├──► Groq API (Advisory parsing, summaries, translation; 12s timeout)
                  ├──► OpenStreetMap Nominatim (Server-side geocode proxy + cache)
                  └──► Amazon CloudWatch Logs (7-day retention, PII-scrubbed JSON)
```

## 2. Core Data & Privacy Flows

1. **Aid Request Creation (Requester):**
   - Optional: User types natural-language description → `POST /api/ai/parse` returns structured fields (`advisory: true`) for user review/editing.
   - Location: User enters neighborhood or picks a point on the Leaflet map (`POST /api/geocode` if searching).
   - Optional Attachment: Frontend calls `POST /api/uploads/presign` → uploads directly to private S3.
   - Submit: `POST /api/requests` stores the record in DynamoDB with both `approxLat`/`approxLng` (rounded) and `exactAddress` (private).

2. **Public & Donor Browsing:**
   - `GET /api/requests` returns **only** `PublicAidRequest` fields (`approxLat`, `approxLng`, `neighborhood`, `category`, `status`, `urgencyAdvisory`).
   - React Leaflet renders an approximate radius `<Circle>` (~500m–1km) rather than an exact home pin.

3. **Volunteer Assignment & Delivery:**
   - Admin/NGO verifies the request and assigns a volunteer (`PATCH /api/requests/{id}/status`).
   - When the assigned volunteer opens `GET /api/requests/{id}`, FastAPI verifies `current_user.sub == assignedVolunteerId` and includes `deliveryDetails` (`exactAddress`, `contactNotes`).

## 3. Visual Design System — "Festive Warmth"

- **Primary Palette:**
  - Warm Cream `#FFF8F0` (workspace background)
  - Deep Navy `#243B55` (navigation & headings)
  - Coral `#D76B50` (primary actions)
  - Amber `#E8AD65` (warm highlights)
- **Supporting Palette:** White `#FFFFFF`, Soft Peach `#F8E8DC`, Mist Blue `#EAF0F5`, Slate `#667788`
- **Semantic Palette:** Success `#2F7D62`, Warning `#A9671F`, Danger `#B94C4C`
- **Typography:** `Manrope` (600–700) for headings; `Inter` (400 / 600) for body & buttons.
- **UI Foundation:** Tailwind CSS v4 + `shadcn/ui` primitives in `frontend/src/components/ui/`.

## 4. Repository Structure & Ownership

- `infra/` — AWS SAM template & deployment config (Member 1)
- `backend/` — FastAPI app, auth/RBAC, DynamoDB, S3, Groq AI, Nominatim proxy (Member 1)
- `frontend/src/lib/`, `context/`, `hooks/`, `types/`, `components/ui/`, `components/map/`, `components/uploads/`, `pages/app/` (Member 2 — `laraib`)
- `frontend/src/components/shared/`, `components/forms/`, `pages/public/`, `pages/app/BrowseRequestsPage.tsx` (Member 3)
