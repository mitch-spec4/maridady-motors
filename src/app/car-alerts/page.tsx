import type { Metadata } from "next";
import { scenes } from "@/data/vehicles";
import { RequestLayout } from "@/components/forms/RequestLayout";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { alertFields } from "@/lib/forms/definitions";

export const metadata: Metadata = {
  title: "Car Alerts",
  description: "Get an email when a car matching your search is listed at Maridady Motors.",
};

export default function Page() {
  return (
    <RequestLayout
      eyebrow="Email and SMS alerts"
      title={<>Never miss <em className="text-silver">your car</em></>}
      intro="Tell us the car you are looking for and we will email you as soon as a matching car is listed."
      image={scenes.pajeroWhite}
      imageAlt="Mitsubishi Outlander from the Maridady Motors Importers Club"
      crumb="Car alerts"
      heading="Which car are you looking for?"
      points={["Matching cars already in stock are emailed straight away", "New matches are emailed as soon as they are listed", "Add your phone if you would also like a call or text from the team", "Every email has a one-click link to stop the alert"]}
      whatsapp={"Hello Maridady Motors, please let me know when you get a "}
    >
      <EnquiryForm kind="alert" tone="light" subject="Car Alerts" fields={alertFields} submitLabel="Set my alert" />
    </RequestLayout>
  );
}
