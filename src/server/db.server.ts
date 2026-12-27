import pg from "pg";
import { config } from "./config.server";

let pool: pg.Pool | undefined;
let ready: Promise<unknown> | undefined;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  token TEXT NOT NULL,
  status TEXT NOT NULL,
  items JSONB NOT NULL,
  customer JSONB NOT NULL,
  subtotal INTEGER NOT NULL,
  delivery_fee INTEGER,
  razorpay_order_id TEXT UNIQUE,
  razorpay_payment_id TEXT,
  refunded INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
)`;

export async function query<T extends pg.QueryResultRow>(text: string, values: unknown[] = []) {
  if (!pool) {
    pool = new pg.Pool({ connectionString: config().database, max: 1 });
    // Hosted databases close idle connections; without this handler the server would crash.
    pool.on("error", (error) => console.error("Database connection closed:", error.message));
  }
  ready ??= pool.query(SCHEMA).catch((error) => {
    ready = undefined;
    throw error;
  });
  await ready;
  return (await pool.query<T>(text, values)).rows;
}
