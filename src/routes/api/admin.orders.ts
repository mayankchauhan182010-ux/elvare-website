import { createFileRoute } from "@tanstack/react-router";
import { adminList, adminUpdate, body, handle, json } from "@/server/orders.server";

export const Route = createFileRoute("/api/admin/orders")({
  server: {
    handlers: {
      GET: ({ request }) => handle(async () => json(await adminList(request))),
      PATCH: ({ request }) =>
        handle(async () => {
          await adminUpdate(request, await body(request));
          return json({ ok: true });
        }),
    },
  },
});
