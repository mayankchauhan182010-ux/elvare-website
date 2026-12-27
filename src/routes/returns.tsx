import { createFileRoute } from "@tanstack/react-router";
import { Heading, Page, Unconfirmed } from "@/components/page";

export const Route = createFileRoute("/returns")({
  head: () => ({ meta: [{ title: "Refunds & returns — ÉLVARÉ" }] }),
  component: () => (
    <Page title="Refunds & returns">
      <Heading>How to ask</Heading>
      <p>
        Contact customer support on the <a className="underline" href="/contact">Contact page</a>{" "}
        with your order number, the reason and clear photographs. Please wait for our reply before
        sending anything back.
      </p>
      <Heading>Returns and exchanges</Heading>
      <p>
        <Unconfirmed>
          which items qualify, the condition and tags required, the request window, exchange rules,
          who pays return delivery, and the treatment of damaged or wrong items.
        </Unconfirmed>
      </p>
      <Heading>Refunds</Heading>
      <p>
        An approved refund is sent to the original payment method through our payment gateway. It is
        not instant: your bank or payment provider needs time to show it.
      </p>
      <p>
        <Unconfirmed>
          review and refund timelines, and whether delivery charges are refunded.
        </Unconfirmed>
      </p>
      <Heading>Cancellations</Heading>
      <p>You may leave an order unpaid and nothing is charged.</p>
      <p>
        <Unconfirmed>whether and until when a paid order can be cancelled.</Unconfirmed>
      </p>
      <p>Nothing on this page limits rights you have under applicable consumer law.</p>
    </Page>
  ),
});
