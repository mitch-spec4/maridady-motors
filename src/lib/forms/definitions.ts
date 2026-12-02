import type { FieldConfig, FormKind } from "./types";
import { allMakes } from "@/data/makes";

const name: FieldConfig = { name: "name", label: "Full name", required: true, half: true, autoComplete: "name" };
const phone: FieldConfig = {
  name: "phone",
  label: "Phone number",
  type: "tel",
  required: true,
  half: true,
  autoComplete: "tel",
  placeholder: "07XX XXX XXX",
};
const email: FieldConfig = {
  name: "email",
  label: "Email address",
  type: "email",
  required: true,
  half: true,
  autoComplete: "email",
};

export const contactFields: FieldConfig[] = [
  name,
  email,
  { ...phone, required: false },
  {
    name: "subject",
    label: "Subject",
    type: "select",
    half: true,
    options: ["Vehicle enquiry", "Import on behalf", "Sale on behalf", "Trade-in", "Bank asset finance", "Dealer partnership", "Privacy / data request", "Other"],
  },
  { name: "message", label: "Message", type: "textarea", required: true },
];

export function vehicleEnquiryFields(vehicleLabel: string): FieldConfig[] {
  return [
    name,
    phone,
    { ...email, half: false },
    {
      name: "request",
      label: "I would like to",
      type: "select",
      required: true,
      options: ["Request more information", "Schedule a test drive", "Make an offer", "Request a call back"],
      defaultValue: "Request more information",
    },
    {
      name: "message",
      label: "Message",
      type: "textarea",
      required: true,
      defaultValue: vehicleLabel ? `I'm interested in the ${vehicleLabel}. Please share more details.` : undefined,
    },
  ];
}

export const importFields: FieldConfig[] = [
  name,
  phone,
  { ...email, half: false },
  { name: "make", label: "Preferred make", type: "select", options: [...allMakes, "Other"], required: true, half: true },
  { name: "model", label: "Model", required: true, half: true, placeholder: "e.g. Land Cruiser Prado" },
  { name: "yearFrom", label: "Year of manufacture (from)", type: "year", half: true, min: 2000, max: 2027 },
  {
    name: "budget",
    label: "Budget (KES)",
    type: "number",
    half: true,
    min: 100000,
    placeholder: "e.g. 4500000",
    hint: "Approximate total budget delivered to Nairobi.",
  },
  {
    name: "source",
    label: "Preferred source market",
    type: "select",
    options: ["Japan", "No preference"],
    half: true,
  },
  { name: "fuel", label: "Fuel type", type: "select", options: ["Petrol", "Diesel", "Hybrid", "Electric", "No preference"], half: true },
  {
    name: "notes",
    label: "Specification and notes",
    type: "textarea",
    placeholder: "Colour, trim level, mileage limit, must-have features…",
  },
];

export const saleFields: FieldConfig[] = [
  name,
  phone,
  { ...email, half: false },
  { name: "make", label: "Make", type: "select", options: [...allMakes, "Other"], required: true, half: true },
  { name: "model", label: "Model", required: true, half: true },
  { name: "year", label: "Year of manufacture", type: "year", required: true, half: true, min: 1990, max: 2027 },
  { name: "mileage", label: "Mileage (km)", type: "number", required: true, half: true, min: 0, max: 1000000 },
  { name: "transmission", label: "Transmission", type: "select", options: ["Automatic", "Manual"], half: true },
  { name: "fuel", label: "Fuel type", type: "select", options: ["Petrol", "Diesel", "Hybrid", "Electric"], half: true },
  {
    name: "price",
    label: "Asking price (KES)",
    type: "number",
    half: true,
    min: 50000,
    hint: "Leave blank if you would like guidance on pricing.",
  },
  { name: "location", label: "Vehicle location", half: true, placeholder: "e.g. Westlands, Nairobi" },
  {
    name: "condition",
    label: "Condition and history",
    type: "textarea",
    required: true,
    placeholder: "Service history, ownership, any known issues…",
  },
];

export const dealerFields: FieldConfig[] = [
  { ...name, label: "Full name" },
  { ...email, half: true },
  phone,
  { name: "dealer", label: "Dealer name", required: true, half: true },
  {
    name: "dealerType",
    label: "Dealer type",
    type: "select",
    required: true,
    options: ["Premium dealer (partner)", "Kenyan dealer", "Overseas dealer", "Importer on behalf"],
  },
  { name: "comments", label: "Comments", type: "textarea", required: true },
];

export const careersFields: FieldConfig[] = [
  name,
  email,
  { ...phone, required: false },
  { name: "role", label: "Role or area of interest", required: true, half: true, placeholder: "e.g. Sales executive" },
  {
    name: "message",
    label: "About you",
    type: "textarea",
    required: true,
    placeholder: "A short introduction, your experience and when you could start. You can email your CV separately.",
  },
];

