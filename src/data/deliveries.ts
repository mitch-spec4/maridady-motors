/**
 * Client deliveries from the "Reviews" carousel on maridadymotors.com (captured 2 December 2026), with the matching
 * #NewestOwners photographs. The wording is Maridady's own, lightly tidied for typos.
 */
export type Delivery = { title: string; date: string; text: string; image: string };

export const deliveries: Delivery[] = [
  {
    title: "A beautiful Honda Vezel release",
    date: "2026-03-27",
    text: "A special moment, a happy client, and a beautiful Honda Vezel.",
    image: "/images/site/owners-3.jpg",
  },
  {
    title: "An import special",
    date: "2026-03-27",
    text: "Every car we deliver carries a story, and this one is special. From sourcing to arrival, every step was handled with care, and today this CX-5 finally meets its new owner.",
    image: "/images/site/owners-2.jpg",
  },
  {
    title: "Forester release",
    date: "2026-03-04",
    text: "This Subaru Forester is officially released to its new owner. Congratulations and enjoy the drive.",
    image: "/images/site/owners-6.jpg",
  },
  {
    title: "Nissan Note release",
    date: "2026-03-04",
    text: "Another happy milestone as this Nissan officially finds its new home. Congratulations to our client on a successful release.",
    image: "/images/site/owners-4.jpg",
  },
  {
    title: "Toyota Vitz release",
    date: "2026-03-04",
    text: "Trusted the process. Stayed consistent. Today, the keys changed hands. Congratulations on your release.",
    image: "/images/site/owners-5.jpg",
  },
  {
    title: "Electric bike release",
    date: "2026-09-03",
    text: "A new electric bike, a new journey, and another happy client. Here's to cleaner rides, lower running costs and many amazing miles ahead.",
    image: "/images/site/owners-1.jpg",
  },
];
