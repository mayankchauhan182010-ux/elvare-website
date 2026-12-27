import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/cormorant-garamond/400-italic.css";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/outfit/300.css";
import "@fontsource/outfit/400.css";
import "@fontsource/outfit/500.css";
import appCss from "../styles.css?url";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "ÉLVARÉ — Beyond the Ordinary" },
      {
        name: "description",
        content:
          "ÉLVARÉ — varsity and bomber jackets. Beyond the ordinary.",
      },
      { name: "theme-color", content: "#141311" },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "ÉLVARÉ" },
      { property: "og:title", content: "ÉLVARÉ — Beyond the Ordinary" },
      { property: "og:description", content: "Varsity and bomber jackets." },
      ...(import.meta.env.VITE_SITE_URL
        ? [{ property: "og:image", content: `${import.meta.env.VITE_SITE_URL}/og.jpg` }]
        : []),
    ],
    links: [
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "stylesheet", href: appCss },
    ],
  }),
  notFoundComponent: () => (
    <p className="p-10 text-center">
      Page not found. <a className="underline" href="/">Return to the shop</a>
    </p>
  ),
  component: () => (
    <html lang="en" className="antialiased" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body className="bg-ivory font-sans text-ink">
        <Outlet />
        <Scripts />
      </body>
    </html>
  ),
});
