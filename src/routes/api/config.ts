import { createFileRoute } from "@tanstack/react-router";
import { readiness } from "@/server/config.server";
import { json } from "@/server/orders.server";

export const Route = createFileRoute("/api/config")({
  server: { handlers: { GET: () => json(readiness()) } },
});
