import Image from "next/image";

/** The Maridady Motors logo from the existing website. */
export function Logo({ className }: { className?: string; compact?: boolean }) {
  return <Image src="/images/brand/logo.png" alt="Maridady Motors" width={320} height={101} priority className={`h-9 w-auto ${className ?? ""}`} />;
}
