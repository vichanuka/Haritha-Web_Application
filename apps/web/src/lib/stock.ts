/** At or below this many units we tell shoppers stock is low */
const LOW_STOCK = 5;

export interface StockInfo {
  soldOut: boolean;
  /** Most that can be ordered (Infinity when stock is not tracked) */
  max: number;
  /** Short note for shoppers, or "" */
  note: string;
}

/** What to show for a plant's stock (null/undefined = not tracked) */
export const stockInfo = (stock: number | null | undefined): StockInfo => {
  if (stock === null || stock === undefined) return { soldOut: false, max: Infinity, note: "" };
  if (stock <= 0) return { soldOut: true, max: 0, note: "Out of stock" };
  return { soldOut: false, max: stock, note: stock <= LOW_STOCK ? `Only ${stock} left` : "" };
};
