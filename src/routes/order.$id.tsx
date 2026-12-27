import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { Page } from "@/components/page";
import { inr } from "@/lib/catalog";

type Order = {
  id: string;
  status: string;
  items: { id: string; name: string; size: string; qty: number; price: number }[];
  city: string;
  subtotal: number;
  deliveryFee: number | null;
  total: number | null;
};

type Checkout = { open: () => void; on: (event: string, run: () => void) => void };
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => Checkout;
  }
}

const LABELS: Record<string, string> = {
  awaiting_delivery_quote: "Waiting for your delivery charge",
  awaiting_payment: "Ready for payment",
  processing: "Payment received by the gateway, awaiting confirmation",
  payment_failed: "Payment failed",
  paid: "Order confirmed",
  cancelled: "Order cancelled",
  refunded: "Refunded",
  partially_refunded: "Partly refunded",
};

const money = (paise: number) => inr(paise / 100);

export const Route = createFileRoute("/order/$id")({
  head: () => ({
    meta: [{ title: "Your order — ÉLVARÉ" }, { name: "robots", content: "noindex" }],
  }),
  component: OrderPage,
});

function loadCheckout() {
  if (window.Razorpay) return Promise.resolve();
  return new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new Error("Could not load the payment window. Check your connection."));
    };
    document.body.appendChild(script);
  });
}

function OrderPage() {
  const { id } = Route.useParams();
  const [order, setOrder] = useState<Order | null>(null);
  const [payments, setPayments] = useState({ payments: false, testMode: false });
  const [message, setMessage] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);

  const api = useCallback(
    async (body?: Record<string, unknown>) => {
      const response = await fetch(`/api/orders/${encodeURIComponent(id)}`, {
        method: body ? "POST" : "GET",
        headers: {
          "content-type": "application/json",
          // The private key sits after # so it is never written to server logs.
          "x-order-token": window.location.hash.slice(1),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Something went wrong.");
      return data;
    },
    [id],
  );

  const refresh = useCallback(() => {
    api()
      .then(setOrder)
      .catch((error: Error) => setMessage(error.message));
  }, [api]);

  useEffect(() => {
    refresh();
    fetch("/api/config")
      .then((r) => r.json())
      .then(setPayments)
      .catch(() => {});
  }, [refresh]);

  async function pay() {
    setBusy(true);
    setMessage("");
    try {
      await loadCheckout();
      const start = await api({ action: "pay" });
      const checkout = new window.Razorpay!({
        key: start.keyId,
        order_id: start.orderId,
        amount: start.amount,
        currency: "INR",
        name: "ÉLVARÉ",
        description: `Order ${id}`,
        prefill: start.prefill,
        theme: { color: "#141311" },
        handler: (result: Record<string, unknown>) => {
          api({ action: "verify", ...result })
            .then(setOrder)
            .catch(() =>
              setMessage(
                "We could not confirm the payment yet. Do not pay again; check this page shortly or contact us.",
              ),
            )
            .finally(() => setBusy(false));
        },
        modal: {
          ondismiss: () => {
            setBusy(false);
            refresh();
          },
        },
      });
      checkout.on("payment.failed", () =>
        setMessage("Payment failed. You have not been confirmed. You can try again."),
      );
      checkout.open();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong.");
      setBusy(false);
    }
  }

  const canPay = order && ["awaiting_payment", "payment_failed"].includes(order.status);

  return (
    <Page title="Your order">
      {message ? (
        <p role="alert" className="border border-ink px-4 py-3">
          {message}
        </p>
      ) : null}
      {order ? (
        <>
          <p className="text-sm">Order {order.id}</p>
          <p className="font-serif text-3xl text-ink" role="status">
            {LABELS[order.status] ?? order.status}
          </p>
          <ul className="divide-y divide-line">
            {order.items.map((item) => (
              <li key={`${item.id}-${item.size}`} className="flex justify-between gap-4 py-3">
                <span>
                  {item.name} · {item.size} × {item.qty}
                </span>
                <span className="tabular-nums">{money(item.price * item.qty)}</span>
              </li>
            ))}
          </ul>
          <dl className="space-y-2 border-t border-ink pt-4">
            <div className="flex justify-between">
              <dt>Items</dt>
              <dd>{money(order.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Delivery</dt>
              <dd>
                {order.deliveryFee === null
                  ? "₹200–₹300 (estimate)"
                  : order.deliveryFee === 0
                    ? "FREE"
                    : money(order.deliveryFee)}
              </dd>
            </div>
            {order.total !== null ? (
              <div className="flex justify-between text-lg text-ink">
                <dt>Total</dt>
                <dd>{money(order.total)}</dd>
              </div>
            ) : null}
          </dl>
          {order.status === "awaiting_delivery_quote" ? (
            <p>
              We will confirm your delivery charge and contact you. Nothing has been charged. Save
              this page’s link to return and pay.
            </p>
          ) : null}
          {canPay && payments.payments ? (
            <>
              {payments.testMode ? (
                <p className="border border-dashed border-stone px-3 py-2 text-sm">
                  Test mode: no real money moves and no order will be sent.
                </p>
              ) : null}
              <label className="flex gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={accepted}
                  onChange={(event) => setAccepted(event.target.checked)}
                />
                <span>
                  I accept the delivery charge, total, <a className="underline" href="/terms">terms</a>{" "}
                  and <a className="underline" href="/returns">refunds policy</a>.
                </span>
              </label>
              <button
                type="button"
                disabled={!accepted || busy}
                onClick={pay}
                className="min-h-12 w-full bg-ink text-xs tracking-widest text-inverse uppercase disabled:opacity-50"
              >
                Pay {money(order.total ?? 0)}
              </button>
            </>
          ) : null}
          {canPay && !payments.payments ? (
            <p>
              Online payment is not active yet. Please <a className="underline" href="/contact">contact us</a>.
            </p>
          ) : null}
          <button type="button" onClick={refresh} className="min-h-11 text-sm underline">
            Refresh status
          </button>
        </>
      ) : message ? null : (
        <p>Loading…</p>
      )}
    </Page>
  );
}
