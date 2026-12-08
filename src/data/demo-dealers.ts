/**
 * Demo dealers that own the demo inventory. Their ids are fixed so the built-in demo stock can point at them before
 * any account exists; Admin → Demo content creates matching sign-in accounts and removes them again.
 * Phone numbers are the Maridady sales line, so a test call never reaches a stranger; emails use the reserved
 * example.com domain and are never sent to.
 */
export type DemoDealer = { id: string; company: string; name: string; location: string; email: string; about: string };

export const DEMO_ID_PREFIX = "d3d0";

export const demoDealers: DemoDealer[] = [
  { id: "d3d0000000000001", company: "Ridgeways Prestige Autos", name: "Grace Wanjiru", location: "Ridgeways, Kiambu Road, Nairobi", email: "ridgeways-prestige@example.com", about: "Premium SUVs and executive saloons, each one inspected and serviced before handover." },
  { id: "d3d0000000000002", company: "Kiambu Road Motors", name: "Peter Kamau", location: "Kiambu Road, Nairobi", email: "kiambu-road-motors@example.com", about: "Affordable Japanese imports for families and first-time buyers, with flexible financing." },
  { id: "d3d0000000000003", company: "Mombasa Road Auto Hub", name: "Aisha Mohamed", location: "Mombasa Road, Nairobi", email: "mombasa-road-hub@example.com", about: "Pickups, 4x4s and commercial vehicles for business, farm and safari use." },
  { id: "d3d0000000000004", company: "Westlands Executive Cars", name: "David Otieno", location: "Westlands, Nairobi", email: "westlands-executive@example.com", about: "German and British luxury cars with full service histories." },
  { id: "d3d0000000000005", company: "Coastline Motors", name: "Fatma Hassan", location: "Nyali, Mombasa", email: "coastline-motors@example.com", about: "Direct imports cleared at Mombasa, sold at the coast or delivered upcountry." },
  { id: "d3d0000000000006", company: "Rift Valley Auto Traders", name: "Samuel Kiprono", location: "Nakuru", email: "rift-valley-auto@example.com", about: "Tough, economical vehicles for the Rift Valley and beyond, with trade-ins welcome." },
  { id: "d3d0000000000007", company: "Lakeside Car Yard", name: "Mercy Achieng", location: "Kisumu", email: "lakeside-car-yard@example.com", about: "Quality used cars for western Kenya, with after-sales service in Kisumu." },
];

/** Two more demo accounts that show the review flows: a private seller with listings awaiting approval, and a pending dealer application. */
export const demoSeller = { id: "d3d0000000000008", name: "James Mwangi", email: "demo-seller@example.com", location: "Thika" };
export const demoApplicant = { id: "d3d0000000000009", name: "Lucy Njeri", company: "Thika Road Car Centre", email: "thika-road-car-centre@example.com" };

export const isDemoId = (id: string | undefined) => Boolean(id?.startsWith(DEMO_ID_PREFIX));
