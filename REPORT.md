# Implementation report

## Done
- Founder and Official Provider profiles with clickable email, phone and Instagram; designer credit.
- 19 jackets with galleries. Names, categories and prices unchanged. Pink track jacket not included.
- "100+ pieces available" shown store-wide. M, L, XL selectable; S, XXL blocked in browser and server.
- Order form, order status page, admin page (delivery fee, order list), Razorpay order creation,
  signature verification and webhook. The simulated checkout was removed.
- Delivery: free for Rohtak City (PIN 124001); otherwise the business confirms ₹200–₹300 before payment.
- Contact, Delivery, Refunds & returns, Privacy and Terms pages; sitemap, robots.txt, share image.

## Tested
Type check, production build and 166 automated checks on 320, 390 and 1366 px screens.

## Not tested
- **Real Razorpay.** Tests used a stand-in gateway. Do step 5 of DEPLOY.md with your test keys.
- Your real Vercel and database accounts, and a physical phone.

## Limits
- No email or SMS is sent. Customers see confirmation on the order page; keep its link.
  The business must check /admin for new orders and contact customers about delivery fees.
- Stock is not counted or reduced. Confirm availability before asking a customer to pay.
- The Rohtak rule relies on the address the customer types. Check it before dispatch.
- Admin access is a single shared token. Order spam protection is basic.

## Owner confirmations
1. Razorpay KYC, account approval and credentials.
2. Authorisation to sell the 14 jackets pending verification. Remove any that cannot be confirmed.
3. Real photos for the nine illustration-only jackets.
4. Actual availability of each jacket in M, L and XL, and garment measurements.
5. Rohtak PIN codes that get free delivery (currently 124001 only).
6. Return, exchange, cancellation and refund rules and timelines; delivery timelines and courier.
7. Legal business name, address, GST status, dispute terms and how long order data is kept.
8. Naitik Nagpal's consent to publish their email, phone and Instagram.
9. Rights to use the homepage and section photos, which show clothes not in the catalogue.
