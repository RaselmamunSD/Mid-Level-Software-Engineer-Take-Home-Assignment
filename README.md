# AI-Powered Lead Management System (LeadFlow AI)

A full-stack, production-oriented **AI-Powered Lead Management System** built with **Django REST Framework**, **PostgreSQL**, **React + TypeScript**, **Gemini API** (structured JSON lead qualification), and **Resend** (automated sales notifications).

---

## 1. Project Overview

LeadFlow AI enables sales teams to capture, search, filter, and qualify incoming customer leads. When a lead is created or re-evaluated, the backend sends sanitized lead context to the **Gemini API** using strict JSON schema enforcement to classify the lead (`Hot`, `Warm`, `Cold`), assign a 0–100 score, summarize intent, and recommend a next action. When a lead transitions to **Qualified**, the backend automatically dispatches an email alert to the sales team via **Resend** and records delivery status without duplicating alerts.

---

## 2. Features

- **JWT Authentication & Authorization**: Login, registration, token refresh, refresh-token blacklisting on logout, protected frontend routes, and object-level ownership/admin permissions (`IsOwnerOrAdmin`).
- **Lead Management (CRUD)**: Create, view, update, delete, search, filter (by status and latest AI category), sort, and paginate leads with unique email validation.
- **AI Lead Qualification (Gemini API)**:
  - Optional analysis at lead creation (non-blocking if AI is unavailable).
  - Manual analysis & re-analysis with full historical `LeadAnalysis` tracking.
  - Strict Pydantic schema validation & prompt-injection isolation (`<untrusted_lead_data>`).
  - Smart caching guard to prevent unnecessary duplicate API calls when the lead has not changed.
- **Automated Sales Notifications (Resend API)**:
  - Triggered only on an actual status transition into `Qualified`.
  - Duplicate-send prevention and full delivery/error logging in PostgreSQL.
- **Dynamic Analytics Dashboard**:
  - Live statistics cards (Total, New, Qualified, Hot, Warm, Cold) and Recharts visualizations (Status bar chart, AI Category donut chart, 14-day Creation Trends line chart) powered by backend ORM aggregations.
- **OpenAPI / Swagger Documentation**: Auto-generated interactive docs via `drf-spectacular`.

---

## 3. Technology Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS v4, Axios, React Router DOM, TanStack Query, React Hook Form, Zod, Lucide React, Recharts |
| **Backend** | Python 3.12+, Django 5.2, Django REST Framework, Simple JWT, Django Filter, drf-spectacular, Pydantic, httpx |
| **Database** | PostgreSQL 16 (with SQLite fallback for local development/testing) |
| **AI** | Google Gemini API (`generateContent` with `responseSchema`) |
| **Email** | Resend API (`POST /emails`) |
| **DevOps** | Docker, Docker Compose, Nginx, Gunicorn, WhiteNoise |

---

## 4. Architecture Overview

The backend follows a modular **service-layer architecture** so views and serializers remain thin:

```text
backend/
├── config/                 # Settings, root URLs, WSGI/ASGI
├── common/                 # Custom exception handler, pagination, IsOwnerOrAdmin permission
└── apps/
    ├── accounts/           # Custom email-based User model, JWT login/refresh/logout/register/me
    ├── leads/              # Lead model, filters, CRUD ViewSet, dashboard stats/charts services
    ├── ai_analysis/        # LeadAnalysis history model, Gemini service, Pydantic validation
    └── notifications/      # Notification delivery log model, Resend service
frontend/
└── src/
    ├── api/                # Axios client with JWT refresh interceptor & typed endpoint helpers
    ├── components/         # AppLayout, LeadForm (RHF + Zod), Badges, ConfirmDialog, States
    ├── context/            # AuthContext, ToastContext
    ├── pages/              # Dashboard, Leads, LeadDetail, AddLead, EditLead, AIAnalysis, Settings
    └── test/               # Vitest + React Testing Library unit/component tests
```

---

## 5. Database Design

