# ÉLVARÉ

TanStack Start (React 19), Tailwind 4, Postgres, Razorpay. Built for Vercel. Node 22.

    npm install
    npm run dev          # ordering stays off until .env values exist
    npm run typecheck
    npm run build
    npm run test:e2e     # local database, stand-in gateway, real browser

## Where things live
- `src/lib/catalog.ts` products, prices, holds, size availability
- `src/lib/business.ts` contacts and the inventory message
- `src/lib/delivery.ts` delivery rules (amounts in paise)
- `src/server/` pricing, orders, payment verification
- `src/routes/api/` order, admin and webhook endpoints
- `src/routes/` shop, order status, admin and policy pages

## Payment safety
Prices are calculated on the server. An order becomes paid only for a captured INR payment of the
exact amount, confirmed through a verified signature or webhook. Card details never reach this site.
Live keys are ignored unless `PAYMENTS_LIVE_ENABLED=true`.

See `DEPLOY.md` for setup and `REPORT.md` for status and open items.
