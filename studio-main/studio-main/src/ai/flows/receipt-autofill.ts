'use server';

/**
 * @fileOverview This flow uses OCR to extract data from a receipt image and returns the extracted information.
 *
 * - `receiptAutofill` - A function that processes the receipt image and extracts expense details.
 * - `ReceiptAutofillInput` - The input type for the receiptAutofill function.
 * - `ReceiptAutofillOutput` - The return type for the receiptAutofill function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ReceiptAutofillInputSchema = z.object({
  receiptDataUri: z
    .string()
    .describe(
      'A photo of a receipt, as a data URI that must include a MIME type and use Base64 encoding. Expected format: \'data:<mimetype>;base64,<encoded_data>\'.' 
    ),
});

export type ReceiptAutofillInput = z.infer<typeof ReceiptAutofillInputSchema>;

const ReceiptAutofillOutputSchema = z.object({
  amount: z.string().describe('The total amount on the receipt.'),
  date: z.string().describe('The date on the receipt.'),
  vendor: z.string().describe('The name of the vendor on the receipt.'),
  description: z.string().optional().describe('A description of the expense.'),
});

export type ReceiptAutofillOutput = z.infer<typeof ReceiptAutofillOutputSchema>;

export async function receiptAutofill(input: ReceiptAutofillInput): Promise<ReceiptAutofillOutput> {
  return receiptAutofillFlow(input);
}

const receiptAutofillPrompt = ai.definePrompt({
  name: 'receiptAutofillPrompt',
  input: {schema: ReceiptAutofillInputSchema},
  output: {schema: ReceiptAutofillOutputSchema},
  prompt: `You are an expert OCR data extractor, specialized in extracting data from receipts.

  Extract the following fields from the receipt image:
  - amount: The total amount on the receipt.
  - date: The date on the receipt.
  - vendor: The name of the vendor on the receipt.
  - description: A description of the expense.

  Here is the receipt image: {{media url=receiptDataUri}}

  Return the extracted data in JSON format.
  Ensure the "amount" field only contains numeric characters and decimal points.
  If you cannot find a specific field, return null for that field.
  `,
});

const receiptAutofillFlow = ai.defineFlow(
  {
    name: 'receiptAutofillFlow',
    inputSchema: ReceiptAutofillInputSchema,
    outputSchema: ReceiptAutofillOutputSchema,
  },
  async input => {
    const {output} = await receiptAutofillPrompt(input);
    return output!;
  }
);
