# WebIntentOS

> **"Your Intent. Your Agents. Your Control."**

WebIntentOS is an AI-powered personal action operating system built on the MERN stack (`JavaScript`) with **LangGraph.js** multi-agent orchestration, **Zod**-validated structured LLM outputs, **Socket.IO** real-time telemetry, a strict human-in-the-loop **Approval Center**, and an atomic **Simulated Demo Wallet** ledger.

Instead of merely replying with chat text, WebIntentOS parses natural-language goals, dispatches specialized agents against real backend APIs and MongoDB state, pauses for explicit user permission before consequential actions, verifies persisted state after execution, and maintains an append-only audit trail.

---

## Key Capabilities

- **Intent Console & LangGraph.js Orchestration**
  - Parses natural-language requests via **Groq (`openai/gpt-oss-120b`)**, **xAI Grok**, or **OpenAI GPT** adapters—and transparently falls back to **Deterministic Demo Mode** when no API key is configured.
  - Validates all structured LLM outputs with **Zod** schemas and uses a strict tool allowlist (`server/src/tools/registry.js`).
  - Detects missing critical parameters (e.g., `"Book me a flight"` without route details) and pauses at a LangGraph checkpoint to ask for clarification before resuming.
  - Generates AI Supervisor comparison & cost recommendations from verified database results.

- **4 Specialized Agents + Central Supervisor**
  - **Shopping Agent**: Searches, filters, and compares products; requests approval before adding items to the MongoDB cart or placing orders.
  - **Flight Agent**: Searches seeded simulated Indian domestic flights, compares fares & baggage, and prepares flight bookings.
  - **Hotel Agent**: Searches seeded simulated hotels by city, budget, rating, and amenities; computes multi-night totals.
  - **Payment Agent**: Reads Demo Wallet balances via `WalletService`, checks sufficiency, and prepares payment authorization requests without ever mutating balances directly.

- **Permission & Approval Center**
  - Three-tier permission model: Read-Only Actions, Important Decisions (selecting flight/hotel/cart item), and Consequential Actions (simulated payment, placing orders, confirming bookings).
  - Approvals are bound to `userId`, `workflowId`, `workflowVersion`, `actionType`, `exactParameters`, `amount`, and `expiresAt`.
  - Supports **Approve & Execute**, **Reject**, and **Modify** (with automatic workflow version bump).

- **Simulated Demo Wallet & Immutable Ledger**
  - Supports simulated INR demo top-ups, atomic conditional debits, Mongoose replica-set ACID transactions (with standalone compensating rollback fallback), idempotency keys (preventing duplicate payments), non-negative balance enforcement, and CSV export.

- **Post-Execution State Verification & Audit Trail**
  - `verificationService` verifies persisted MongoDB records (`Cart` items, `WalletTransaction` ledger entries, `Wallet` balances, `Booking`s, and `Order`s) before completing any workflow.
  - Append-only `AuditLog` records every intent, agent activation, approval decision, payment attempt, and verification result.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite, JavaScript, Tailwind CSS, React Router DOM, Axios, Lucide React, Recharts, Framer Motion, Socket.IO Client |
| **Backend** | Node.js, Express.js, JavaScript, Mongoose, JWT, bcryptjs, Zod, Socket.IO, Helmet, express-rate-limit, Morgan |
| **AI & Orchestration** | LangGraph.js (`@langchain/langgraph`), Groq (`openai/gpt-oss-120b`), xAI Grok & OpenAI GPT adapters, Zod structured JSON validation |
| **Database** | MongoDB / MongoDB Atlas (14 collections) |

---

## Project Structure

```text
webIntentOS/
  client/
    public/
      _redirects            # Netlify SPA fallback
    src/
      components/           # Reusable UI components (Sidebar, Topbar, WorkflowTimeline, ApprovalCard, etc.)
      context/              # AuthContext, ToastContext
      pages/                # 12 application pages
      services/             # Axios API client & Socket.IO client
      utils/                # INR & date formatters
    .env.example            # Optional split-deployment frontend env vars
    vercel.json             # Vercel SPA rewrite rules
    package.json
  server/
    src/
      agents/               # Supervisor, Shopping, Flight, Hotel, Payment agents
      ai/                   # LLM providers (Groq/Grok/OpenAI), intentParser, domainRouter, workflowPlanner, responseFormatter
      config/               # Environment loader & MongoDB connection (auto-detects replica-set transactions)
      controllers/          # Auth, Intent, Workflow, Approval, Wallet controllers
      middleware/           # JWT auth, Zod validation, sanitization, error handling
      models/               # 14 Mongoose schemas
      orchestration/        # LangGraph.js StateGraph, workflowState, workflowExecutor, recovery
      routes/               # Modular Express REST routers
      seed/                 # Seed scripts for products, flights, hotels, and demo user
      services/             # walletService, approvalService, verificationService, auditService, notificationService, socketService
      tools/                # Predefined Zod-validated Tool Registry
      utils/                # API response helpers & idempotency utilities
      app.js
      server.js
    package.json
  .env.example
  .gitignore
  README.md
```

---

## Prerequisites

- **Node.js** v18+ (tested on Node v24)
- **MongoDB** (local `mongodb://127.0.0.1:27017/webintentos` or **MongoDB Atlas** URI)

---

## Local Setup & Installation

### 1. Configure Backend Environment Variables

Copy `.env.example` to `server/.env`:

```bash
cp .env.example server/.env
```

Edit `server/.env`:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGO_URI=mongodb://127.0.0.1:27017/webintentos
JWT_SECRET=replace-with-a-strong-random-jwt-secret-key
JWT_EXPIRES_IN=7d

