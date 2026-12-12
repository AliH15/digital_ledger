# KhataFlow — Digital Khata & Business Ledger

KhataFlow is a mobile-first Digital Khata (Udhaar / Jama ledger) web application built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Shadcn/UI**, **Prisma ORM**, and **Supabase (PostgreSQL & Auth)**.

## Features

- **Dashboard Overview**: Real-time summary cards for **Total You Will Get (Jama)** in Emerald Green (`#10B981`), **Total You Will Give (Udhaar)** in Rose Red (`#EF4444`), and **Net Balance**.
- **Customer & Supplier Directory**: Instant search by name or phone, filter tabs (`All`, `Customers`, `Suppliers`), last transaction dates, and modal to add new contacts.
- **Atomic Ledger Accounting**: Server Actions backed by `prisma.$transaction` using PostgreSQL `DECIMAL(14, 2)` (never `Float`) so `Customer.netBalance` stays accurate whenever entries are created, updated, or deleted.
- **WhatsApp Payment Reminders**: One-click pre-filled reminder links (`https://wa.me/<phone>?text=...`) tailored to each contact's balance.
- **Authentication & Isolation**: Supabase Auth supporting **Google OAuth** and **Email/Password**, with Next.js `proxy.ts` route protection and strict per-user data isolation.
- **Multi-Business Support & Navbar Switcher**: Create multiple shops/businesses under a single user account and switch between them directly from the navbar, with isolated contacts, balances, and exports per business.
- **PDF Statements & CSV Backups**:
  - **Download Statement (PDF)** on every customer/supplier ledger page with Business Name, Contact Details, itemized Gave/Got table, and Net Balance.
  - **Export All Data (CSV)** on the dashboard for full ledger backups.

---

## Local Development Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Fill in the required variables from your **Supabase** project dashboard:

| Variable | Where to find it in Supabase |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | **Project Settings → API → Project URL** |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | **Project Settings → API → Project API keys (`anon` `public`)** |
| `DATABASE_URL` | **Project Settings → Database → Connection string (Transaction pooler, port `6543`, append `?pgbouncer=true&connection_limit=1`)** |
| `DIRECT_URL` | **Project Settings → Database → Connection string (Direct / Session connection, port `5432`)** |
| `NEXT_PUBLIC_SITE_URL` | Optional canonical URL (e.g., `http://localhost:3000` locally or `https://your-app.vercel.app` in production) |

### 3. Configure Supabase Authentication

1. In Supabase Dashboard, open **Authentication → Providers**:
   - Enable **Email** provider.
   - Enable **Google** provider with your Google Cloud OAuth Client ID & Secret.
2. Under **Authentication → URL Configuration**:
   - Set **Site URL** to `http://localhost:3000` (or your production Vercel URL).
   - Add Redirect URLs:
     - `http://localhost:3000/auth/callback`
     - `https://<your-vercel-domain>/auth/callback`

### 4. Push Database Schema & Generate Prisma Client

```bash
npx prisma generate
npx prisma db push
```

### 5. Start Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Deploying to Vercel

1. Push this repository to GitHub.
2. Go to [Vercel](https://vercel.com/new) and import the repository.
3. Add all environment variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `DATABASE_URL`, `DIRECT_URL`, and `NEXT_PUBLIC_SITE_URL`) under **Project Settings → Environment Variables**.
4. Vercel automatically runs `npm run build` (`prisma generate && next build`).
5. After deployment, add your live `https://<your-app>.vercel.app/auth/callback` URL to Supabase **Authentication → URL Configuration → Redirect URLs**.
