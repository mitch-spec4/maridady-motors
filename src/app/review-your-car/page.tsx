import type { Metadata } from "next";
import { scenes } from "@/data/vehicles";
import { RequestLayout } from "@/components/forms/RequestLayout";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { carReviewFields } from "@/lib/forms/definitions";

export const metadata: Metadata = {
  title: "Review Your Car",
  description: "Write a review of the car you bought through Maridady Motors.",
};

export default function Page() {
  return (
    <RequestLayout
      eyebrow="Make a review"
      title={<>Review <em className="text-silver">your car</em></>}
      intro="Tell other buyers how the car you bought through Maridady Motors drives, from fuel economy to comfort and reliability."
      image={scenes.heroAlt}
      imageAlt="A Maridady Motors client receiving the keys to an imported Honda"
      crumb="Review your car"
      heading="How is your car?"
      points={["Reviews are published only after they are approved", "Only your first name and last initial are shown", "Want to review our service instead? Use the reviews page"]}
      whatsapp={"Hello Maridady Motors, I'd like to share a review of my car."}
    >
      <EnquiryForm kind="carreview" tone="light" subject="Review Your Car" fields={carReviewFields} submitLabel="Submit review" photos />
    </RequestLayout>
  );
}
