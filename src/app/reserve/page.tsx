import type { Metadata } from "next";
import { scenes } from "@/data/vehicles";
import { RequestLayout } from "@/components/forms/RequestLayout";
import { Suspense } from "react";
import { FormSkeleton, ReservationForm } from "@/components/forms/LinkedForms";

export const metadata: Metadata = {
  title: "Reserve a Car",
  description: "Ask Maridady Motors to hold a vehicle for you while you arrange payment.",
};

export default function Page({ searchParams }: PageProps<"/reserve">) {
  return (
    <RequestLayout
      eyebrow="Reservations"
      title={<>Reserve <em className="text-silver">this car</em></>}
      intro="Ask us to hold a car while you arrange payment or finance. The team confirms the reservation deposit and how long the car is held."
      image={scenes.headlight}
      imageAlt="Maridady Motors clients collecting their newly delivered car"
      crumb="Reserve a car"
      heading="Hold the car for you"
      points={["The car is marked reserved once your deposit is confirmed", "Deposit and holding period are confirmed by the team before you pay", "Pay the balance in cash, through bank finance, a trade-in or the SACCO"]}
      whatsapp={"Hello Maridady Motors, I'd like to reserve a car."}
    >
      <Suspense fallback={<FormSkeleton light rows={6} />}>
        <ReservationForm searchParams={searchParams} />
      </Suspense>
    </RequestLayout>
  );
}
