import { randomBytes } from "node:crypto";
import { canOrder, MAX_PER_LINE, productById } from "@/lib/catalog";
import { isAllowedQuote, isRohtakCity } from "@/lib/delivery";
import { config, readiness } from "./config.server";
import { query } from "./db.server";
import {
  createGatewayOrder,
  fetchPayment,
  safeEqual,
  validSignature,
  type GatewayPayment,
} from "./razorpay.server";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

type Row = {
  id: string;
  token: string;
  status: string;
  items: { id: string; name: string; size: string; qty: number; price: number }[];
  customer: Record<string, string>;
  subtotal: number;
  delivery_fee: number | null;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  refunded: number;
  created_at: string;
};

const PAYABLE = ["awaiting_payment", "payment_failed", "processing"];

export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "cache-control": "no-store" } });
}

export async function handle(work: () => Promise<Response>) {
  try {
    return await work();
  } catch (error) {
    if (error instanceof HttpError) return json({ error: error.message }, error.status);
    console.error("Order request failed:", error instanceof Error ? error.message : error);
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
}

export async function body(request: Request) {
  if (!request.headers.get("content-type")?.includes("application/json"))
    throw new HttpError(415, "Send JSON.");
  const text = await request.text();
  if (text.length > 20000) throw new HttpError(413, "Request is too large.");
  try {
    const data = JSON.parse(text);
    if (data && typeof data === "object") return data as Record<string, unknown>;
  } catch {
    /* handled below */
  }
  throw new HttpError(400, "Invalid request.");
}

const text = (value: unknown, label: string, pattern: RegExp) => {
  const clean = typeof value === "string" ? value.trim() : "";
  if (!pattern.test(clean)) throw new HttpError(400, `Please check the ${label}.`);
  return clean;
};

/** Prices always come from the server's catalogue, never from the browser. */
function priceItems(input: unknown) {
  if (!Array.isArray(input) || input.length === 0 || input.length > 30)
    throw new HttpError(400, "Your bag is empty or too large.");
  const seen = new Set<string>();
  return input.map((line) => {
    const product = productById(String(line?.id));
    const size = String(line?.size);
    const qty = Number(line?.qty);
    const key = `${line?.id}/${size}`;
    if (!product || !canOrder(product, size) || seen.has(key))
      throw new HttpError(400, "An item or size in your bag is not available.");
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_PER_LINE)
      throw new HttpError(400, "Please check the quantities in your bag.");
    seen.add(key);
    return { id: product.id, name: product.name, size, qty, price: product.price * 100 };
  });
}

