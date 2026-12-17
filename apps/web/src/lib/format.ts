/** 1200 -> "Rs 1,200" (prices are whole rupees; decimals are kept if present) */
export const formatLKR = (amount: number): string =>
  `Rs ${amount.toLocaleString("en-LK", { maximumFractionDigits: 2 })}`;

/** "2026-12-17T10:00:00Z" -> "17 Dec 2026" */
export const formatDate = (value: string | Date): string =>
  new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
