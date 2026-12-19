# WarmthLink — Shared API Contract

Base path: `/api`
Authentication: Amazon Cognito JWT (`Authorization: Bearer <id_or_access_token>`).
In production, API Gateway HTTP API (v2) validates the JWT via its built-in Cognito JWT Authorizer and forwards claims to Lambda in `requestContext.authorizer.jwt.claims`.
In local development (`ENV=local`), `core/auth.py` supports a local header/mock fallback (`X-Dev-User-Id`, `X-Dev-User-Groups`) strictly gated by `ENV=local`.

---

## Common Enums & Types

- `UserRole`: `"requester" | "donor" | "volunteer" | "admin"`
- `RequestStatus`: `"pending" | "verified" | "assigned" | "delivered"`
- `UrgencyLevel`: `"low" | "medium" | "high"`
- `AidCategory`: `"winter_clothing" | "food" | "shelter" | "medical" | "heating" | "other"`

### `PublicAidRequest`
```json
{
  "id": "string (uuid)",
  "title": "string",
  "description": "string",
  "category": "winter_clothing | food | shelter | medical | heating | other",
  "items": ["string"],
  "status": "pending | verified | assigned | delivered",
  "urgencyAdvisory": "low | medium | high",
  "advisory": true,
  "neighborhood": "string",
  "approxLat": 43.653,
  "approxLng": -79.383,
  "createdAt": "2026-12-19T12:00:00Z"
}
```
> **Privacy Rule:** `exactAddress` and `contactNotes` are NEVER included in `PublicAidRequest`. Coordinates are rounded/jittered (~500m–1km).

### `AidRequestDetail` (extends `PublicAidRequest`)
```json
{
  "id": "string",
  "title": "string",
  "description": "string",
  "category": "winter_clothing | food | shelter | medical | heating | other",
  "items": ["string"],
  "status": "pending | verified | assigned | delivered",
  "urgencyAdvisory": "low | medium | high",
  "advisory": true,
  "neighborhood": "string",
  "approxLat": 43.653,
  "approxLng": -79.383,
  "createdAt": "2026-12-19T12:00:00Z",
  "assignedVolunteerId": "string (optional)",
  "deliveryDetails": {
    "exactAddress": "string",
    "contactNotes": "string (optional)"
  }
}
```
> **Privacy Rule:** `deliveryDetails` is returned **ONLY** when `current_user.sub == request.assignedVolunteerId`, `"admin"` is in `current_user.groups`, or `current_user.sub == request.requesterId`. Otherwise `deliveryDetails` is omitted / `null`.

---

## Endpoints

### 1. Health Check
- `GET /api/health` (Public)
- **Response `200`:**
  ```json
  { "status": "ok" }
  ```

### 2. List Aid Requests
- `GET /api/requests` (Public / Authenticated)
- **Query Params:**
  - `category` (optional: `AidCategory` or `"all"`)
  - `status` (optional: `RequestStatus` or `"all"`)
  - `urgency` (optional: `UrgencyLevel` or `"all"`)
  - `search` (optional: case-insensitive substring match on `title`, `description`, `neighborhood`, `items`)
- **Response `200`:**
  ```json
  {
    "items": [ PublicAidRequest ]
  }
  ```

### 3. Get Aid Request Detail
- `GET /api/requests/{id}` (Public / Authenticated)
- **Response `200`:** `AidRequestDetail` (with `deliveryDetails` redacted unless authorized)
- **Response `404`:** `{ "detail": "Aid request not found" }`

### 4. Create Aid Request
- `POST /api/requests` (Roles: `requester` or `admin`)
- **Request Body:**
  ```json
  {
    "title": "string",
    "category": "winter_clothing | food | shelter | medical | heating | other",
    "description": "string",
    "items": ["string"],
    "neighborhood": "string",
    "urgencyNote": "string (optional)",
    "urgencyAdvisory": "low | medium | high (optional, default medium)",
    "approxLat": 43.653,
    "approxLng": -79.383,
    "exactAddress": "string (optional)",
    "contactNotes": "string (optional)",
    "attachmentKey": "string (optional)"
  }
  ```
