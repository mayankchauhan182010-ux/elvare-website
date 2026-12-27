import { createFileRoute } from "@tanstack/react-router";
import { handle, json, webhook } from "@/server/orders.server";

export const Route = createFileRoute("/api/webhook/razorpay")({
  server: {
    handlers: {
      POST: ({ request }) =>
        handle(async () => {
          // The signature covers the raw bytes, so read text before parsing.
          await webhook(await request.text(), request.headers.get("x-razorpay-signature") ?? "");
          return json({ ok: true });
        }),
    },
  },
});
