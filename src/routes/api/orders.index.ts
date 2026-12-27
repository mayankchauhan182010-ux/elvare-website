import { createFileRoute } from "@tanstack/react-router";
import { body, createOrder, handle, json } from "@/server/orders.server";

export const Route = createFileRoute("/api/orders/")({
  server: {
    handlers: {
      POST: ({ request }) => handle(async () => json(await createOrder(await body(request)), 201)),
    },
  },
});