- **Behavior:** Rounds/jitters `approxLat` and `approxLng` (~500m–1km) before storing/returning. Sets initial `status = "pending"`.
- **Response `201`:** `AidRequestDetail`

### 5. Update Request Status / Assign Volunteer
- `PATCH /api/requests/{id}/status` (Roles: `admin`, or `volunteer` when `current_user.sub == request.assignedVolunteerId`)
- **Request Body:**
  ```json
  {
    "status": "pending | verified | assigned | delivered",
    "assignedVolunteerId": "string (optional, admin only)"
  }
  ```
- **Response `200`:** `AidRequestDetail`
- **Response `403`:** `{ "detail": "Forbidden" }`
- **Response `404`:** `{ "detail": "Aid request not found" }`

### 6. Create Pledge
- `POST /api/requests/{id}/pledge` (Roles: `donor` or `admin`)
- **Request Body:**
  ```json
  {
    "requestId": "string",
    "message": "string",
    "offeredItems": ["string"],
    "estimatedDropoffWindow": "string"
  }
  ```
- **Response `201`:**
  ```json
  {
    "id": "string",
    "requestId": "string",
    "donorId": "string",
    "message": "string",
    "offeredItems": ["string"],
    "estimatedDropoffWindow": "string",
    "createdAt": "2026-12-19T12:00:00Z"
  }
  ```

### 7. Dashboard Impact Stats
- `GET /api/stats` (Public)
- **Response `200`:**
  ```json
  {
    "byCategory": [{ "category": "winter_clothing", "count": 4 }],
    "byStatus": [{ "status": "pending", "count": 2 }],
    "totalRequests": 10
  }
  ```

### 8. Presigned S3 Upload URL
- `POST /api/uploads/presign` (Authenticated)
- **Request Body:**
  ```json
  {
    "filename": "receipt.jpg",
    "contentType": "image/jpeg | image/png | image/webp | application/pdf",
    "sizeBytes": 1048576
  }
  ```
- **Validation:** `contentType` in allowed MIME types; `1 <= sizeBytes <= 5242880` (5 MB).
- **Response `200`:**
  ```json
  {
    "uploadUrl": "https://...",
    "fileKey": "uploads/<user_sub>/<uuid>-receipt.jpg",
    "expiresIn": 60
  }
  ```

### 9. AI Parse Natural-Language Request
- `POST /api/ai/parse` (Authenticated, DynamoDB per-user rate limit)
- **Request Body:**
  ```json
  {
    "text": "Need 2 warm winter coats and blankets for family in North York, very urgent",
    "languageHint": "string (optional)"
  }
  ```
- **Response `200`:**
  ```json
  {
    "title": "string",
    "category": "winter_clothing | food | shelter | medical | heating | other",
    "items": ["string"],
    "urgencyAdvisory": "low | medium | high",
    "summary": "string",
    "detectedLanguage": "string",
    "advisory": true
  }
  ```

### 10. AI Translate Text
- `POST /api/ai/translate` (Authenticated, DynamoDB per-user rate limit)
- **Request Body:**
  ```json
  {
    "text": "string",
    "targetLanguage": "en | fr | ar | ur | es | ..."
  }
  ```
- **Response `200`:**
  ```json
  {
    "translatedText": "string",
    "targetLanguage": "string",
    "advisory": true
  }
  ```

### 11. Geocode Proxy (Nominatim)
- `POST /api/geocode` (Authenticated)
- **Request Body:**
  ```json
  {
    "query": "North York, Toronto"
  }
  ```
- **Behavior:** Server-side Nominatim proxy with `User-Agent: WarmthLink/1.0`, max 1 req/sec throttle, and in-memory/DynamoDB cache. Returns rounded `approxLat`/`approxLng` (~500m–1km).
- **Response `200`:**
  ```json
  {
    "approxLat": 43.761,
    "approxLng": -79.411,
    "displayName": "North York, Toronto, Ontario, Canada"
  }
  ```
