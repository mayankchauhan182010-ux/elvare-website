import { createFileRoute } from "@tanstack/react-router";
import {
  body,
  getOrder,
  handle,
  HttpError,
  json,
  startPayment,
  verifyPayment,
} from "@/server/orders.server";

const token = (request: Request) => request.headers.get("x-order-token") ?? "";

export const Route = createFileRoute("/api/orders/$id")({
  server: {
    handlers: {
      GET: ({ request, params }) =>
        handle(async () => json(await getOrder(params.id, token(request)))),
      POST: ({ request, params }) =>
        handle(async () => {
          const data = await body(request);
          if (data.action === "pay") return json(await startPayment(params.id, token(request)));
          if (data.action === "verify")
            return json(await verifyPayment(params.id, token(request), data));
          throw new HttpError(400, "Unknown action.");
        }),
    },
  },
});
