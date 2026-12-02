"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";

// The panel (and its forms) are only downloaded the first time someone opens it.
const EnquiryDrawer = dynamic(() => import("./EnquiryDrawer").then((m) => m.EnquiryDrawer), { ssr: false });

export type EnquiryOptions = {
  tab?: "enquire" | "callback";
  /** Enquire about a specific vehicle. */
  vehicle?: { slug: string; title: string };
  /** Pre-filled message for a general enquiry. */
  message?: string;
  heading?: string;
};

const Ctx = createContext<{ openEnquiry: (o?: EnquiryOptions) => void }>({ openEnquiry: () => {} });
export const useEnquiry = () => useContext(Ctx);

/** Lets any button on the site open the enquiry panel, optionally about a particular vehicle. */
export function EnquiryProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<{ open: boolean; opts: EnquiryOptions; n: number }>({ open: false, opts: {}, n: 0 });
  const openEnquiry = useCallback((opts: EnquiryOptions = {}) => setState((s) => ({ open: true, opts, n: s.n + 1 })), []);
  const close = useCallback(() => setState((s) => ({ ...s, open: false })), []);
  const value = useMemo(() => ({ openEnquiry }), [openEnquiry]);
  // Fetch the panel's code shortly after the page settles, so the first open is instant.
  useEffect(() => {
    const t = window.setTimeout(() => void import("./EnquiryDrawer"), 3000);
    return () => window.clearTimeout(t);
  }, []);
  return (
    <Ctx.Provider value={value}>
      {children}
      {state.n > 0 && <EnquiryDrawer key={state.n} open={state.open} opts={state.opts} onClose={close} />}
    </Ctx.Provider>
  );
}