# AI Provider: groq | grok | openai
AI_PROVIDER=groq
AI_MODEL=openai/gpt-oss-120b
GROQ_API_KEY=
XAI_API_KEY=
OPENAI_API_KEY=
```

> **Note on AI Keys**:
> - Setting `GROQ_API_KEY` enables live LLM parsing and recommendations across `groq`, `grok`, and `openai` modes (via Groq's OpenAI-compatible API).
> - If no API key is configured, WebIntentOS runs transparently in **Deterministic Demo Mode** (indicated in the UI and Settings) without pretending a live LLM request succeeded.

### 2. Install Dependencies

```bash
# Backend
cd server
npm install

# Frontend
cd ../client
npm install
```

### 3. Seed Demo Data

```bash
cd server
npm run seed
```

Seeds:
- **21 products** across Laptops, Smartphones, Headphones, and Accessories (INR pricing)
- **12 simulated flights** connecting Delhi, Mumbai, Goa, Bangalore, Hyderabad, and Chennai
- **11 simulated hotels** across the same cities
- **Hackathon Demo Account**: `demo@webintentos.ai` / `Demo@1234` with a **₹25,000 Demo Wallet** and initial ledger entry

### 4. Run Locally

Open two terminals:

**Terminal 1 — Backend (`http://localhost:5000`)**
```bash
cd server
npm run dev
```

**Terminal 2 — Frontend (`http://localhost:5173`)**
```bash
cd client
npm run dev
```

Production build check for frontend:
```bash
cd client
npm run build
```

---

## REST API Overview

| Module | Endpoints |
|---|---|
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/demo`, `GET /api/auth/me` |
| **Dashboard & User** | `GET /api/user/dashboard`, `GET /api/user/ai-status`, `PATCH /api/user/profile`, `PATCH /api/user/settings`, `GET /api/user/audit-logs` |
| **Intents** | `POST /api/intents`, `GET /api/intents` |
| **Agents** | `GET /api/agents`, `GET /api/agents/:id`, `POST /api/agents/:id/execute` |
| **Workflows** | `GET /api/workflows`, `GET /api/workflows/:id`, `POST /api/workflows`, `POST /api/workflows/:id/select`, `POST /api/workflows/:id/prepare-payment`, `POST /api/workflows/:id/resume`, `POST /api/workflows/:id/cancel` |
| **Approvals** | `GET /api/approvals`, `GET /api/approvals/pending`, `GET /api/approvals/:id`, `POST /api/approvals/:id/approve`, `POST /api/approvals/:id/reject`, `POST /api/approvals/:id/modify` |
| **Shopping & Cart** | `GET /api/products`, `GET /api/products/:id`, `GET /api/cart`, `POST /api/cart/items`, `PATCH /api/cart/items/:id`, `DELETE /api/cart/items/:id`, `POST /api/cart/checkout`, `GET /api/cart/orders` |
| **Travel (Simulated)** | `GET /api/flights`, `GET /api/hotels`, `POST /api/bookings`, `GET /api/bookings` |
| **Wallet & Payments** | `GET /api/wallet`, `POST /api/wallet/topup`, `GET /api/wallet/transactions`, `POST /api/payments/prepare`, `POST /api/payments/authorize`, `GET /api/payments/:id` |
| **Notifications** | `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all` |
| **Health** | `GET /api/health` |

---

## Hackathon Demo Scenarios

1. **Multi-Agent Travel Planning (Delhi → Goa)**
   - Sign in with **Instant Demo Account** on `/auth` (₹25,000 Demo Wallet).
   - Submit: `"Plan a three-day trip from Delhi to Goa for two people. Find suitable flights and hotels, compare the options, and calculate the total cost."`
   - Flight Agent and Hotel Agent search in parallel → AI Supervisor compares options → Select Flight (approve) → Select Hotel (approve) → Payment Agent prepares payment authorization → Approve payment → Simulated bookings and wallet debit are verified in MongoDB.

2. **Shopping Comparison & Verified Cart Update**
   - Submit: `"Find me a smartphone under ₹30,000 with at least 256GB storage, compare the best options, and add my preferred choice to the cart."`
   - Compare matching phones → Request Cart Approval → Approve → Verified item appears in your Cart.

3. **Missing Information Clarification**
   - Submit: `"Book me a flight"` → Workflow pauses with a clarification question → Provide departure, destination, date, and passengers to resume.

4. **Insufficient Wallet Balance**
   - Attempt a payment exceeding your current Demo Wallet balance → Payment Agent flags the shortfall and blocks the debit safely without corrupting the ledger.

---

## Production Deployment Guide

### Backend (`server/` → Render / Railway / Fly.io)
- **Root Directory**: `server`
- **Build Command**: `npm install`
- **Start Command**: `npm start`
- **Required Env Vars**: `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` (comma-separated allowed frontend URLs), `AI_PROVIDER`, `AI_MODEL`, `GROQ_API_KEY` (and/or `XAI_API_KEY`, `OPENAI_API_KEY`).
- Ensure MongoDB Atlas **Network Access** permits connections from your backend host.

### Frontend (`client/` → Vercel / Netlify)
- **Root Directory**: `client`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Required Env Vars**:
  - `VITE_API_URL=https://your-backend-domain.com/api`
  - `VITE_SOCKET_URL=https://your-backend-domain.com`
- SPA routing rewrites are preconfigured in `client/vercel.json` and `client/public/_redirects`.

---

## Simulated Services Disclosure

- **Demo Wallet**: All wallet balances, top-ups, and payment debits represent simulated demo ledger entries in MongoDB—no real banking or payment gateway is connected.
- **Flights & Hotels**: Flight schedules and hotel reservations use seeded simulated data for demonstration purposes and are clearly labeled as simulated in the UI and API responses.
