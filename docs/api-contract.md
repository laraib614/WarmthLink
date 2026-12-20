# WarmthLink — Shared API Contract

Base path: `/api`
Authentication: Amazon Cognito JWT (`Authorization: Bearer <id_or_access_token>`).
- In production, API Gateway HTTP API (v2) validates the JWT via its built-in **Cognito JWT Authorizer** and forwards verified claims to Lambda in `requestContext.authorizer.jwt.claims`.
- In local development (`ENV=local`), `backend/app/core/auth.py` supports header fallback (`X-Dev-User-Id`, `X-Dev-User-Groups`), strictly disabled outside `ENV=local`.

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
  "approxLat": 40.76,
  "approxLng": -73.99,
  "createdAt": "2026-12-19T12:00:00Z"
}
```
> **Privacy Rule:** `exactAddress` and `contactNotes` are never included in `PublicAidRequest`. Coordinates are rounded to 2 decimal places (`~700m–1.1km` precision).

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
  "approxLat": 40.76,
  "approxLng": -73.99,
  "createdAt": "2026-12-19T12:00:00Z",
  "assignedVolunteerId": "string (optional)",
  "deliveryDetails": {
    "exactAddress": "string",
    "contactNotes": "string (optional)"
  }
}
```
> **Privacy Rule:** `deliveryDetails` is returned **only** when `current_user.sub == request.assignedVolunteerId`, `"admin"` is in `current_user.groups`, or `current_user.sub == request.requesterId`. Otherwise `deliveryDetails` is `null`.

---

## Endpoints

### 1. Health Check
- `GET /api/health` (Public)
- **Response `200`:** `{ "status": "ok" }`

### 2. List Aid Requests
- `GET /api/requests` (Public)
- **Query Params:** `category`, `status`, `urgency`, `search` (optional)
- **Response `200`:** `{ "items": [ PublicAidRequest ] }`

### 3. Get Aid Request Detail (Public)
- `GET /api/requests/{id}` (Public)
- **Response `200`:** `AidRequestDetail` (redacted when unauthenticated)
- **Response `404`:** `{ "detail": "Aid request not found" }`

### 4. Get Aid Request Detail (Authorized)
- `GET /api/requests/{id}/authorized` (Protected by API Gateway Cognito JWT Authorizer)
- **Response `200`:** `AidRequestDetail` (includes `deliveryDetails` strictly for assigned volunteer, requester, or admin)
- **Response `401`:** `{ "detail": "Authentication required" }`
- **Response `404`:** `{ "detail": "Aid request not found" }`

### 5. Create Aid Request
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
    "approxLat": 40.76,
    "approxLng": -73.99,
    "exactAddress": "string (optional)",
    "contactNotes": "string (optional)",
    "attachmentKey": "string (optional)"
  }
  ```
- **Response `201`:** `AidRequestDetail`

### 6. Update Request Status / Assign Volunteer
- `PATCH /api/requests/{id}/status` (Roles: `admin`, or `volunteer` assigned to the request)
- **Request Body:**
  ```json
  {
    "status": "pending | verified | assigned | delivered",
    "assignedVolunteerId": "string (optional, admin only)"
  }
  ```
- **Response `200`:** `AidRequestDetail`
- **Response `403` / `404`**

### 7. Create Pledge
- `POST /api/requests/{id}/pledge` (Role: `donor`)
- **Request Body:**
  ```json
  {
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

### 8. Dashboard Impact Stats
- `GET /api/stats` (Public)
- **Response `200`:**
  ```json
  {
    "byCategory": [{ "category": "winter_clothing", "count": 1 }],
    "byStatus": [{ "status": "pending", "count": 1 }],
    "totalRequests": 4
  }
  ```

### 9. Presigned S3 Upload URL
- `POST /api/uploads/presign` (Authenticated)
- **Request Body:**
  ```json
  {
    "filename": "receipt.jpg",
    "contentType": "image/jpeg | image/png | image/webp | application/pdf",
    "sizeBytes": 1048576
  }
  ```
- **Validation:** Allowed MIME types only; `1 <= sizeBytes <= 5242880` (5 MB).
- **Response `200`:**
  ```json
  {
    "uploadUrl": "https://...",
    "fileKey": "uploads/<user_sub>/<uuid>-receipt.jpg",
    "expiresIn": 60
  }
  ```

### 10. AI Parse Natural-Language Request
- `POST /api/ai/parse` (Authenticated, daily per-user DynamoDB rate limit)
- **Request Body:**
  ```json
  {
    "text": "Need 2 warm winter coats and blankets in Northside, very urgent",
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

### 11. AI Translate Text
- `POST /api/ai/translate` (Authenticated, daily per-user DynamoDB rate limit)
- **Request Body:** `{ "text": "string", "targetLanguage": "en | fr | ar | ur | es | ..." }`
- **Response `200`:** `{ "translatedText": "string", "targetLanguage": "string", "advisory": true }`

### 12. Geocode Proxy (Nominatim)
- `POST /api/geocode` (Authenticated)
- **Request Body:** `{ "query": "North York, Toronto" }`
- **Response `200`:** `{ "approxLat": 43.76, "approxLng": -79.41, "displayName": "North York, Toronto, Ontario, Canada" }`

---

## Account Role Applications & Lead Coordinator Approvals

### 13. Submit Role Access Application
- `POST /api/role-requests` (Authenticated — uses verified JWT `sub`, `email`, and `name`)
- **Request Body:**
  ```json
  {
    "requestedRole": "donor | volunteer | admin",
    "reason": "Optional short note for the Lead Coordinator"
  }
  ```
- **Response `201`:** `RoleRequestItem` (`status: "pending"`)
- **Security Rule:** Elevated roles are **never** self-granted. Applications remain `"pending"` until reviewed by an `admin`.

### 14. Get Own Role Application Status
- `GET /api/role-requests/me` (Authenticated)
- **Response `200`:** `{ "item": RoleRequestItem | null }`

### 15. List All Role Applications
- `GET /api/role-requests` (Role: `admin` only — returns `403` for all non-admins)
- **Response `200`:** `{ "items": [ RoleRequestItem ] }` (pending applications sorted first)

### 16. Approve or Decline Role Application
- `PATCH /api/role-requests/{user_sub}` (Role: `admin` only — returns `403` for all non-admins)
- **Request Body:** `{ "decision": "approved | rejected" }`
- **Side Effect on `"approved"`:** Backend calls `cognito-idp:AdminAddUserToGroup` to assign the user to the approved Cognito Group (`donor`, `volunteer`, or `admin`).
- **Response `200`:** Updated `RoleRequestItem` (`status`, `reviewedAt`, `reviewedBy`)
