import type { DailyPay } from "../../config/locations";
import { isPlaceholder, type Fillable } from "../../config/placeholder";

const gbp = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 });

/** "up to £180 a day", "£150 a day", or "£[NO-VAN RATE] a day" while unfilled. */
export function formatDailyPay(pay: Fillable<DailyPay>): string {
  if (isPlaceholder(pay)) return `£[${pay.label}] a day`;
  return `${pay.upTo ? "up to " : ""}${gbp.format(pay.amountGbp)} a day`;
}

export function capitalizeFirst(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
