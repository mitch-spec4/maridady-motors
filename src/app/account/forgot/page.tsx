import type { Metadata } from "next";
import { ForgotForm } from "../reset/ResetForms";

export const metadata: Metadata = { title: "Forgotten password", robots: { index: false, follow: false } };

export default function ForgotPage() {
  return (
    <section className="container-luxe pb-24 pt-36 sm:pt-44">
      <div className="mx-auto max-w-md">
        <h1 className="font-display text-5xl">Forgotten password</h1>
        <p className="mb-8 mt-4 text-silver">Enter your account email and we will send a link to choose a new password.</p>
        <ForgotForm />
      </div>
    </section>
  );
}
