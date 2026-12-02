const kes = new Intl.NumberFormat("en-KE", { maximumFractionDigits: 0 });

export function formatKES(value: number) {
  return `KES ${kes.format(Math.round(value))}`;
}

export function formatNumber(value: number) {
  return kes.format(value);
}

export function formatKm(value: number) {
  return `${kes.format(value)} km`;
}

export function formatDate(iso: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(iso));
}

export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}