- **`accounts.User`**: `id`, `email` (unique, indexed), `full_name`, `password`, `is_active`, `is_staff`, `created_at`
- **`leads.Lead`**: `id`, `name`, `email` (unique, indexed), `phone`, `company`, `message`, `status` (`New` | `Contacted` | `Qualified` | `Closed`, indexed), `created_by` (FK → `User`), `created_at` (indexed), `updated_at`
- **`ai_analysis.LeadAnalysis`**: `id`, `lead` (FK → `Lead`), `category` (`Hot` | `Warm` | `Cold`, indexed), `score` (0–100), `summary`, `recommended_action`, `reasoning`, `provider`, `model_name`, `created_at` (indexed) — preserves full analysis history.
- **`notifications.Notification`**: `id`, `lead` (FK → `Lead`), `notification_type`, `recipient`, `status` (`pending` | `sent` | `failed`, indexed), `provider_message_id`, `error_message`, `created_at`

---

## 6. API Endpoint Documentation

### Authentication
| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/auth/login/` | Obtain JWT `access` & `refresh` tokens |
| `POST` | `/api/auth/refresh/` | Rotate & refresh access token |
| `POST` | `/api/auth/logout/` | Blacklist refresh token |
| `POST` | `/api/auth/register/` | Register a new user |
| `GET` / `PATCH` | `/api/auth/me/` | Get or update current user profile |

### Leads, AI Analysis, Dashboard & Notifications
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` / `POST` | `/api/leads/` | List (paginated/filtered/sorted) or create lead |
| `GET` / `PATCH` / `DELETE` | `/api/leads/{id}/` | Retrieve, update, or delete lead |
| `POST` | `/api/leads/{id}/analyze/` | Run Gemini AI analysis (`{"force": true}` to re-analyze) |
| `GET` | `/api/leads/{id}/analysis/` | Get latest analysis & full history for a lead |
| `GET` | `/api/ai-analyses/` | List all AI analyses across leads |
| `GET` | `/api/dashboard/stats/` | Dynamic lead & AI category counts |
| `GET` | `/api/dashboard/charts/` | Status, category, and 14-day trend chart data |
| `GET` | `/api/notifications/` | List Resend email notification logs |

### Example Requests & Responses

**Login (`POST /api/auth/login/`)**
```json
// Request
{
  "email": "agent@example.com",
  "password": "StrongPassword123!"
}

// Response (200 OK)
{
  "access": "eyJhbGciOiJIUzI1NiIs...",
  "refresh": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": 1,
    "email": "agent@example.com",
    "full_name": "Sales Agent",
    "is_active": true,
    "is_staff": false,
    "created_at": "2026-12-20T20:00:00Z"
  }
}
```

**Create Lead with AI Analysis (`POST /api/leads/`)**
```json
// Request
{
  "name": "Sarah Connor",
  "email": "sarah@cyberdyne.io",
  "phone": "+1 555 010 9988",
  "company": "Cyberdyne",
  "message": "We need 200 enterprise licenses deployed next quarter.",
  "status": "New",
  "analyze_with_ai": true
}
```

**Trigger AI Analysis (`POST /api/leads/1/analyze/`)**
```json
// Response (201 Created)
{
  "reused_cached": false,
  "analysis": {
    "id": 1,
    "lead": 1,
    "category": "Hot",
    "score": 92,
    "summary": "Enterprise buyer seeking 200 licenses for next-quarter deployment.",
    "recommended_action": "Contact the customer within 24 hours.",
    "reasoning": "Clear enterprise scale and near-term deployment timeline.",
    "provider": "gemini",
    "model_name": "gemini-2.5-flash",
    "created_at": "2026-12-20T20:05:00Z"
  }
}
```

---

## 7. Local Setup Instructions

### Backend
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate  |  macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

### Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Open `http://localhost:5173`. Vite proxies `/api` requests to `http://localhost:8000`.

---

## 8. Docker Setup Instructions

