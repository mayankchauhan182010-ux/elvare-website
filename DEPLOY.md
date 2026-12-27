# Deploying ÉLVARÉ from an Android phone

Use Chrome, with Desktop site switched on if a button is missing.
Do the steps in order. Nothing takes real money until step 6.

## 1. GitHub
1. github.com > + > New repository. Name `elvare-website`, **Private**, tick "Add a README", Create.
2. Add file > Upload files > choose `elvare-website-final.zip` > Commit changes.
3. Code > Codespaces > Create codespace on main. In the terminal paste:

       unzip -o elvare-website-final.zip && rm elvare-website-final.zip && git add -A && git commit -m "ELVARE final" && git push

4. Delete the codespace at github.com/codespaces.

## 2. Database (Neon)
1. neon.tech > sign up > New project (choose an Asia region, such as Singapore).
2. Copy the **connection string**. The website creates its table by itself.

## 3. Vercel
1. vercel.com > sign in with GitHub > Add New > Project > import `elvare-website`.
2. Add environment variables: `DATABASE_URL` and `ADMIN_TOKEN` (make up 24 or more random characters).
3. Deploy. A deployed address is reachable by anyone who has it, so do not share it yet.
4. Add `SITE_URL` and `VITE_SITE_URL` with your address, then Redeploy.

Vercel's free Hobby plan does not allow commercial use. A selling store needs a paid plan.

## 4. Razorpay test mode
1. Sign up at razorpay.com and switch the dashboard to **Test Mode**.
2. Generate test API keys. Add `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in Vercel.
3. Add a webhook:
   - URL: `https://YOUR-SITE/api/webhook/razorpay`
   - Secret: make one up, and add the same value in Vercel as `RAZORPAY_WEBHOOK_SECRET`
   - Events: `payment.captured`, `payment.failed`, `order.paid`, `refund.processed`
4. Set payment capture to **automatic** in the dashboard settings. Redeploy.

## 5. Test on your phone
- Order with City `Rohtak`, PIN `124001`: delivery shows FREE. Pay with Razorpay's test methods.
- Try a failed test payment. The order must not show "Order confirmed".
- Order to another city. Open `YOUR-SITE/admin`, enter your token, confirm a fee of 200 to 300,
  copy the customer link, open it and pay.
- In the Razorpay dashboard, check the webhook shows success.

## 6. Going live (business owner only)
1. Complete the items in `REPORT.md` under "Owner confirmations".
2. Finish Razorpay KYC and website approval.
3. Replace the test keys with live keys, add the webhook again in Live Mode,
   set `PAYMENTS_LIVE_ENABLED=true`, and Redeploy.
4. Place one small real order and refund it from the dashboard.

## Daily use
- **Orders:** `/admin`. Treat an order as paid only if it says "paid"; confirm in Razorpay before dispatch.
- **Refunds:** issue them in the Razorpay dashboard. The order updates through the webhook.
- **Sold-out size:** in `src/lib/catalog.ts`, add `soldOut: ["M"],` to that jacket.
- **Release a held jacket:** delete its `hold:` line, only after it is confirmed.
