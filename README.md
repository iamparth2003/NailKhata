# NailKhata — Nail Factory Ledger & Assets Manager

A zero-backend-code web & installable mobile app (PWA) built with **React + TypeScript + Vite + Tailwind CSS**, backed directly by **Supabase** (PostgreSQL + Auth + Row Level Security).

## Features (Phase 1 & Assets)
- **Dashboard**: Total Money To Receive, Total Money To Give, Net Balance, Today's Cash In/Out, and Factory Assets Value.
- **Parties (Khata)**: Manage Buyers/Sellers, Raw Wire Suppliers, Workers/Staff, and Transport Vendors with per-person running balances, WhatsApp reminders, and CSV export.
- **Cashbook**: Filter all transactions by entry type, payment mode (`Cash`, `UPI`, `Bank`, `Cheque`, `Credit`), or keyword, and export CSV.
- **Factory Assets**: Track nail-making machines, polishing drums, dies, and vehicles along with repair/maintenance logs.
- **Instant Demo Mode**: Try every screen immediately with local browser storage before connecting Supabase.

## Running Locally
```bash
npm install
npm run dev
```

## Connecting Supabase (Cloud Sync Across Phone & Laptop)
1. Create a free project on [Supabase](https://supabase.com).
2. Run the SQL script in [`supabase/schema.sql`](supabase/schema.sql) inside Supabase **SQL Editor**.
3. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. Restart `npm run dev` or deploy to Vercel / Netlify with those environment variables.
