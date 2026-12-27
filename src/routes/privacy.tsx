import { createFileRoute } from "@tanstack/react-router";
import { Heading, Page, Unconfirmed } from "@/components/page";

export const Route = createFileRoute("/privacy")({
  head: () => ({ meta: [{ title: "Privacy — ÉLVARÉ" }] }),
  component: () => (
    <Page title="Privacy">
      <Heading>What we collect</Heading>
      <p>
        When you place an order we store your name, email, mobile number, delivery address and order
        details, to process, deliver and support that order.
      </p>
      <Heading>Payments</Heading>
      <p>
        Payments are handled by Razorpay. Card, bank and UPI credentials are entered with Razorpay
        and are not stored by this website. We keep the payment reference and status.
      </p>
      <Heading>On your device</Heading>
      <p>Your shopping bag is saved in your browser so it is there when you return.</p>
      <Heading>Your choices</Heading>
      <p>
        To ask about, correct or delete your information, contact customer support.{" "}
        <Unconfirmed>how long order records are kept and who can see them.</Unconfirmed>
      </p>
    </Page>
  ),
});
