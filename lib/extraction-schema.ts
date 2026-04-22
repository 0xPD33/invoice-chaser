import { z } from "zod";

export const VendorZ = z.object({
  name: z.string().nullable(),
  address: z.string().nullable(),
  email: z.string().nullable(),
  tax_id: z.string().nullable(),
});

export const ClientZ = z.object({
  name: z.string().nullable(),
  address: z.string().nullable(),
});

export const TaxLineZ = z.object({
  rate: z.number(),
  amount: z.number(),
});

export const LineItemZ = z.object({
  description: z.string(),
  quantity: z.number().nullable(),
  unit_price: z.number().nullable(),
  amount: z.number().nullable(),
});

export const ExtractedInvoiceZ = z.object({
  vendor: VendorZ,
  client: ClientZ,
  invoice_number: z.string().nullable(),
  issue_date: z.string().nullable(),
  due_date: z.string().nullable(),
  payment_terms: z.string().nullable(),
  currency: z.string().nullable(),
  subtotal: z.number().nullable(),
  tax: z.array(TaxLineZ).nullable(),
  total: z.number().nullable(),
  line_items: z.array(LineItemZ),
  payment_instructions: z.string().nullable(),
  notes: z.string().nullable(),
  extraction_confidence: z.enum(["high", "medium", "low"]),
  extraction_warnings: z.array(z.string()),
});
export type ExtractedInvoice = z.infer<typeof ExtractedInvoiceZ>;

export const ExtractionApiResponseZ = z.object({
  fields: ExtractedInvoiceZ.nullable(),
  extraction_warnings: z.array(z.string()),
});
export type ExtractionApiResponse = z.infer<typeof ExtractionApiResponseZ>;
