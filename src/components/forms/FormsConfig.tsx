"use client";

import { createContext, useContext } from "react";
import type { DeliveryMode } from "@/lib/forms/types";

const FormsConfigContext = createContext<{ mode: DeliveryMode }>({ mode: "demo" });

/** Tells every form how submissions are handled so its wording is always truthful. */
export function FormsConfigProvider({ mode, children }: { mode: DeliveryMode; children: React.ReactNode }) {
  return <FormsConfigContext.Provider value={{ mode }}>{children}</FormsConfigContext.Provider>;
}

export const useFormsMode = () => useContext(FormsConfigContext).mode;
