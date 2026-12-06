"use client";

import { createContext, useContext } from "react";
import { defaultSettings, type Contact } from "@/lib/contact";

const ContactContext = createContext<Contact>(defaultSettings.contact);

/** Gives browser components the phone numbers, WhatsApp number and email saved in Admin → Site content. */
export function ContactProvider({ contact, children }: { contact: Contact; children: React.ReactNode }) {
  return <ContactContext.Provider value={contact}>{children}</ContactContext.Provider>;
}

export const useContact = () => useContext(ContactContext);
