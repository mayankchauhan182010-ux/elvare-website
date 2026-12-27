// End-to-end test: local database, a stand-in payment gateway and a real browser.
// It does NOT contact Razorpay. Repeat a payment with your own Razorpay test keys before launch.
// Run: npm run test:e2e   (needs Playwright's Chromium; set CHROMIUM=/path/to/chrome if required)
import { execSync, spawn } from "node:child_process";
import { createHmac } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import http from "node:http";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const SECRET = "test_key_secret_value";
const HOOK = "test_webhook_secret_value";
const ADMIN = "test-admin-token-0123456789abcdef";
let passed = 0;
let failed = 0;
const ok = (value, message) => {
  value ? passed++ : failed++;
  console.log(`${value ? "PASS" : "FAIL"} ${message}`);
};
const sign = (text, key) => createHmac("sha256", key).update(text).digest("hex");

const orders = new Map();
const payments = new Map();
const gateway = http.createServer((req, res) => {
  let body = "";
  req.on("data", (chunk) => (body += chunk));
  req.on("end", () => {
    const send = (data) => {
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify(data));
    };
    if (req.url === "/v1/orders") {
      const data = JSON.parse(body);
      const id = `order_${orders.size + 1}`;
      orders.set(id, data);
      return send({ id, ...data });
    }
    send(payments.get(req.url.split("/").pop()) ?? {});
  });
});
const pay = (orderId, status = "captured", amount = orders.get(orderId).amount) => {
  const payment = { id: `pay_${payments.size + 1}`, order_id: orderId, amount, currency: "INR", status };
  payments.set(payment.id, payment);
  return payment;
};

execSync("npx vite build", { env: { ...process.env, NITRO_PRESET: "node-server" }, stdio: "ignore" });

const db = await PGlite.create();
const socket = new PGLiteSocketServer({ db, port: 55432, host: "127.0.0.1" });
await socket.start();
await new Promise((done) => gateway.listen(55433, done));

const BASE = "http://127.0.0.1:4310";
let server;
async function start(extra) {
  server?.kill();
  await new Promise((done) => setTimeout(done, 500));
  server = spawn("node", [".output/server/index.mjs"], {
    env: { PATH: process.env.PATH, PORT: "4310", HOST: "127.0.0.1", ...extra },
    stdio: ["ignore", "ignore", "inherit"],
  });
  for (let i = 0; i < 60; i++) {
    try {
      await fetch(`${BASE}/api/config`);
      return;
    } catch {
      await new Promise((done) => setTimeout(done, 250));
    }
  }
  throw new Error("Server did not start");
}
const api = async (path, { method = "GET", body, headers = {}, raw } = {}) => {
  const response = await fetch(BASE + path, {
    method,
    headers: { "content-type": "application/json", ...headers },
    body: raw ?? (body ? JSON.stringify(body) : undefined),
  });
  const text = await response.text();
  let data = text;
  try {
    data = JSON.parse(text);
  } catch {}
  return { status: response.status, data };
};

