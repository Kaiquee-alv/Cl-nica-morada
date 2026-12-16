# Workspace

## Overview

PsiClínica — sistema completo de gestão para clínica de psicologia. pnpm workspace monorepo, TypeScript, React + Vite + Express + PostgreSQL + Drizzle ORM.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite, Tailwind CSS, React Query, wouter (routing), react-hook-form + zod, recharts
- **File uploads**: multer (stored in `/tmp/clinic-docs`)

## Architecture

```
artifacts/
  api-server/          Express REST API (port 8080)
    src/routes/        All route handlers
      patients.ts, appointments.ts, records.ts, payments.ts, dashboard.ts, documents.ts
  clinica-psi/         React + Vite frontend (port 19176, served at /)
    src/
      App.tsx          Router + QueryClient + Layout
      components/
        Layout.tsx     Sidebar navigation
        StatusBadge.tsx  Status chips for appointments/payments/records
      pages/
        Dashboard.tsx, Patients.tsx, PatientDetail.tsx, PatientForm.tsx
        Appointments.tsx, AppointmentForm.tsx
        Records.tsx, RecordDetail.tsx, RecordForm.tsx
        Payments.tsx, PaymentForm.tsx
      lib/utils.ts     formatDate, formatCurrency, formatCPF, label helpers
lib/
  db/                  Drizzle schema + DB client
    src/schema/        patients, appointments, clinical_records, payments, documents
  api-spec/            OpenAPI spec (openapi.yaml)
  api-zod/             Generated Zod schemas
  api-client-react/    Generated React Query hooks (via Orval)
```

## Features

1. **Dashboard** — stats (today's appointments, monthly patients, revenue, pending payments), upcoming appointments list, bar chart of monthly revenue
2. **Pacientes** — list with search + pagination, full CRUD, patient detail with tabs (Dados, Agendamentos, Prontuários, Pagamentos, Documentos)
3. **Agendamentos** — list with status/date filters, inline status update, CRUD
4. **Prontuários** — clinical records with date filters, detail view with print/export, CRUD
5. **Financeiro** — payments with status/date filters, revenue chart, inline status update, running totals

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Sample Data

5 patients, 8 appointments, 4 clinical records, 7 payments seeded via `artifacts/api-server/src/seed.ts`.

## Color Theme

- Primary: sage green/teal `hsl(160 45% 35%)`
- Background: warm off-white `hsl(48 30% 97%)`
- Appointment status: scheduled=blue, completed=green, cancelled=gray, no_show=orange
- Payment status: paid=green, pending=yellow, exempt=gray

## Language

All UI text is in Brazilian Portuguese. Dates: DD/MM/YYYY. Currency: R$ X.XXX,XX.
