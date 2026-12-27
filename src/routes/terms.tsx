import { createFileRoute } from "@tanstack/react-router";
import { Page, Unconfirmed } from "@/components/page";

export const Route = createFileRoute("/terms")({
  head: () => ({ meta: [{ title: "Terms — ÉLVARÉ" }] }),
  component: () => (
    <Page title="Terms">
      <p>
        Prices are in Indian rupees. An order is confirmed only after your payment has been verified.
        If we cannot supply a paid order, contact and refund arrangements follow our refunds policy.
      </p>
      <p>
        Images marked as illustrative are not photographs of the product. Items marked as pending
        verification cannot be ordered.
      </p>
      <p>
        <Unconfirmed>
          legal business name, business address, GST registration if any, and the governing law and
          dispute terms.
        </Unconfirmed>
      </p>
    </Page>
  ),
});
