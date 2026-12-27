import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      GET: ({ request }) => {
        const origin = process.env.SITE_URL?.replace(/\/$/, "") || new URL(request.url).origin;
        return new Response(
          `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /order/\nDisallow: /api/\nSitemap: ${origin}/sitemap.xml\n`,
          { headers: { "content-type": "text/plain" } },
        );
      },
    },
  },
});
