import Link from "next/link";

/** The original site's "Top ten popular cars" tabs (Makes, Budget cars, 4WD & SUVs), shown as three lists. */
const groups: { title: string; items: [string, string][] }[] = [
  {
    title: "Makes",
    items: ["Toyota", "Mazda", "Honda", "Nissan", "Lexus", "Subaru", "Suzuki", "Mercedes-Benz", "Mitsubishi", "Peugeot"].map((m) => [m, `/vehicles?make=${encodeURIComponent(m)}`]),
  },
  {
    title: "Budget cars",
    items: ["Mazda Demio", "Toyota Passo", "Honda Fit", "Toyota Vitz", "Suzuki Swift", "Toyota Corolla Axio"].map((m) => [m, `/vehicles?q=${encodeURIComponent(m)}`]),
  },
  {
    title: "4WD & SUVs",
    items: ["Toyota Land Cruiser", "Toyota Land Cruiser Prado", "Toyota RAV4", "Toyota Harrier", "Subaru Forester", "Mitsubishi Outlander", "Volvo XC60"].map((m) => [m, `/vehicles?q=${encodeURIComponent(m)}`]),
  },
];

export function PopularCars() {
  return (
    <section aria-labelledby="popular-heading" className="py-20 sm:py-24">
      <div className="container-luxe">
        <h2 id="popular-heading" className="font-display text-4xl sm:text-5xl">Top ten popular cars</h2>
        <div className="mt-10 grid gap-10 sm:grid-cols-3">
          {groups.map((g) => (
            <div key={g.title}>
              <h3 className="eyebrow text-mist">{g.title}</h3>
              <ul className="mt-4 space-y-2">
                {g.items.map(([label, href]) => (
                  <li key={label}>
                    <Link href={href} className="text-sm font-semibold underline-offset-4 hover:underline">{label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
