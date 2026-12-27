import { createFileRoute } from "@tanstack/react-router";

const PAGES = ["/", "/contact", "/delivery", "/returns", "/privacy", "/terms"];

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: ({ request }) => {
        const origin = process.env.SITE_URL?.replace(/\/$/, "") || new URL(request.url).origin;
        const urls = PAGES.map((path) => `<url><loc>${origin}${path}</loc></url>`).join("");
        return new Response(
          `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`,
          { headers: { "content-type": "application/xml" } },
        );
      },
    },
  },
});
