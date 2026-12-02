import type { Metadata } from "next";
import { scenes } from "@/data/vehicles";
import { RequestLayout } from "@/components/forms/RequestLayout";
import { Suspense } from "react";
import { FormSkeleton, OfferForm } from "@/components/forms/LinkedForms";

export const metadata: Metadata = {
  title: "Make an Offer",
  description: "Send Maridady Motors a cash offer on a vehicle in stock.",
};

export default function Page({ searchParams }: PageProps<"/make-an-offer">) {
  return (
    <RequestLayout
      eyebrow="Make an offer"
      title={<>Make an <em className="text-silver">offer</em></>}
      intro="Prices on Maridady stock are negotiable. Tell us what you would like to pay and how, and the sales team will come back to you."
      image={scenes.wheel}
      imageAlt="A Maridady Motors handover at the showroom"
      crumb="Make an offer"
      heading="Your offer"
      points={["Every offer is reviewed by the sales team", "Pay cash, through bank finance, a trade-in or the SACCO", "No obligation until you agree the final price"]}
      whatsapp={"Hello Maridady Motors, I'd like to make an offer on a car."}
    >
      <Suspense fallback={<FormSkeleton light rows={6} />}>
        <OfferForm searchParams={searchParams} />
      </Suspense>
    </RequestLayout>
  );
}
