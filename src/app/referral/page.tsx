import type { Metadata } from "next";
import { scenes } from "@/data/vehicles";
import { RequestLayout } from "@/components/forms/RequestLayout";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { referralFields } from "@/lib/forms/definitions";

export const metadata: Metadata = {
  title: "Give Us a Referral",
  description: "Refer a friend to Maridady Motors and choose a gift when they buy.",
};

export default function Page() {
  return (
    <RequestLayout
      eyebrow="Referrals"
      title={<>Give us a <em className="text-silver">referral</em></>}
      intro="Know someone who wants to buy, import or sell a car, or invest with Maridady? Refer them and choose your gift if they buy from us."
      image={scenes.tailLight}
      imageAlt="A Maridady Motors client receiving the keys to a new car"
      crumb="Referral"
      heading="Who are you referring?"
      points={["Choose a fuel card, a kitchen appliance or an electronic", "Your gift is confirmed when your referral completes a purchase", "Please let them know we will be in touch"]}
      whatsapp={"Hello Maridady Motors, I'd like to refer someone to you."}
    >
      <EnquiryForm kind="referral" tone="light" subject="Give Us a Referral" fields={referralFields} submitLabel="Send referral" />
    </RequestLayout>
  );
}
