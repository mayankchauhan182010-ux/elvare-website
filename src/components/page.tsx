import type { ReactNode } from "react";
import { founder, provider } from "@/lib/business";

export function Page({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-ivory text-ink">
      <header className="border-b border-line px-4 py-5 text-center">
        <a href="/" className="font-serif text-3xl tracking-[0.2em]">
          ÉLVARÉ
        </a>
      </header>
      <main className="mx-auto w-full max-w-2xl flex-1 px-5 py-12">
        <h1 className="font-serif text-5xl">{title}</h1>
        <div className="mt-8 space-y-5 text-base leading-relaxed text-charcoal">{children}</div>
      </main>
      <footer className="border-t border-line px-5 py-8 text-center text-sm">
        <nav className="flex flex-wrap justify-center gap-x-5 gap-y-2" aria-label="Help">
          {[
            ["/", "Shop"],
            ["/contact", "Contact"],
            ["/delivery", "Delivery"],
            ["/returns", "Refunds & returns"],
            ["/privacy", "Privacy"],
            ["/terms", "Terms"],
          ].map(([href, label]) => (
            <a key={href} href={href} className="underline-offset-4 hover:underline">
              {label}
            </a>
          ))}
        </nav>
        <p className="mt-5 text-xs text-stone">Website Designed &amp; Created by {founder.name}</p>
      </footer>
    </div>
  );
}

export function Heading({ children }: { children: ReactNode }) {
  return <h2 className="pt-4 font-serif text-3xl text-ink">{children}</h2>;
}

/** Marks a policy detail that the business has not yet confirmed. */
export function Unconfirmed({ children }: { children: ReactNode }) {
  return (
    <span className="border border-dashed border-stone px-1 text-ink">
      To be confirmed by the business: {children}
    </span>
  );
}

export function ContactLines({ person }: { person: typeof provider }) {
  const link = "inline-block min-h-11 py-2 underline underline-offset-4 break-all";
  return (
    <ul className="text-sm">
      <li>
        <a className={link} href={`mailto:${person.email}`}>
          {person.email}
        </a>
      </li>
      <li>
        <a className={link} href={`tel:+91${person.phone}`}>
          +91 {person.phone}
        </a>
      </li>
      <li>
        <a
          className={link}
          href={`https://www.instagram.com/${person.instagram}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          @{person.instagram}
        </a>
      </li>
    </ul>
  );
}
