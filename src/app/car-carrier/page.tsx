import type { Metadata } from "next";
import { scenes } from "@/data/vehicles";
import { RequestLayout } from "@/components/forms/RequestLayout";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { carrierFields } from "@/lib/forms/definitions";

export const metadata: Metadata = {
  title: "Car Carrier",
  description: "Book Maridady Motors car carrier transport for your vehicle, from the port or anywhere in Kenya.",
};

export default function Page() {
  return (
    <RequestLayout
      eyebrow="Car Carrier"
      title={<>Car carrier <em className="text-silver">trip booking</em></>}
      intro="Have your vehicle collected from the port, a yard or an address and delivered to you, by the Maridady car carrier."
      image={scenes.dashboard}
      imageAlt="Maridady Motors clients at the showroom"
      crumb="Car Carrier"
      heading="Book a trip"
      points={["Collection from Mombasa port, a yard or any address", "Handover to you or to someone you name", "The team confirms the price and trip date before collection"]}
      whatsapp={"Hello Maridady Motors, I'd like to book the car carrier."}
    >
      <EnquiryForm kind="carrier" tone="light" subject="Car Carrier" fields={carrierFields} submitLabel="Book the carrier" />
    </RequestLayout>
  );
}
