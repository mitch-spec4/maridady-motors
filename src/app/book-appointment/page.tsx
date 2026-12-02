import type { Metadata } from "next";
import { scenes } from "@/data/vehicles";
import { RequestLayout } from "@/components/forms/RequestLayout";
import { Suspense } from "react";
import { FormSkeleton, AppointmentForm } from "@/components/forms/LinkedForms";

export const metadata: Metadata = {
  title: "Book an Appointment",
  description: "Book a visit to Maridady Motors on Kiambu Road, ask for a representative to come to you, or meet the team online.",
};

export default function Page({ searchParams }: PageProps<"/book-appointment">) {
  return (
    <RequestLayout
      eyebrow="Appointments"
      title={<>Book an <em className="text-silver">appointment</em></>}
      intro="Visit our head office on Kiambu Road, Ridgeways, ask for a representative to come to you, or meet the team online."
      image={scenes.hero}
      imageAlt="Maridady Motors clients at the showroom"
      crumb="Book an appointment"
      heading="When suits you?"
      points={["Office visits, home or office visits by a representative, or an online meeting", "View a car, take a test drive, or talk through finance, imports or investment", "The team confirms your slot by phone or WhatsApp"]}
      whatsapp={"Hello Maridady Motors, I'd like to book an appointment."}
    >
      <Suspense fallback={<FormSkeleton light rows={10} />}>
        <AppointmentForm searchParams={searchParams} />
      </Suspense>
    </RequestLayout>
  );
}
