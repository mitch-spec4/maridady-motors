import type { FieldConfig, FormKind } from "./types";
import { allMakes } from "@/data/makes";
import { opportunities, opportunityName } from "@/data/investments";
import { locationOptions } from "@/lib/stock/types";

/** The original site's lists of source countries. */
export const countries = ["Kenya", "Japan", "UK", "South Africa", "Thailand", "Dubai", "Australia", "Singapore", "Other"];
export const dealerKinds = ["Private dealer", "Importer", "Exporter"];
const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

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
    options: ["Vehicle enquiry", "Import on behalf", "Sale on behalf", "Trade-in", "Bank asset finance", "Dealer partnership", "Comment or complaint", "Privacy / data request", "Other"],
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
  { name: "mileage", label: "Maximum mileage (km)", type: "number", half: true, min: 0, max: 1000000 },
  { name: "colour", label: "Colour", half: true, placeholder: "e.g. Pearl white" },
  { name: "interior", label: "Interior", type: "select", options: ["Cloth", "Leather", "No preference"], half: true },
  { name: "interiorColour", label: "Interior colour", half: true, placeholder: "e.g. Black" },
  { name: "urgency", label: "How soon you need it", type: "select", options: ["As soon as possible", "Within a month", "Within three months", "Just researching"], half: true },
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
  { name: "month", label: "Month of manufacture", type: "select", options: months, half: true },
  { name: "origin", label: "Country of origin", type: "select", options: countries, half: true },
  { name: "transmission", label: "Transmission", type: "select", options: ["Automatic", "Manual"], half: true },
  { name: "fuel", label: "Fuel type", type: "select", options: ["Petrol", "Diesel", "Hybrid", "Diesel-hybrid", "Electric", "Other"], half: true },
  { name: "drive", label: "Drive type", type: "select", options: ["2WD", "4WD", "AWD", "FWD", "RWD"], half: true },
  { name: "interior", label: "Interior", type: "select", options: ["Cloth", "Leather", "Other"], half: true },
  { name: "colour", label: "Colour", half: true },
  { name: "duty", label: "Duty", type: "select", options: ["Duty paid", "Duty not paid", "Duty exempted", "Not specified"], half: true },
  { name: "currency", label: "Price in", type: "select", options: ["KES", "USD"], half: true, defaultValue: "KES" },
  {
    name: "price",
    label: "Asking price",
    type: "number",
    half: true,
    min: 500,
    hint: "Leave blank if you would like guidance on pricing.",
  },
  { name: "priceType", label: "Price is", type: "select", options: ["Negotiable", "Fixed", "Price on enquiry"], half: true },
  { name: "landed", label: "Landed price", type: "number", half: true, min: 500, hint: "Cars on ship or to import: the price once cleared in Kenya." },
  { name: "stock", label: "Where the car is", type: "select", options: ["In Kenya", "On ship", "To import", "Brand new"], half: true, defaultValue: "In Kenya" },
  { name: "location", label: "Vehicle location (town)", half: true, placeholder: "e.g. Westlands, Nairobi" },
  { name: "viewing", label: "Viewing", type: "select", options: ["At a showroom", "By appointment"], half: true },
  { name: "viewingDays", label: "Viewing days", half: true, placeholder: "e.g. Monday to Saturday" },
  { name: "ship", label: "Ship name", half: true, hint: "Cars on ship only." },
  { name: "eta", label: "Departure (ETD) and arrival (ETA)", half: true, placeholder: "e.g. ETD 2 Jan, ETA 28 Jan" },
  { name: "registration", label: "Registration or chassis number", half: true, autoComplete: "off", hint: "Kept private: only used to verify the car." },
  { name: "video", label: "Video link", half: true, placeholder: "YouTube or Google Drive link" },
  { name: "features", label: "Extra features", type: "textarea", placeholder: "e.g. bull bar, thumb-start ignition, spoilers, side steps, roof rack, fog lamps, spotlights, winch, bulletproofing…" },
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
      options: ["Bank asset finance", "SACCO purchase", "Hire purchase (50% deposit)", "Flexi-Pay (tailor-made plan)", "Not sure, advise me"],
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
    options: ["As soon as possible", "Morning (7am–12pm)", "Afternoon (12pm–5pm)", "Evening (5pm–7pm)"],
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
  { ...email, hint: "Not shown. Only used if we need to check your review." },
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
    hint: "Only your first name and last initial are shown, after your review is approved.",
  },
];