export async function createOrder(data: Record<string, unknown>) {
  if (!readiness().ordering) throw new HttpError(503, "Online ordering is not active yet.");
  const items = priceItems(data.items);
  const c = (data.customer ?? {}) as Record<string, unknown>;
  const customer = {
    name: text(c.name, "name", /^.{2,80}$/),
    email: text(c.email, "email", /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/),
    phone: text(c.phone, "10-digit mobile number", /^[6-9]\d{9}$/),
    address: text(c.address, "address", /^[\s\S]{8,300}$/),
    city: text(c.city, "city", /^.{2,60}$/),
    state: text(c.state, "state", /^.{2,60}$/),
    pincode: text(c.pincode, "6-digit PIN code", /^[1-9]\d{5}$/),
  };
  const [{ recent }] = await query<{ recent: number }>(
    `SELECT count(*)::int AS recent FROM orders
     WHERE customer->>'phone' = $1 AND created_at > now() - interval '1 hour'`,
    [customer.phone],
  );
  if (recent >= 5) throw new HttpError(429, "Too many orders. Please contact us instead.");

  const free = isRohtakCity(customer.city, customer.pincode);
  const id = `ELV-${randomBytes(5).toString("hex").toUpperCase()}`;
  const token = randomBytes(24).toString("base64url");
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  await query(
    `INSERT INTO orders (id, token, status, items, customer, subtotal, delivery_fee)
     VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [
      id,
      token,
      free ? "awaiting_payment" : "awaiting_delivery_quote",
      JSON.stringify(items),
      JSON.stringify(customer),
      subtotal,
      free ? 0 : null,
    ],
  );
  return { id, token };
}

async function find(id: string, token: string) {
  if (!config().database) throw new HttpError(503, "Online ordering is not active yet.");
  const [row] = await query<Row>("SELECT * FROM orders WHERE id = $1", [id]);
  if (!row || !safeEqual(row.token, token)) throw new HttpError(404, "Order not found.");
  return row;
}

const view = (row: Row) => ({
  id: row.id,
  status: row.status,
  items: row.items,
  city: row.customer.city,
  subtotal: row.subtotal,
  deliveryFee: row.delivery_fee,
  total: row.delivery_fee === null ? null : row.subtotal + row.delivery_fee,
});

export const getOrder = async (id: string, token: string) => view(await find(id, token));

export async function startPayment(id: string, token: string) {
  if (!readiness().payments) throw new HttpError(503, "Online payment is not active yet.");
  const row = await find(id, token);
  if (row.delivery_fee === null || !PAYABLE.includes(row.status) || row.status === "processing")
    throw new HttpError(409, "This order cannot be paid right now.");
  priceItemsStillAvailable(row);
  const amount = row.subtotal + row.delivery_fee;
  let gatewayId = row.razorpay_order_id;
  if (!gatewayId) {
    const created = await createGatewayOrder(amount, row.id);
    const [saved] = await query<Row>(
      `UPDATE orders SET razorpay_order_id = COALESCE(razorpay_order_id, $2), updated_at = now()
       WHERE id = $1 RETURNING *`,
      [row.id, created.id],
    );
    gatewayId = saved.razorpay_order_id;
  }
  return {
    keyId: config().keyId,
    orderId: gatewayId,
    amount,
    prefill: {
      name: row.customer.name,
      email: row.customer.email,
      contact: row.customer.phone,
    },
  };
}

function priceItemsStillAvailable(row: Row) {
  for (const item of row.items) {
    const product = productById(item.id);
    if (!product || !canOrder(product, item.size))
      throw new HttpError(409, "An item in this order is no longer available. Please contact us.");
  }
}

/** The only path to "paid": a captured INR payment for the exact amount of this order. */
async function settle(payment: GatewayPayment) {
  const [row] = await query<Row>("SELECT * FROM orders WHERE razorpay_order_id = $1", [
    payment.order_id,
  ]);
  if (!row || row.delivery_fee === null) return;
  if (payment.currency !== "INR" || payment.amount !== row.subtotal + row.delivery_fee) return;
  const next =
    payment.status === "captured"
      ? "paid"
      : payment.status === "authorized"
        ? "processing"
        : payment.status === "failed"
          ? "payment_failed"
          : null;
  if (!next) return;
  // A late "failed" or "authorized" event must never overwrite a paid or refunded order.
  await query(
    `UPDATE orders SET status = $2, razorpay_payment_id = $3, updated_at = now()
     WHERE id = $1 AND status NOT IN ('paid','refunded','partially_refunded')
       AND NOT ($2 = 'payment_failed' AND status = 'processing')`,
    [row.id, next, payment.id],
  );
}

export async function verifyPayment(id: string, token: string, data: Record<string, unknown>) {
  const row = await find(id, token);
  const paymentId = String(data.razorpay_payment_id ?? "");
  const signature = String(data.razorpay_signature ?? "");
  if (
    !row.razorpay_order_id ||
    !validSignature(`${row.razorpay_order_id}|${paymentId}`, signature, config().keySecret)
  )
    throw new HttpError(400, "Payment could not be verified.");
  const payment = await fetchPayment(paymentId);
  if (payment.order_id !== row.razorpay_order_id)
    throw new HttpError(400, "Payment could not be verified.");
  await settle(payment);
  return getOrder(id, token);
}

export async function webhook(raw: string, signature: string) {
  if (!validSignature(raw, signature, config().webhookSecret))
    throw new HttpError(400, "Invalid signature.");
  const event = JSON.parse(raw);
  if (["payment.captured", "payment.failed", "order.paid"].includes(event.event)) {
    const payment = event.payload?.payment?.entity;
    if (payment) await settle(payment);
  }
  if (event.event === "refund.processed") {
    const payment = event.payload?.payment?.entity;
    if (payment) {
      // amount_refunded is the running total, so repeated deliveries are harmless.
      await query(
        `UPDATE orders SET refunded = GREATEST(refunded, $2),
           status = CASE WHEN GREATEST(refunded, $2) >= subtotal + delivery_fee
                    THEN 'refunded' ELSE 'partially_refunded' END,
           updated_at = now()
         WHERE razorpay_order_id = $1`,
        [payment.order_id, Number(payment.amount_refunded) || 0],
      );
    }
  }
}

function requireAdmin(request: Request) {
  const expected = config().adminToken;
  const given = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (!expected || !config().database) throw new HttpError(503, "Admin is not configured.");
  if (!safeEqual(given, expected)) throw new HttpError(401, "Wrong admin token.");
}

export async function adminList(request: Request) {
  requireAdmin(request);
  return query<Row>("SELECT * FROM orders ORDER BY created_at DESC LIMIT 200");
}

export async function adminUpdate(request: Request, data: Record<string, unknown>) {
  requireAdmin(request);
  const [row] = await query<Row>("SELECT * FROM orders WHERE id = $1", [String(data.id)]);
  if (!row) throw new HttpError(404, "Order not found.");
  // Once a payment has been started, the amount is locked.
  const open =
    !row.razorpay_order_id && ["awaiting_delivery_quote", "awaiting_payment"].includes(row.status);
  if (data.cancel === true) {
    if (!["awaiting_delivery_quote", "awaiting_payment", "payment_failed"].includes(row.status))
      throw new HttpError(409, "This order cannot be cancelled here.");
    await query("UPDATE orders SET status = 'cancelled', updated_at = now() WHERE id = $1", [row.id]);
    return;
  }
  const fee = Number(data.deliveryFee);
  if (!open) throw new HttpError(409, "The delivery fee can no longer be changed.");
  if (!isAllowedQuote(fee, row.customer.city))
    throw new HttpError(400, "Enter ₹200 to ₹300 (₹0 is allowed only for Rohtak addresses).");
  await query(
    `UPDATE orders SET delivery_fee = $2, status = 'awaiting_payment', updated_at = now()
     WHERE id = $1 AND razorpay_order_id IS NULL`,
    [row.id, fee],
  );
}
