import { createHmac, timingSafeEqual } from "node:crypto";
import { config } from "./config.server";

export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function validSignature(message: string, signature: string, secret: string) {
  if (!secret || !signature) return false;
  return safeEqual(createHmac("sha256", secret).update(message).digest("hex"), signature);
}

async function call<T>(path: string, body?: unknown): Promise<T> {
  const c = config();
  const response = await fetch(`${c.apiBase}/v1/${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      authorization: `Basic ${Buffer.from(`${c.keyId}:${c.keySecret}`).toString("base64")}`,
      "content-type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error(`Razorpay request failed (${response.status})`);
  return (await response.json()) as T;
}

export const createGatewayOrder = (amount: number, receipt: string) =>
  call<{ id: string }>("orders", { amount, currency: "INR", receipt });

export type GatewayPayment = {
  id: string;
  order_id: string;
  amount: number;
  currency: string;
  status: string;
};

export const fetchPayment = (id: string) =>
  call<GatewayPayment>(`payments/${encodeURIComponent(id)}`);
