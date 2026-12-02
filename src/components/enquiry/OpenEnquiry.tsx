"use client";

import { useEnquiry, type EnquiryOptions } from "./EnquiryProvider";

/** A button that opens the enquiry panel, for use inside server-rendered pages. */
export function OpenEnquiry({ options, className, children }: { options?: EnquiryOptions; className?: string; children: React.ReactNode }) {
  const { openEnquiry } = useEnquiry();
  return (
    <button type="button" onClick={() => openEnquiry(options)} className={className}>
      {children}
    </button>
  );
}
