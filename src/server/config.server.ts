const env = (name: string) => process.env[name]?.trim() ?? "";

export function config() {
  const keyId = env("RAZORPAY_KEY_ID");
  const live = keyId.startsWith("rzp_live_");
  const adminToken = env("ADMIN_TOKEN");
  const database = env("DATABASE_URL");
  return {
    database,
    keyId,
    keySecret: env("RAZORPAY_KEY_SECRET"),
    webhookSecret: env("RAZORPAY_WEBHOOK_SECRET"),
    adminToken: adminToken.length >= 24 ? adminToken : "",
    live,
    /** Live keys do nothing until the owner also sets PAYMENTS_LIVE_ENABLED=true. */
    liveBlocked: live && env("PAYMENTS_LIVE_ENABLED") !== "true",
    // A substitute gateway address is honoured only with test keys (used by automated tests).
    apiBase: (!live && env("RAZORPAY_API_BASE")) || "https://api.razorpay.com",
  };
}

export function readiness() {
  const c = config();
  const ordering = Boolean(c.database && c.adminToken);
  const payments =
    ordering && Boolean(c.keyId && c.keySecret && c.webhookSecret) && !c.liveBlocked;
  return { ordering, payments, testMode: payments && !c.live };
}