let browser;
try {
  await start({});
  let r = await api("/api/config");
  ok(!r.data.ordering && !r.data.payments, "nothing is active without settings");
  r = await api("/api/orders", { method: "POST", body: {} });
  ok(r.status === 503, "orders are refused without settings");

  const env = {
    DATABASE_URL: "postgres://postgres@127.0.0.1:55432/postgres?sslmode=disable",
    ADMIN_TOKEN: ADMIN,
    RAZORPAY_KEY_ID: "rzp_test_abc",
    RAZORPAY_KEY_SECRET: SECRET,
    RAZORPAY_WEBHOOK_SECRET: HOOK,
    RAZORPAY_API_BASE: "http://127.0.0.1:55433",
  };
  await start({ ...env, RAZORPAY_KEY_ID: "rzp_live_abc" });
  r = await api("/api/config");
  ok(!r.data.payments, "live keys stay off without PAYMENTS_LIVE_ENABLED");
  await start(env);
  r = await api("/api/config");
  ok(r.data.payments && r.data.testMode, "test mode is active with test keys");

  const customer = (city, pincode, phone = "9000000001") => ({
    name: "Test Buyer",
    email: "buyer@example.com",
    phone,
    address: "12 Test Street, Model Town",
    city,
    state: "Haryana",
    pincode,
  });
  const order = (items, c) => api("/api/orders", { method: "POST", body: { items, customer: c } });
  const item = { id: "midnight-patch", size: "M", qty: 1, price: 1 };

  for (const size of ["S", "XXL"]) {
    r = await order([{ ...item, size }], customer("Rohtak", "124001"));
    ok(r.status === 400, `size ${size} is rejected by the server`);
  }
  r = await order([{ ...item, id: "cobalt-court" }], customer("Rohtak", "124001"));
  ok(r.status === 400, "a jacket pending verification is rejected");
  r = await order([{ ...item, qty: -1 }], customer("Rohtak", "124001"));
  ok(r.status === 400, "a negative quantity is rejected");

  const rohtak = (await order([item], customer("Rohtak", "124001"))).data;
  const header = { "x-order-token": rohtak.token };
  r = await api(`/api/orders/${rohtak.id}`, { headers: header });
  ok(r.data.deliveryFee === 0 && r.data.total === 149900, "Rohtak is free; price set by server");
  r = await api(`/api/orders/${rohtak.id}`, { headers: { "x-order-token": "wrong" } });
  ok(r.status === 404, "an order cannot be read without its key");

  r = await api(`/api/orders/${rohtak.id}`, { method: "POST", headers: header, body: { action: "pay" } });
  const gid = r.data.orderId;
  ok(r.data.amount === 149900 && !JSON.stringify(r.data).includes(SECRET), "payment order has no secret");
  const good = pay(gid);
  r = await api(`/api/orders/${rohtak.id}`, {
    method: "POST",
    headers: header,
    body: { action: "verify", razorpay_payment_id: good.id, razorpay_signature: "bad" },
  });
  ok(r.status === 400, "a forged signature is rejected");
  r = await api(`/api/orders/${rohtak.id}`, { headers: header });
  ok(r.data.status === "awaiting_payment", "a forged signature leaves the order unpaid");

  const hook = (event, payment, key = HOOK) => {
    const raw = JSON.stringify({ event, payload: { payment: { entity: payment } } });
    return api("/api/webhook/razorpay", {
      method: "POST",
      raw,
      headers: { "x-razorpay-signature": sign(raw, key) },
    });
  };
  ok((await hook("payment.captured", good, "nope")).status === 400, "a forged webhook is rejected");
  await hook("payment.captured", pay(gid, "captured", 100));
  r = await api(`/api/orders/${rohtak.id}`, { headers: header });
  ok(r.data.status === "awaiting_payment", "a wrong amount never confirms an order");
  await hook("payment.failed", pay(gid, "failed"));
  r = await api(`/api/orders/${rohtak.id}`, { headers: header });
  ok(r.data.status === "payment_failed", "a failed payment is recorded");
  await hook("payment.captured", good);
  await hook("payment.captured", good);
  await hook("payment.failed", pay(gid, "failed"));
  r = await api(`/api/orders/${rohtak.id}`, { headers: header });
  ok(r.data.status === "paid", "verified webhook confirms; repeats and late failures do not undo it");
  await hook("refund.processed", { order_id: gid, amount_refunded: 149900 });
  r = await api(`/api/orders/${rohtak.id}`, { headers: header });
  ok(r.data.status === "refunded", "a full refund is recorded");

  const away = (await order([item], customer("Delhi", "110001", "9000000002"))).data;
  const h2 = { "x-order-token": away.token };
  r = await api(`/api/orders/${away.id}`, { headers: h2 });
  ok(r.data.status === "awaiting_delivery_quote" && r.data.total === null, "outside Rohtak waits for a fee");
  r = await api(`/api/orders/${away.id}`, { method: "POST", headers: h2, body: { action: "pay" } });
  ok(r.status === 409, "cannot pay before the fee is confirmed");
  const admin = { authorization: `Bearer ${ADMIN}` };
  const fee = (deliveryFee) =>
    api("/api/admin/orders", { method: "PATCH", headers: admin, body: { id: away.id, deliveryFee } });
  ok((await api("/api/admin/orders")).status === 401, "admin list needs the token");
  for (const amount of [0, 10000, 40000]) ok((await fee(amount)).status === 400, `fee ${amount / 100} is refused`);
  ok((await fee(25000)).status === 200, "fee 250 is accepted");
  r = await api(`/api/orders/${away.id}`, { headers: h2 });
  ok(r.data.total === 174900, "total includes the confirmed fee");

  const { chromium } = await import(process.env.PLAYWRIGHT ?? "playwright");
  browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
  for (const [tag, width, height] of [["mobile", 390, 844], ["desktop", 1366, 850], ["small", 320, 700]]) {
    const page = await browser.newPage({ viewport: { width, height } });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    // Stand-in for the Razorpay window: "pays" immediately and returns a signed result.
    await page.route("https://checkout.razorpay.com/**", (route) =>
      route.fulfill({
        contentType: "text/javascript",
        body: "window.Razorpay=class{constructor(o){this.o=o}on(){}async open(){const r=await window.fakePay(this.o.order_id);this.o.handler(r)}}",
      }),
    );
    await page.exposeFunction("fakePay", (orderId) => {
      const p = pay(orderId);
      return { razorpay_payment_id: p.id, razorpay_order_id: orderId, razorpay_signature: sign(`${orderId}|${p.id}`, SECRET) };
    });
    await page.goto(BASE, { waitUntil: "networkidle" });
    const shot = async (name) => {
      if (tag === "small" || !process.env.SHOTS) return;
      await page.waitForTimeout(700);
      await page.screenshot({ path: `${process.env.SHOTS}/${tag}-${name}.png` });
    };
    const view = async (id) => {
      await page.evaluate((i) => {
        document.documentElement.style.scrollBehavior = "auto";
        document.getElementById(i).scrollIntoView();
      }, id);
    };
    await shot("01-home");
    for (const [id, name] of [["new", "02-new"], ["collections", "03-collections"], ["about", "04-about"], ["team", "05-team"], ["contact", "06-contact-section"]]) {
      await view(id);
      await shot(name);
    }
    for (const img of await page.locator("img").all()) await img.scrollIntoViewIfNeeded();
    await page.waitForTimeout(600);
    ok((await page.$$eval("img", (a) => a.filter((i) => !i.complete || !i.naturalWidth).length)) === 0, `${tag} images load`);
    const cards = page.locator("#collections article");
    ok((await cards.count()) === 19, `${tag} 19 jackets`);
    for (const [name, n] of [["Varsity", 17], ["Bomber", 2], ["All", 19]]) {
      await page.locator("#collections").getByRole("button", { name, exact: true }).last().click();
      ok((await cards.count()) === n, `${tag} filter ${name}`);
    }
    await page.selectOption("#collections select", "low");
    ok((await cards.first().innerText()).includes("1,299"), `${tag} sort low`);
    await page.selectOption("#collections select", "high");
    ok((await cards.first().innerText()).includes("1,499"), `${tag} sort high`);
    ok((await page.getByText("100+ pieces available").count()) > 0, `${tag} inventory message`);

    const dialog = page.getByRole("dialog");
    const open = (name) => cards.filter({ hasText: name }).locator("button").first().click();
    const names = await page.locator("#collections article h3").allInnerTexts();
    const bad = [];
    for (const name of names) {
      await open(name);
      const thumbs = dialog.getByRole("button", { name: /Show photo/ });
      for (let k = 0; k < (await thumbs.count()); k++) {
        await thumbs.nth(k).click();
        const [w, src] = await dialog.locator("img").first().evaluate(async (i) => {
          await i.decode().catch(() => {});
          return [i.naturalWidth, i.getAttribute("src")];
        });
        const labelled = (await dialog.getByText("Illustrative image, not a photograph").count()) === 1;
        if (!w || src.includes("-illus") !== labelled) bad.push(src);
      }
      await page.keyboard.press("Escape");
    }
    ok(bad.length === 0, `${tag} galleries load and are labelled ${bad.slice(0, 3)}`);

    await open("Midnight Patch");
    for (const size of ["S", "XXL"]) ok(await dialog.getByRole("button", { name: size, exact: true }).isDisabled(), `${tag} ${size} cannot be selected`);
    for (const size of ["M", "L", "XL"]) ok(await dialog.getByRole("button", { name: size, exact: true }).isEnabled(), `${tag} ${size} can be selected`);
    await shot("07-product");
    await dialog.getByRole("button", { name: "M", exact: true }).click();
    await page.getByRole("button", { name: "Add to bag" }).click();
    await shot("08-bag");
    await page.getByRole("button", { name: "Checkout", exact: true }).click();
    const phone = { mobile: "9111111111", desktop: "9222222222", small: "9333333333" }[tag];
    for (const [k, v] of Object.entries(customer("Delhi", "110001", phone))) await page.fill(`#buyer-${k}`, v);
    ok((await page.getByTestId("delivery-fee").innerText()).includes("200"), `${tag} outside estimate shown`);
    await page.fill("#buyer-city", "Rohtak");
    await page.fill("#buyer-pincode", "124001");
    ok((await page.getByTestId("delivery-fee").innerText()) === "FREE", `${tag} Rohtak free shown`);
    await shot("09-checkout");
    await page.getByRole("button", { name: "Continue to order summary" }).click();
    await page.getByRole("button", { name: /^Pay/ }).waitFor();
    ok(await page.getByRole("button", { name: /^Pay/ }).isDisabled(), `${tag} must accept charges first`);
    await shot("10-order");
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: /^Pay/ }).click();
    await page.getByText("Order confirmed").waitFor();
    ok(true, `${tag} verified payment confirms the order`);
    await shot("11-confirmed");

    for (const [path, name] of [["/contact", "12-contact"], ["/delivery", "13-delivery"], ["/returns", "14-returns"], ["/privacy", "15-privacy"], ["/terms", "16-terms"], ["/admin", "17-admin"]]) {
      const res = await page.goto(BASE + path, { waitUntil: "networkidle" });
      ok(res.status() === 200, `${tag} ${path} opens`);
      ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${tag} ${path} fits screen`);
      await shot(name);
    }
    await page.fill("[aria-label='Admin token']", ADMIN);
    await page.getByRole("button", { name: "Load" }).click();
    await page.getByRole("button", { name: "Copy customer link" }).first().waitFor();
    ok(true, `${tag} admin lists orders`);

    await page.goto(BASE, { waitUntil: "networkidle" });
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${tag} home fits screen`);
    const hrefs = await page.$$eval("a", (a) => a.map((x) => x.getAttribute("href")));
    for (const want of [
      "mailto:mayank.chauhan182010@gmail.com", "tel:+919315478880", "https://www.instagram.com/mayank._1821",
      "mailto:naitiknagpal3@gmail.com", "tel:+917575949448", "https://www.instagram.com/naitiknagpal007",
    ]) ok(hrefs.includes(want), `${tag} link ${want}`);
    for (const href of new Set(hrefs.filter((h) => h?.startsWith("/")))) ok((await api(href)).status === 200, `${tag} internal link ${href}`);
    ok(!/grok/i.test(await page.content()), `${tag} no leftover builder branding`);
    ok(errors.length === 0, `${tag} no browser errors ${errors.slice(0, 2)}`);
    await page.close();
  }
  for (const path of ["/sitemap.xml", "/robots.txt", "/og.jpg", "/favicon.svg"]) ok((await api(path)).status === 200, path);

  const walk = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));
  const client = walk(".output/public").filter((f) => f.endsWith(".js")).map((f) => readFileSync(f, "utf8")).join("");
  ok(!/RAZORPAY_KEY_SECRET|RAZORPAY_WEBHOOK_SECRET|DATABASE_URL|ADMIN_TOKEN|createHmac/.test(client), "no secrets or server code in the browser files");
} catch (error) {
  ok(false, `test run stopped: ${error.message.slice(0, 600)}`);
} finally {
  await browser?.close();
  server?.kill();
  gateway.close();
  await socket.stop();
  await db.close();
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}
