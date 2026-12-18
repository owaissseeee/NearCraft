export const SERVICE_CATEGORIES = [
  "Music & Lessons",
  "Tutoring",
  "Home & Repair",
  "Creative & Design",
  "Tech & Side Projects",
  "Fitness & Wellness",
  "Handmade & Crafts",
  "Photography & Video",
  "Home Cooking & Baking",
  "Tailoring & Alterations",
  "Pet Care & Walking",
  "Event & Local Help",
  "Other",
] as const;

export type ServiceCategory = (typeof SERVICE_CATEGORIES)[number];

export const PRICING_TYPE_LABELS: Record<string, string> = {
  HOURLY: "hr",
  PER_SESSION: "session",
  FIXED: "project",
};

export const RECURRENCE_LABELS: Record<string, string> = {
  NONE: "One-Time",
  ONE_TIME: "One-Time",
  WEEKLY: "Weekly",
  BIWEEKLY: "Bi-Weekly",
  MONTHLY: "Monthly",
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  PAY_ON_MEET: "Pay on Meet",
  UPI_DIRECT: "Direct UPI",
  PLATFORM_ESCROW_MOCK: "Escrow Hold",
};

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}
