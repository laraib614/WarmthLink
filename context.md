# WarmthLink — Project Context

> Living document tracking project goals, team roster, non-negotiable guardrails, and live deployment status.

## 1. Project Overview
- **Goal:** Deliver a live, secure, accessible, privacy-first community winter-aid coordination platform for an AWS Hackathon.
- **Live URL:** https://warmthlink.d35m2n0iy5p4vj.amplifyapp.com (Region: `ap-southeast-2`)
- **Budget Constraint (Highest Priority):** **`$0` / AWS Free Tier & hackathon credits only.** Zero always-on paid infrastructure (no NAT Gateways, ALB, WAF, Secrets Manager, custom KMS keys, or Cognito Advanced Security), protected by a `WarmthLink-ZeroSpend-Alert` AWS Budget (`$0.01`) and one-command teardown (`scripts/teardown_aws.ps1`).
- **Visual Direction:** **Alpine Twilight** (Midnight Winter Blue `#0F223D`, Glacier Ice `#EDF3F8`, Winter Cranberry `#C43E3E`, Frosted Amber `#E09F3E`, `Manrope` + `Inter`, `shadcn/ui`, British/Indian English copy using `neighbour` / `neighbourhood`).

## 2. Team Roster & Branch Ownership
| Member | Branch | Responsibility |
| :--- | :--- | :--- |
| **Nadeem Siddique** | `nadeem` | AWS SAM infrastructure, security policies, FastAPI backend, DynamoDB, S3 presign, Groq AI service, Nominatim geocode proxy, seed script, `pytest` suite |
| **Muhammad Laraib Jamal** | `laraib` | Frontend architecture, `apiClient`, Cognito Auth & RBAC route guards, role approval workflow, TanStack Query/AI/geocode/upload hooks, privacy-safe Leaflet map & pin picker, S3 upload widget, app pages, Amplify config, AWS deployment & integration lead |
| **Huzaifa Irfan** | `huzaifa` | Shared UI components (`StatusBadge`, `UrgencyBadge`, `CategoryChip`, `RequestCard`, `RequestFilters`, `RequestDetailModal`, `CategorySummaryChart`, `LoadingSkeleton`, `EmptyState`, `ErrorBanner`, `AppFooter`), RHF+Zod forms (`AidRequestForm`, `PledgeFormModal`), `BrowseRequestsPage`, public pages |

## 3. User Roles & Approval Flow
1. **Requester (`requester`):** Active immediately after email verification. Submits aid requests with optional multilingual AI quick-fill, approximate map area selection, private delivery address, and optional private file upload.
2. **Donor (`donor`):** Applies at sign-up or from Dashboard; approved by the Lead Coordinator. Browses open requests with approximate neighbourhood areas and pledges matching items.
3. **Volunteer Driver (`volunteer`):** Applies at sign-up or from Dashboard; approved by the Lead Coordinator. Views assigned deliveries and unlocks exact delivery addresses **only** for requests assigned to them.
4. **Lead Coordinator / Admin (`admin`):** Reviews incoming aid requests, verifies needs, assigns vetted volunteers, approves or declines Donor/Volunteer/Coordinator role applications (assigning real Cognito groups server-side), and monitors real aggregated request statistics.

## 4. Non-Negotiable Guardrails
- **Location Privacy:** Exact addresses and contact notes are never exposed publicly or plotted on public maps.
- **Advisory AI Only:** LLM outputs (`title`, `category`, `items`, `urgencyAdvisory`, `summary`, translations) are strictly advisory (`advisory: true`). Humans review and decide every action.
- **Server-Side Authorization:** Cognito Groups (`requester`, `donor`, `volunteer`, `admin`) and API Gateway JWT Authorizer protect all mutating, role-approval, and sensitive routes.
- **No Fake Data:** Charts and KPI counters reflect real stored records (or explicit empty states).

## 5. Project Status & Milestones
- [x] Architecture, security, `$0` AWS Free Tier plan, and team division finalized.
- [x] `main` bootstrapped with frontend starter, types, and root docs.
- [x] All three branches (`nadeem`, `laraib`, `huzaifa`) merged cleanly into `main` with zero conflicts (`7afebd5`).
- [x] Contract gaps resolved: `GET /api/requests/{id}/authorized`, `kms:Decrypt` via `kms:ViaService` for SSM, `InMemoryRepository` for zero-AWS local runs, `filename` & `languageHint` aligned, local dev header forwarding (`3e4eabb`).
- [x] Full frontend integration, plain-language UX polish, custom hero photograph, **Alpine Twilight** palette, modern rounded elevated card hierarchy, and British/Indian English (`neighbour` / `neighbourhood`) completed (`d481965`..`41d7e49`).
- [x] Unified role-aware navigation: signed-in users see role-specific workspace buttons directly in the top header; signing out returns to `/` and restores the public header (`decdba8`).
- [x] Account role selection at sign-up + Lead Coordinator approval panel (`/admin`) assigning real Cognito groups (`cognito-idp:AdminAddUserToGroup`) + Dashboard application status banner (`09bd0f7`).
- [x] Multilingual/Hinglish AI Quick-Fill upgraded to populate a polished 2–3 sentence English description (`qwen/qwen3.8-27b` + `openai/gpt-oss-20b` fallback) (`2e8663d`).
- [x] Live AWS production deployment in `ap-southeast-2` (Amplify, API Gateway HTTP API, Lambda `arm64`, Cognito, DynamoDB 18/25 RCU/WCU, Private S3, SSM Standard `SecureString`, CloudWatch Logs, `$0.01` AWS Budget) and end-to-end verification completed.
- [x] Zero-trust unassigned-account lock, URL/IDOR/CSP/header hardening, DynamoDB public projection, disabled prod Swagger, and `React.lazy` route splitting (43% smaller initial bundle).
- [x] Verified: Backend `pytest` (`11/11` passed), Frontend `vitest` (`31/31` passed across 10 suites), `tsc -b && vite build` green (zero chunk warnings), and `SUBMISSION.md` prepared for hackathon judges.
