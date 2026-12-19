# WarmthLink — Project Context

> Living document tracking project goals, team roster, non-negotiable guardrails, and current status.

## 1. Project Overview
- **Goal:** Deliver a secure, accessible, privacy-first community aid coordination MVP for an AWS Hackathon.
- **Budget Constraint (Highest Priority):** **$0 / AWS Free Tier & student credits only.** Avoid all always-on paid infrastructure (no NAT Gateways, ALB, WAF, Secrets Manager, custom KMS keys, or Cognito Advanced Security).
- **Visual Direction:** **Alpine Twilight** (Midnight Winter Blue `#0F223D`, Glacier Ice `#EDF3F8`, Winter Cranberry `#C43E3E`, Frosted Amber `#E09F3E`, `Manrope` + `Inter`, `shadcn/ui`).

## 2. Team Roster & Branch Ownership
| Member | Branch | Responsibility |
| :--- | :--- | :--- |
| **Nadeem** | `nadeem` | AWS SAM infrastructure, security policies, FastAPI backend, DynamoDB, S3 presign, Groq AI service, Nominatim geocode proxy, seed script, `pytest` suite |
| **Laraib** | `laraib` | Frontend architecture, `apiClient`, Cognito Auth & RBAC route guards, TanStack Query/AI/geocode/upload hooks, privacy-safe Leaflet map & pin picker, S3 upload widget, app pages, Amplify config, integration lead |
| **Huzaifa** | `huzaifa` | Shared UI components (`StatusBadge`, `UrgencyBadge`, `CategoryChip`, `RequestCard`, `RequestFilters`, `RequestDetailModal`, `CategorySummaryChart`, `LoadingSkeleton`, `EmptyState`, `ErrorBanner`, `AppFooter`), RHF+Zod forms (`AidRequestForm`, `PledgeFormModal`), `BrowseRequestsPage`, public pages |

## 3. User Roles
1. **Requester (`requester`):** Submits aid requests with optional advisory AI parsing, approximate map area selection, private delivery address, and optional private file upload.
2. **Donor (`donor`):** Browses open requests with approximate neighborhood areas and pledges matching items.
3. **Volunteer (`volunteer`):** Views assigned deliveries and unlocks exact delivery addresses **only** for requests assigned to them.
4. **Admin / NGO (`admin`):** Reviews incoming requests, verifies need, assigns vetted volunteers, and monitors real aggregated request statistics.

## 4. Non-Negotiable Guardrails
- **Location Privacy:** Exact addresses and contact notes are never exposed publicly or plotted on public maps.
- **Advisory AI Only:** LLM outputs (`title`, `category`, `items`, `urgencyAdvisory`, `summary`, translations) are strictly advisory (`advisory: true`). Humans review and decide every action.
- **Server-Side Authorization:** Cognito Groups (`requester`, `donor`, `volunteer`, `admin`) and API Gateway JWT Authorizer protect all mutating and sensitive routes.
- **No Fake Data:** Charts and KPI counters reflect real stored records (or explicit empty states).

## 5. Project Status & Milestones
- [x] Architecture, security, `$0` AWS Free Tier plan, and team division finalized.
- [x] `main` bootstrapped with frontend starter, Festive Warmth theme, types, and root docs.
- [x] Member 1 (`nadeem`) implemented AWS SAM template, FastAPI backend, Groq/Nominatim services, seed script, and `pytest` tests.
- [x] Member 2 (`laraib`) implemented secure `apiClient`, Cognito v10 auth/RBAC guards, TanStack Query hooks, privacy-safe Leaflet map, S3 upload widget, intake/detail/volunteer/admin pages, and `amplify.yml`.
- [x] Member 3 (`huzaifa`) implemented shared UI components, RHF+Zod forms, real-data Recharts chart, `BrowseRequestsPage`, and public pages.
- [x] All three branches merged cleanly into `main` with zero conflicts (`7afebd5`).
- [x] Contract gaps resolved: `GET /api/requests/{id}/authorized`, `kms:Decrypt` via `kms:ViaService` for SSM, `InMemoryRepository` for zero-AWS local runs, `filename` & `languageHint` aligned, local dev header forwarding (`3e4eabb`).
- [x] Full frontend integration completed (`AppShell` single footer, 12 routes, `AidRequestForm`, `PledgeFormModal`, `CategorySummaryChart`, badges, and states) (`d481965`).
- [x] UX & plain-language overhaul completed: centered `LoginPage`, role-aware `/dashboard` hub & two-tier workspace navigation, visually differentiated Coordinator/Volunteer/Requester workspaces with tabbed triage and volunteer selector, and removed all technical jargon & redundant disclaimer pills across user-facing pages (`a21667a`..`22b5261`).
- [x] Production homepage & editorial polish completed: custom golden-hour hero photograph, live neighbor needs showcase on `/`, branded SVG favicon, de-boxed editorial typography (borderless metric strips, divided lists, underline tabs, clear button vs. text-link hierarchy), and upgraded palette to **Alpine Twilight** (`7eaaf1c`..`14c125b`).
- [x] Verified: Backend `pytest` (`9/9` passed), Frontend `vitest` (`31/31` passed across 10 suites), `tsc -b && vite build` green.
- [ ] Local approval & AWS + Groq AI live deployment.
