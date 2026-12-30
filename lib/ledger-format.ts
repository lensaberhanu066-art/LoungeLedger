export type LedgerTransaction = {
  id: string;
  studentId: string;
  type: "debt" | "payment";
  amountCents: number;
  note: string;
  date: string;
  createdBy: string;
  createdByEmail: string | null;
  voided: boolean;
  createdAt: string;
};

const birrFormatter = new Intl.NumberFormat("en-ET", {
  style: "currency",
  currency: "ETB",
});

const addisDateFormatter = new Intl.DateTimeFormat("en-ET", {
  timeZone: "Africa/Addis_Ababa",
  year: "numeric",
  month: "short",
  day: "numeric",
});

export function formatBirrCents(amountCents: number): string {
  return birrFormatter.format(amountCents / 100);
}

export function getAddisToday(): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Africa/Addis_Ababa",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const part = (type: string) => parts.find((value) => value.type === type)?.value;

  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function formatAddisDate(date: string): string {
  return addisDateFormatter.format(new Date(`${date}T00:00:00Z`));
}
