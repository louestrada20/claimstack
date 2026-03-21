# TktDash

**A full-stack, multi-tenant SaaS platform for task management with bounty incentives.**

Built from the ground up with Next.js 16, React 19, TypeScript, Prisma, and Stripe — TktDash is a production-ready platform where organizations can create tickets, attach monetary bounties, and track resolution through a complete approval workflow.

> **Live:** [tktdash.com](https://tktdash.com)

---

## Features

### Multi-Tenant Organizations
- Organization-based data isolation with role-based access control (Member/Admin)
- Granular permissions: create, update, delete, resolve
- Invitation system with email-based onboarding
- Organization switcher with membership management

### Bounty System
- Attach monetary rewards to tickets
- Full resolution workflow: Request → Approve → Pay
- Hunter profiles with reputation tracking and reviews
- Public ticket sharing for external contributors

### Payments & Subscriptions
- Full Stripe integration — subscriptions, webhooks, billing portal
- Race condition protection via event timestamp-based idempotency
- Multi-tier subscription support (trial, active, past_due, canceled)
- Automated deprovisioning with multi-stage grace period and email notifications

### Authentication & Security
- Custom session-based auth with Argon2 password hashing
- Email verification and password reset flows
- Multi-stage rate limiting (IP + email-level) via Upstash Redis
- Credential-based API tokens for programmatic access

### AI Agent Integration (MCP)
- Custom Model Context Protocol server exposing 9 authenticated tools
- AI assistants can list, create, update, delete, and search tickets
- All operations scoped to authenticated organization context
- Secure credential system for agent access

### Real-Time Collaboration
- Threaded comments on tickets
- File attachments with CDN-backed storage (Vercel Blob)
- Status workflow: OPEN → IN_PROGRESS → DONE
- Email notifications for ticket events via Resend

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | Next.js 16 (App Router, Server Components, Server Actions) |
| **UI** | React 19, ShadCN/Radix UI, Tailwind CSS, Framer Motion |
| **Language** | TypeScript (strict mode) |
| **Database** | PostgreSQL + Prisma ORM |
| **Auth** | Custom session-based (Argon2 + Oslo crypto) |
| **Payments** | Stripe (subscriptions, webhooks, billing) |
| **Email** | Resend + React Email templates |
| **Background Jobs** | Inngest (event-driven workflows) |
| **Rate Limiting** | Upstash Redis |
| **File Storage** | Vercel Blob |
| **Analytics** | PostHog |
| **Error Tracking** | Sentry |
| **Testing** | Vitest + React Testing Library + Playwright (E2E) |
| **AI Integration** | Model Context Protocol (MCP) server |

---

## Architecture

Feature-based organization with clean separation of concerns:

```
src/
├── features/           # Domain-driven feature modules
│   ├── auth/           # Authentication & sessions
│   ├── ticket/         # Core ticket management
│   ├── bounty-claim/   # Bounty resolution workflow
│   ├── hunter/         # Hunter profiles & reputation
│   ├── organization/   # Multi-tenant org management
│   ├── memberships/    # Role-based access control
│   ├── stripe/         # Payment integration
│   ├── comment/        # Threaded discussions
│   ├── attachments/    # File uploads
│   ├── notifications/  # Email notifications
│   ├── review/         # Hunter review system
│   ├── invitation/     # Org invitation flow
│   └── deprovisioning/ # Account cleanup workflows
├── components/ui/      # ShadCN component library
├── lib/                # Shared utilities & config
├── actions/            # Server action patterns
└── mcp-server-ticketing/ # MCP server for AI agents
```

### Key Patterns
- **Server Actions** with `ActionState` for type-safe form handling
- **Zod validation** on all inputs (client + server)
- **Optimistic updates** via TanStack Query
- **Authorization checks** before every database operation
- **Feature-scoped components** — no global component soup

---

## Getting Started

### Prerequisites
- Node.js 24+
- Docker (for PostgreSQL)
- Stripe CLI (for webhook testing)

### Setup

```bash
git clone https://github.com/louestrada20/tktdash.git
cd tktdash
npm install

# Start PostgreSQL
docker-compose up -d

# Push schema & seed data
npx prisma db push
npm run seed

# Start dev server
npm run dev
```

### Environment Variables

Copy `.env.example` to `.env` and configure:

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `STRIPE_SECRET_KEY` | Stripe API key |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret |
| `RESEND_API_KEY` | Email delivery |
| `UPSTASH_REDIS_*` | Rate limiting |
| `NEXT_PUBLIC_POSTHOG_*` | Analytics (optional) |
| `SENTRY_DSN` | Error tracking (optional) |

### Development Scripts

```bash
npm run dev              # Next.js dev server (Turbopack)
npm run dev:full         # Full stack (DB + Next + Prisma Studio + Stripe + Inngest)
npm run dev:minimal      # Lightweight (DB + Next only)
npm run test             # Unit tests (Vitest)
npm run test:e2e         # E2E tests (Playwright)
npm run check            # Type check + lint
```

---

## Testing

- **Unit & Integration:** Vitest + React Testing Library with comprehensive mocking
- **E2E:** Playwright across Chromium, Firefox, and WebKit
- **Type Safety:** Strict TypeScript with separate test configs
- **CI-ready:** All tests runnable in headless environments

---

## License

MIT

---

Built by [Louis Estrada](https://github.com/louestrada20)
