import Image from "next/image";
import { scenes } from "@/data/vehicles";
import { ButtonLink } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <section className="relative isolate flex min-h-[80svh] items-center overflow-hidden">
      <Image src={scenes.cx5} alt="" fill sizes="100vw" className="-z-20 object-cover opacity-30" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/85 to-ink/40" />
      <div className="container-luxe pt-32">
        <p className="eyebrow text-mist">Error 404</p>
        <h1 className="mt-6 max-w-2xl font-display text-6xl leading-none sm:text-7xl">This road doesn&apos;t lead anywhere.</h1>
        <p className="mt-6 max-w-md text-silver">The page you were looking for has moved or no longer exists.</p>
        <div className="mt-10 flex flex-wrap gap-3">
          <ButtonLink href="/">Back to home</ButtonLink>
          <ButtonLink href="/vehicles" variant="outline">
            Browse vehicles
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
