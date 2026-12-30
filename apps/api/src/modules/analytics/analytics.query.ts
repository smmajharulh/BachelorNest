import { z } from "zod";
import { CHART_DAYS, type ChartDays } from "@bachelornest/shared";

export type ChartQuery = { days: ChartDays };

/** ?days=7 | 30 | 90 */
export const chartQuery = z.object({
  days: z.coerce
    .number()
    .refine((n): n is ChartDays => (CHART_DAYS as readonly number[]).includes(n), "Choose 7, 30 or 90 days")
    .default(30),
});