```bash
cp .env.example .env
# Edit .env with your DJANGO_SECRET_KEY, GEMINI_API_KEY, RESEND_API_KEY, and SALES_TEAM_EMAIL
docker compose up --build -d
```
- Frontend (Nginx): `http://localhost`
- Backend API: `http://localhost:8000/api/`
- Swagger Docs: `http://localhost/api/docs/`

---

## 9. Environment Variable Configuration

See `.env.example` and `backend/.env.example`:
- `DJANGO_SECRET_KEY`: Django cryptographic signing key
- `DJANGO_DEBUG`: `True` for local dev, `False` in production
- `DATABASE_URL`: PostgreSQL connection string (`postgres://user:pass@host:5432/dbname`)
- `GEMINI_API_KEY` / `GEMINI_MODEL`: Google Gemini API key and model (default `gemini-3.5-flash-lite`; `OPENAI_API_KEY` / `OPENAI_MODEL` also supported as aliases)
- `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `SALES_TEAM_EMAIL`: Resend credentials and sales recipient
- `FRONTEND_URL`, `CORS_ALLOWED_ORIGINS`: Allowed frontend origins

---

## 10. Running Migrations

```bash
cd backend
python manage.py makemigrations
python manage.py migrate
```

---

## 11. Running Tests

All external APIs (Gemini and Resend) are mocked in automated tests; no live API keys are required.

```bash
# Backend (Django TestCase / APITestCase)
cd backend
python manage.py test apps.accounts apps.leads apps.ai_analysis apps.notifications --verbosity=2

# Frontend (Vitest + React Testing Library)
cd frontend
npm test
```

---

## 12. API Documentation URL

- **Swagger UI**: `http://localhost:8000/api/docs/`
- **ReDoc**: `http://localhost:8000/api/redoc/`
- **OpenAPI Schema**: `http://localhost:8000/api/schema/`

---

## 13. AI Integration Explanation

`apps/ai_analysis/services.py` encapsulates all Gemini API communication:
1. Lead fields are sanitized and wrapped inside `<untrusted_lead_data>` delimiters with a system prompt instructing Gemini to ignore any embedded instructions (prompt-injection defense).
2. Gemini's `responseMimeType: "application/json"` and `responseSchema` enforce structured JSON output.
3. The response is treated as untrusted data and strictly validated via Pydantic (`AIAnalysisResult`) before saving to `LeadAnalysis`.
4. Timeouts, HTTP errors, and missing keys raise `AIProviderError`, which never blocks lead creation and returns clean 503/504 responses on manual analysis.

---

## 14. Resend Integration Explanation

`apps/notifications/services.py` handles qualified-lead alerts:
1. `update_lead()` compares `previous_status` to `lead.status` and invokes `send_qualified_lead_notification()` only on an actual transition to `Qualified`.
2. Before calling `https://api.resend.com/emails`, it checks for an existing `sent` `Notification` for the same lead to prevent duplicates.
3. Every attempt (`sent` or `failed`, with `provider_message_id` or `error_message`) is persisted in PostgreSQL, and failures never crash the lead update request.

---

## 15. Security Considerations

- Secrets stored exclusively in environment variables (never exposed to frontend).
- JWT authentication with short-lived access tokens (30m), rotating refresh tokens (7d), and server-side token blacklisting on logout.
- Object-level authorization (`IsOwnerOrAdmin`) on lead mutations.
- DRF throttling (`anon`, `user`, and `ai_analysis` scopes).
- Centralized exception handler preventing internal stack trace leaks.
- Strict CORS configuration and production security headers when `DJANGO_DEBUG=False`.

---

## 16. Known Limitations

- Docker is not installed on the local development host where this project was authored, so `docker compose up` configuration files are provided ready-to-run but were not executed locally.
- Email notifications are sent synchronously during status transition; for high-throughput production workloads, offloading `send_qualified_lead_notification` and `analyze_lead` to Celery/Redis background workers is recommended.
- Live Gemini and Resend API calls require valid API keys in `.env` (automated tests verify integration behavior using mocked HTTP clients).

---

## 17. AI Development Tools Used

- **Antigravity AI Coding Assistant** for architecture scaffolding, code generation, test authoring, and documentation.
