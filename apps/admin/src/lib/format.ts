/** 1200 -> "Rs 1,200" (prices are whole rupees; decimals are kept if present) */
export const formatLKR = (amount: number): string =>
  `Rs ${amount.toLocaleString("en-LK", { maximumFractionDigits: 2 })}`;

/** "2026-12-17T10:00:00Z" -> "17 Dec 2026" */
export const formatDate = (value: string | Date): string =>
  new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

/** "2026-12-17T10:00:00Z" -> "17 Dec 2026, 15:30" */
export const formatDateTime = (value: string | Date): string =>
  new Date(value).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

/** The API's message for a failed call, or a general one */
export const errorMessage = (
  error: unknown,
  fallback = "Something went wrong. Please try again.",
) => {
  const e = error as { response?: { data?: { message?: string } }; request?: unknown };
  if (e?.response?.data?.message) return e.response.data.message;
  if (e?.request && !e.response) return "Could not reach the server. Please try again.";
  return fallback;
};