/** Trade in a current car against one from the dealership's stock (or one to import). */
export function tradeInFields(wanted = ""): FieldConfig[] {
  return [
    name,
    phone,
    { ...email, half: false },
    { name: "make", label: "Your car: make", type: "select", options: [...allMakes, "Other"], required: true, half: true },
    { name: "model", label: "Your car: model", required: true, half: true, placeholder: "e.g. Honda Fit" },
    { name: "year", label: "Year of manufacture", type: "year", required: true, half: true, min: 1990, max: 2027 },
    { name: "mileage", label: "Mileage (km)", type: "number", required: true, half: true, min: 0, max: 1000000 },
    { name: "transmission", label: "Transmission", type: "select", options: ["Automatic", "Manual"], half: true },
    { name: "logbook", label: "Logbook", type: "select", required: true, half: true, options: ["In my name, no loan", "Car still on a loan", "Not in my name"] },
    {
      name: "wanted",
      label: "The car you want",
      required: true,
      placeholder: "A car from our stock, or the make, model and budget you have in mind",
      defaultValue: wanted || undefined,
    },
    {
      name: "condition",
      label: "Condition and history",
      type: "textarea",
      required: true,
      placeholder: "Service history, accidents, anything that needs attention…",
    },
  ];
}

/** Finance quote request, optionally for a specific vehicle (its name and price are filled in). */
export function financeFields(vehicle = "", price = ""): FieldConfig[] {
  return [
    name,
    phone,
    { ...email, half: false },
    {
      name: "applicant",
      label: "I am",
      type: "select",
      required: true,
      half: true,
      options: ["Employed (salaried)", "Self-employed / business owner", "Applying as a limited company"],
    },
    {
      name: "plan",
      label: "Preferred plan",
      type: "select",
      required: true,
      half: true,
      options: ["Bank asset finance", "Flexi-Pay (tailor-made plan)", "Not sure, advise me"],
      defaultValue: "Bank asset finance",
    },
    { name: "vehicle", label: "Vehicle", required: true, placeholder: "A car from our stock, or the car you want", defaultValue: vehicle || undefined },
    {
      name: "price",
      label: "Vehicle price (KES)",
      type: "number",
      half: true,
      min: 100000,
      max: 100000000,
      defaultValue: price || undefined,
    },
    {
      name: "deposit",
      label: "Deposit I can pay (KES)",
      type: "number",
      half: true,
      min: 0,
      max: 100000000,
      hint: "Typically 10–30% of the vehicle price.",
    },
    {
      name: "months",
      label: "Repayment period",
      type: "select",
      half: true,
      options: ["12 months", "24 months", "36 months", "48 months", "60 months"],
      defaultValue: "48 months",
    },
    {
      name: "income",
      label: "Net monthly income (KES)",
      type: "number",
      half: true,
      min: 0,
      max: 100000000,
      hint: "Optional. Helps us suggest a realistic plan.",
    },
    { name: "message", label: "Anything else", type: "textarea", placeholder: "Timing, a lump sum you expect, questions…" },
  ];
}

/** Short enquiry used by the site-wide "Enquire" panel. */
export function quickEnquiryFields(message = ""): FieldConfig[] {
  return [
    name,
    phone,
    { ...email, required: false, half: false },
    {
      name: "message",
      label: "How can we help?",
      type: "textarea",
      required: true,
      placeholder: "The vehicle you want, your budget, or any question…",
      defaultValue: message || undefined,
    },
  ];
}

export const callbackFields: FieldConfig[] = [
  name,
  phone,
  {
    name: "time",
    label: "Best time to call",
    type: "select",
    half: true,
    options: ["As soon as possible", "Morning (8am–12pm)", "Afternoon (12pm–5pm)", "Evening (5pm–8pm)"],
    defaultValue: "As soon as possible",
  },
  {
    name: "topic",
    label: "It's about",
    type: "select",
    half: true,
    options: ["Buying a vehicle", "Importing a vehicle", "Selling my car", "Trading in my car", "Bank finance", "Something else"],
  },
];

export const reviewFields: FieldConfig[] = [
  name,
  { ...email, hint: "Not shown. Only used if the site owner needs to check your review." },
  {
    name: "rating",
    label: "Your rating",
    type: "select",
    required: true,
    half: true,
    options: ["5 – Excellent", "4 – Good", "3 – Average", "2 – Poor", "1 – Very poor"],
  },
  {
    name: "about",
    label: "Your review is about",
    type: "select",
    required: true,
    half: true,
    options: ["Buying a vehicle", "Importing a vehicle", "Selling through Maridady Motors", "Bank finance", "Customer service"],
  },
  { name: "message", label: "Your review", type: "textarea", required: true, placeholder: "What was your experience like?" },
  {
    name: "consent",
    label: "Publishing",
    type: "select",
    required: true,
    options: ["You may publish my first name and review"],
    hint: "Only your first name and last initial are shown, after the site owner approves your review.",
  },
];

export const formDefinitions: Record<FormKind, { label: string; fields: FieldConfig[] }> = {
  contact: { label: "Contact message", fields: contactFields },
  vehicle: { label: "Vehicle enquiry", fields: vehicleEnquiryFields("") },
  import: { label: "Import on behalf enquiry", fields: importFields },
  sale: { label: "Sale on behalf submission", fields: saleFields },
  dealer: { label: "Dealer registration", fields: dealerFields },
  careers: { label: "Careers enquiry", fields: careersFields },
  quick: { label: "Quick enquiry", fields: quickEnquiryFields() },
  callback: { label: "Call-back request", fields: callbackFields },
  review: { label: "Customer review", fields: reviewFields },
  tradein: { label: "Trade-in request", fields: tradeInFields() },
  finance: { label: "Finance application", fields: financeFields() },
};
