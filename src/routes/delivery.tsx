import { createFileRoute } from "@tanstack/react-router";
import { Heading, Page, Unconfirmed } from "@/components/page";

export const Route = createFileRoute("/delivery")({
  head: () => ({ meta: [{ title: "Delivery — ÉLVARÉ" }] }),
  component: () => (
    <Page title="Delivery">
      <Heading>Charges</Heading>
      <p>Rohtak City (PIN 124001): free delivery.</p>
      <p>
        Outside Rohtak City: estimated ₹200–₹300. We confirm the exact charge for your address
        before you pay. You are not charged until you accept it and pay.
      </p>
      <p>
        If you are in Rohtak with a different PIN code, we check your address and confirm the charge
        before payment.
      </p>
      <Heading>Timelines</Heading>
      <p>
        <Unconfirmed>dispatch and delivery times, courier partner and areas served.</Unconfirmed>
      </p>
    </Page>
  ),
});
