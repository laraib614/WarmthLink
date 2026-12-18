# WarmthLink — Project Context

> Living document maintained by the team as work progresses.

## 1. Project Overview
- **Goal:** Build a secure, working, presentable MVP for an AWS Hackathon that connects people requesting urgent community aid with donors, volunteers, and NGOs.
- **Team Size:** 3 developers (2 experienced, 1 beginner focused on frontend UI/forms/pages).
- **Budget Constraint (Highest Priority):** **$0 / AWS Free Tier & student credits only.** No unexpected AWS bills.

## 2. User Roles
1. **Requester:** Submits aid requests (with optional AI-assisted parsing and private attachment uploads) and tracks status.
2. **Donor:** Browses verified public requests (with approximate map areas) and pledges items/support.
3. **Volunteer:** Views assigned deliveries and accesses exact delivery addresses **only** for requests assigned to them.
4. **Admin / NGO:** Verifies incoming requests, reviews advisory AI urgency/summaries, assigns volunteers, and monitors real aggregated request stats.

## 3. Non-Negotiable Rules & Guardrails
- **Location Privacy:** Exact street addresses and contact notes are never exposed on public endpoints or public maps.
- **Advisory AI Only:** Groq LLM outputs (categorization, urgency, summary, translation) are strictly advisory (`advisory: true`). AI never autonomously approves, rejects, or allocates aid.
- **No Fake Data:** No hardcoded fake statistics or placeholder buttons presented as finished features.
- **Conflict-Free Collaboration:**
  - `main` is the shared integration branch.
  - Each member works on their own name-based branch (`<member1-name>`, `laraib`, `<member3-name>`) with strict folder ownership.

## 4. Current Project Status
- [x] Architecture, security, $0 budget plan, and team division finalized.
- [x] `main` bootstrapped with `frontend/` starter (Vite + React 19 + Tailwind v4 + `shadcn/ui` + Festive Warmth theme + TypeScript contracts + stubbed hooks).
- [ ] Member 1: AWS SAM infra + FastAPI backend + Groq/Nominatim services.
- [ ] Member 2 (`laraib`): Auth context, Leaflet map, S3 upload, app pages, Amplify deploy.
- [ ] Member 3: Shared UI components, RHF+Zod forms, Recharts summary, public pages.
