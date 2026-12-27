import { createFileRoute } from "@tanstack/react-router";
import { ContactLines, Heading, Page } from "@/components/page";
import { founder, provider } from "@/lib/business";

export const Route = createFileRoute("/contact")({
  head: () => ({ meta: [{ title: "Contact us — ÉLVARÉ" }] }),
  component: () => (
    <Page title="Contact us">
      <Heading>Customer support</Heading>
      <p>
        For orders, sizes, delivery, returns and refunds, contact our {provider.role},{" "}
        {provider.name}. Include your order number if you have one.
      </p>
      <ContactLines person={provider} />
      <Heading>Website creation &amp; development</Heading>
      <p>
        Contact Mayank for Website Creation &amp; Development Enquiries. Please do not send order
        questions here.
      </p>
      <ContactLines person={founder} />
    </Page>
  ),
});