// ---------------------------------------------------------------------------------------------------------------
// Forms carried over from the original maridadymotors.com (appointments, offers, reservations, alerts, investment,
// SACCO, driving academy, referrals, car carrier and car reviews).
// ---------------------------------------------------------------------------------------------------------------

export const appointmentTopics = [
  "Viewing or test drive",
  "Bank finance",
  "Import on behalf",
  "Trade-in",
  "Selling my car",
  "Importers Club",
  "Smart Cab / Import to Lease",
  "SACCO",
  "Driving Academy",
  "Car Carrier",
  "Something else",
];

/** Booking times: 30-minute slots within opening hours, 7:00 am to 7:00 pm. */
export const timeSlots = Array.from({ length: 25 }, (_, i) => {
  const m = 420 + i * 30;
  const h = Math.floor(m / 60);
  return `${((h + 11) % 12) + 1}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
});

export function appointmentFields(topic = ""): FieldConfig[] {
  return [
    name,
    phone,
    { ...email, half: false },
    {
      name: "type",
      label: "Type of appointment",
      type: "select",
      required: true,
      half: true,
      options: ["Visit the Maridady office", "Send me a representative", "Online meeting"],
      defaultValue: "Visit the Maridady office",
    },
    { name: "topic", label: "It's about", type: "select", required: true, half: true, options: appointmentTopics, defaultValue: topic || undefined },
    { name: "date", label: "Preferred date", type: "date", required: true, half: true },
    { name: "time", label: "Preferred time", type: "select", options: timeSlots, required: true, half: true, hint: "Within opening hours, 7:00 am to 7:00 pm." },
    {
      name: "platform",
      label: "Online meeting app",
      type: "select",
      half: true,
      options: ["Zoom", "Google Meet", "WhatsApp video", "Skype", "Viber", "Phone call"],
      hint: "Only for online meetings.",
    },
    { name: "address", label: "Where should we meet you?", half: true, placeholder: "e.g. Westlands, Nairobi", hint: "Only if we send a representative." },
    { name: "notes", label: "Anything we should prepare", type: "textarea", placeholder: "The car, documents or questions you have in mind…" },
  ];
}

export function offerFields(vehicle = ""): FieldConfig[] {
  return [
    name,
    phone,
    { ...email, half: false },
    { name: "amount", label: "Your offer (KES)", type: "number", required: true, half: true, min: 50000, max: 100000000 },
    {
      name: "payment",
      label: "How you would pay",
      type: "select",
      required: true,
      half: true,
      options: ["Cash", "Bank finance", "Trade-in plus balance", "SACCO", "Other"],
    },
    {
      name: "message",
      label: "Message",
      type: "textarea",
      defaultValue: vehicle ? `My offer for the ${vehicle}.` : undefined,
      placeholder: "Anything that helps us consider your offer…",
    },
  ];
}

export const reservationFields: FieldConfig[] = [
  name,
  phone,
  { ...email, half: false },
  {
    name: "payDate",
    label: "When you can pay the reservation deposit",
    type: "date",
    required: true,
    half: true,
    hint: "The car is held once the team confirms your deposit.",
  },
  {
    name: "plan",
    label: "How you will pay the balance",
    type: "select",
    required: true,
    half: true,
    options: ["Cash", "Bank finance", "Trade-in plus balance", "SACCO"],
  },
  { name: "message", label: "Message", type: "textarea", placeholder: "Questions about the car or the reservation…" },
];

export const alertFields: FieldConfig[] = [
  { ...name, half: false },
  { ...email, hint: "Matching cars are emailed to this address." },
  { ...phone, required: false, hint: "Needed for SMS alerts." },
  { name: "channel", label: "Alert me by", type: "select", half: true, options: ["Email", "Email and SMS"], defaultValue: "Email" },
  { name: "location", label: "Area", type: "select", half: true, options: ["Any location", ...locationOptions], defaultValue: "Any location" },
  { name: "make", label: "Make", type: "select", half: true, options: ["Any make", ...allMakes], defaultValue: "Any make" },
  { name: "model", label: "Model", half: true, placeholder: "Any model" },
  {
    name: "body",
    label: "Body style",
    type: "select",
    half: true,
    options: ["Any body style", "SUV", "Saloon", "Hatchback", "Wagon", "Van", "Pickup"],
    defaultValue: "Any body style",
  },
  { name: "minPrice", label: "Minimum price (KES)", type: "number", half: true, min: 100000, max: 100000000 },
  { name: "maxPrice", label: "Maximum price (KES)", type: "number", half: true, min: 100000, max: 100000000 },
  { name: "minYear", label: "Year from", type: "year", half: true, min: 1995, max: 2027 },
  {
    name: "fuel",
    label: "Fuel",
    type: "select",
    half: true,
    options: ["Any fuel", "Petrol", "Diesel", "Hybrid", "Electric"],
    defaultValue: "Any fuel",
  },
];

export function investmentFields(programme = "", vehicle = ""): FieldConfig[] {
  const importToSell = programme.startsWith("Importers");
  return [
    name,
    phone,
    { ...email, half: false },
    {
      name: "programme",
      label: "Programme",
      type: "select",
      required: true,
      half: true,
      options: ["Importers Club (import to sell)", "Smart Cab (import to lease)", "Not sure yet"],
      defaultValue: programme || undefined,
    },
    ...(importToSell
      ? [{ name: "vehicle", label: "Vehicle", type: "select", half: true, options: [...opportunities.map(opportunityName), "Advise me"], defaultValue: vehicle || undefined } as FieldConfig]
      : []),
    { name: "amount", label: "Amount to invest (KES)", type: "number", required: true, half: true, min: 50000, max: 100000000 },
    ...(importToSell
      ? ([
          { name: "tat", label: "Preferred turnaround time", type: "select", half: true, options: ["60 days", "90 days", "120 days", "150 days", "180 days"] },
          {
            name: "payout",
            label: "How you want your profit",
            type: "select",
            half: true,
            options: ["Full profit when the car is sold", "Pro-rated every month", "Pro-rated every two months", "Pro-rated every three months", "Pro-rated every four months"],
          },
          { name: "payVia", label: "Pay my profit via", type: "select", half: true, options: ["M-Pesa", "Bank", "Cheque collection"] },
          { name: "slots", label: "Vehicle slots", type: "select", half: true, options: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"], defaultValue: "1" },
        ] as FieldConfig[])
      : []),
    {
      name: "period",
      label: "Investment period",
      type: "select",
      half: true,
      options: ["3 months", "6 months", "12 months", "24 months", "36 months", "48 months", "Keep importing until I give notice", "Not sure yet"],
    },
    { name: "residence", label: "Country you live in", type: "select", required: true, half: true, options: countries, defaultValue: "Kenya" },
    { name: "kinName", label: "Next of kin: name", half: true },
    { name: "kinPhone", label: "Next of kin: phone", type: "tel", half: true },
    { name: "kinRelation", label: "Next of kin: relationship", type: "select", half: true, options: ["Spouse", "Brother", "Sister", "Mother", "Father", "Child", "Other"] },
    { name: "before", label: "Have you invested with us before?", type: "select", half: true, options: ["No", "Yes"] },
    {
      name: "message",
      label: "Questions or notes",
      type: "textarea",
      placeholder: "Your questions about returns, the cars, payment cycles…",
      hint: "Please do not type bank details here. Attach your ID and passport photo below: only the investment team can open them.",
    },
  ];
}

export const saccoFields: FieldConfig[] = [
  name,
  phone,
  { ...email, half: false },
  { name: "idNumber", label: "ID or passport number", required: true, half: true, autoComplete: "off" },
  { name: "residence", label: "Country of residence", required: true, half: true, defaultValue: "Kenya" },
  { name: "account", label: "Account", type: "select", required: true, half: true, options: ["Personal", "Joint", "Group / chama", "Company"] },
  {
    name: "frequency",
    label: "How you will save",
    type: "select",
    required: true,
    half: true,
    options: ["Daily", "Weekly", "Biweekly", "Monthly", "Quarterly", "Sporadic"],
  },
  { name: "amount", label: "Amount each time (KES)", type: "number", required: true, half: true, min: 100, max: 10000000 },
  { name: "via", label: "Save via", type: "select", required: true, half: true, options: ["M-Pesa", "Bank transfer", "Card"] },
  { name: "kinName", label: "Next of kin: name", required: true, half: true },
  { name: "kinPhone", label: "Next of kin: phone", type: "tel", required: true, half: true },
  { name: "kinRelationship", label: "Next of kin: relationship", half: true },
  { name: "goal", label: "The car you are saving for", half: true, placeholder: "e.g. Toyota Fielder" },
];

export const drivingClasses = [
  "FG (Boda Boda operators)",
  "FG (Beginners / learners)",
  "E (Saloon, manual or automatic)",
  "E (PLW / professional)",
  "BCE (Trucks / buses)",
  "PSV",
  "Special class (PWD)",
];

export const trainingFields: FieldConfig[] = [
  name,
  phone,
  { ...email, half: false },
  { name: "course", label: "Class", type: "select", required: true, half: true, options: drivingClasses },
  {
    name: "package",
    label: "Package",
    type: "select",
    half: true,
    options: ["Bronze", "Silver", "Gold", "Not sure, advise me"],
    defaultValue: "Not sure, advise me",
  },
  { name: "start", label: "Preferred start date", type: "date", required: true, half: true },
  {
    name: "schedule",
    label: "Preferred lesson time",
    type: "select",
    half: true,
    options: ["Morning", "Afternoon", "Evening", "Weekends"],
  },
  { name: "location", label: "Where you are based", half: true, placeholder: "e.g. Ruaka" },
  { name: "message", label: "Questions", type: "textarea" },
];

export const referralFields: FieldConfig[] = [
  { ...name, label: "Your name" },
  { ...phone, label: "Your phone number" },
  { name: "referralName", label: "Their name", required: true, half: true },
  { name: "referralPhone", label: "Their phone number", type: "tel", required: true, half: true },
  {
    name: "product",
    label: "What they want",
    type: "select",
    required: true,
    half: true,
    options: ["Buy a car", "Import a car", "Sell a car", "Invest: Smart Cab", "Invest: Importers Club", "Maridady Auto Bazaar exhibitor"],
  },
  {
    name: "gift",
    label: "Your gift if they buy",
    type: "select",
    required: true,
    half: true,
    options: ["A fuel card", "A kitchen appliance", "An electronic"],
  },
  { name: "notes", label: "Anything we should know", type: "textarea", hint: "Please make sure they are happy to be contacted." },
];

export const carrierFields: FieldConfig[] = [
  name,
  phone,
  { ...email, half: false },
  { name: "client", label: "I am", type: "select", half: true, options: ["The vehicle owner", "An agent or clearing agent"], defaultValue: "The vehicle owner" },
  { name: "receiveFrom", label: "Receive the vehicle from", half: true, placeholder: "Name and phone of the person releasing it" },
  { name: "from", label: "Pick up from", required: true, half: true, placeholder: "e.g. Mombasa port, or an address" },
  { name: "to", label: "Deliver to", required: true, half: true, placeholder: "e.g. Ridgeways, Nairobi" },
  { name: "agent", label: "Agent or contact at pick-up", half: true, placeholder: "Name and phone, if any" },
  {
    name: "handover",
    label: "Hand over the vehicle to",
    type: "select",
    required: true,
    half: true,
    options: ["Me", "Someone else (named below)"],
    defaultValue: "Me",
  },
  { name: "recipient", label: "Recipient", half: true, placeholder: "Name and phone, if not you" },
  { name: "make", label: "Vehicle make", type: "select", required: true, half: true, options: [...allMakes, "Other"] },
  { name: "model", label: "Vehicle model", required: true, half: true },
  { name: "value", label: "Vehicle value (KES)", type: "number", half: true, min: 0, max: 100000000, hint: "For insurance in transit." },
  { name: "date", label: "Pick-up date", type: "date", required: true, half: true },
  { name: "time", label: "Pick-up time", type: "select", options: timeSlots, half: true },
  { name: "stops", label: "Other pick-up or drop-off stops", type: "textarea", placeholder: "One per line: place, date and time" },
  { name: "notes", label: "Notes", type: "textarea", placeholder: "Access, keys, documents…" },
];

export const carReviewFields: FieldConfig[] = [
  name,
  { ...email, hint: "Not shown. Only used if we need to check your review." },
  { name: "make", label: "Make", type: "select", required: true, half: true, options: [...allMakes, "Other"] },
  { name: "model", label: "Model", required: true, half: true },
  {
    name: "bought",
    label: "What you bought",
    type: "select",
    required: true,
    half: true,
    options: ["A car from Maridady stock", "An imported car", "A car through Importers Club", "A shop product", "Something else"],
  },
  {
    name: "rating",
    label: "Your rating",
    type: "select",
    required: true,
    half: true,
    options: ["5 – Excellent", "4 – Good", "3 – Average", "2 – Poor", "1 – Very poor"],
  },
  { name: "message", label: "Your review of the car", type: "textarea", required: true, placeholder: "How does it drive? Fuel economy, comfort, reliability…" },
  {
    name: "consent",
    label: "Publishing",
    type: "select",
    required: true,
    options: ["You may publish my first name and review"],
    hint: "Only your first name and last initial are shown, after your review is approved.",
  },
];

export const shopOrderFields: FieldConfig[] = [
  name,
  phone,
  { ...email, half: false },
  { name: "item", label: "Product(s) you would like", type: "textarea", required: true, placeholder: "e.g. Rubber floor mats for a Toyota Fielder" },
  { name: "quantity", label: "Quantity", type: "number", required: true, half: true, min: 1, max: 100, defaultValue: "1" },
  { name: "delivery", label: "Collection or delivery", type: "select", required: true, half: true, options: ["Collect at our Kiambu Road office", "Deliver within Nairobi", "Courier outside Nairobi"] },
  { name: "vehicle", label: "Your car (make, model, year)", half: true, hint: "So we confirm the part fits." },
  { name: "location", label: "Delivery location", half: true, placeholder: "Town or estate" },
  { name: "message", label: "Anything else", type: "textarea" },
];

/** Private documents each form accepts (see DocumentField). Only staff can open them. */
export const documentSlots: Partial<Record<FormKind, { name: string; label: string }[]>> = {
  investment: [
    { name: "passport", label: "Passport photo" },
    { name: "idFront", label: "ID: front" },
    { name: "idBack", label: "ID: back" },
  ],
  sale: [
    { name: "logbook", label: "Logbook copy" },
    { name: "lading", label: "Bill of lading (cars on ship)" },
  ],
};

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
  appointment: { label: "Appointment booking", fields: appointmentFields() },
  offer: { label: "Offer on a vehicle", fields: offerFields() },
  reservation: { label: "Reservation request", fields: reservationFields },
  alert: { label: "Car alert", fields: alertFields },
  // The Importers Club version has every field; Smart Cab leaves the import-to-sell ones out.
  investment: { label: "Investment registration", fields: investmentFields("Importers Club (import to sell)") },
  sacco: { label: "SACCO account opening", fields: saccoFields },
  training: { label: "Driving Academy booking", fields: trainingFields },
  referral: { label: "Referral", fields: referralFields },
  carrier: { label: "Car Carrier booking", fields: carrierFields },
  carreview: { label: "Car review", fields: carReviewFields },
  shop: { label: "Shop order", fields: shopOrderFields },
};
