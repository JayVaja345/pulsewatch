import { z } from "zod";

export const createMonitorSchema = z.object({
  name: z.string().trim().min(1, "Monitor name is required"),
  url: z.string().url("Please provide a valid URL").refine((value) => {
    try {
      const protocol = new URL(value).protocol;
      return protocol === "http:" || protocol === "https:";
    } catch {
      return false;
    }
  }, "URL must use HTTP or HTTPS"),
  checkIntervalSeconds: z.number().int().min(30).max(3600).default(60),
});

export const updateMonitorSchema = createMonitorSchema
  .partial()
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field must be provided"
  );