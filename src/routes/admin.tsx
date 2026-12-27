import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Page } from "@/components/page";
import { inr } from "@/lib/catalog";

type Row = {
  id: string;
  token: string;
  status: string;
  items: { name: string; size: string; qty: number }[];
  customer: Record<string, string>;
  subtotal: number;
  delivery_fee: number | null;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
};

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Orders — ÉLVARÉ" }, { name: "robots", content: "noindex" }] }),
  component: Admin,
});

function Admin() {
  const [key, setKey] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [fees, setFees] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");

  async function api(body?: unknown) {
    const response = await fetch("/api/admin/orders", {
      method: body ? "PATCH" : "GET",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    return data;
  }

  async function run(body?: unknown) {
    setMessage("");
    try {
      if (body) await api(body);
      setRows(await api());
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Request failed.");
    }
  }

  return (
    <Page title="Orders">
      <form
        className="flex gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          void run();
        }}
      >
        <input
          type="password"
          aria-label="Admin token"
          placeholder="Admin token"
          value={key}
          onChange={(event) => setKey(event.target.value)}
          className="min-h-11 min-w-0 flex-1 border-b border-ink bg-transparent"
        />
        <button className="min-h-11 bg-ink px-5 text-inverse" type="submit">
          Load
        </button>
      </form>
      {message ? <p role="alert">{message}</p> : null}
      {rows?.length === 0 ? <p>No orders yet.</p> : null}
      {rows?.map((row) => (
        <article key={row.id} className="space-y-2 border border-line bg-paper p-4 text-sm">
          <h2 className="font-serif text-2xl">
            {row.id} · {row.status.replaceAll("_", " ")}
          </h2>
          <p>{row.items.map((i) => `${i.name} ${i.size} × ${i.qty}`).join(", ")}</p>
          <p>
            {row.customer.name} ·{" "}
            <a className="underline" href={`tel:+91${row.customer.phone}`}>
              {row.customer.phone}
            </a>{" "}
            · {row.customer.email}
          </p>
          <p>
            {row.customer.address}, {row.customer.city}, {row.customer.state} {row.customer.pincode}
          </p>
          <p>
            Items {inr(row.subtotal / 100)} · Delivery{" "}
            {row.delivery_fee === null ? "not set" : inr(row.delivery_fee / 100)}
            {row.razorpay_payment_id ? ` · ${row.razorpay_payment_id}` : ""}
          </p>
          {!row.razorpay_order_id &&
          ["awaiting_delivery_quote", "awaiting_payment"].includes(row.status) ? (
            <div className="flex flex-wrap gap-3">
              <input
                inputMode="numeric"
                aria-label={`Delivery fee in rupees for ${row.id}`}
                placeholder="Delivery ₹"
                value={fees[row.id] ?? ""}
                onChange={(event) => setFees({ ...fees, [row.id]: event.target.value })}
                className="min-h-11 w-28 border-b border-ink bg-transparent"
              />
              <button
                type="button"
                className="min-h-11 underline"
                disabled={!fees[row.id]?.trim()}
                onClick={() =>
                  run({ id: row.id, deliveryFee: Math.round(Number(fees[row.id]) * 100) })
                }
              >
                Confirm fee
              </button>
            </div>
          ) : null}
          <div className="flex flex-wrap gap-4">
            <button
              type="button"
              className="min-h-11 underline"
              onClick={() =>
                navigator.clipboard
                  .writeText(`${location.origin}/order/${row.id}#${row.token}`)
                  .then(() => setMessage(`Customer link copied for ${row.id}.`))
              }
            >
              Copy customer link
            </button>
            {["awaiting_delivery_quote", "awaiting_payment", "payment_failed"].includes(
              row.status,
            ) ? (
              <button
                type="button"
                className="min-h-11 underline"
                onClick={() => run({ id: row.id, cancel: true })}
              >
                Cancel order
              </button>
            ) : null}
          </div>
        </article>
      ))}
    </Page>
  );
}
