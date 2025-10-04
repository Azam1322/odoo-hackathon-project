// OCR Service for receipt processing
// Note: This is a simplified implementation. In production, you would integrate with
// services like Google Vision API, AWS Textract, or Azure Computer Vision

export interface OCRResult {
  vendor?: string;
  amount?: number;
  currency?: string;
  date?: string;
  description?: string;
  category?: string;
  confidence: number;
  rawText: string;
}

export class OCRService {
  // Mock OCR processing - in production, this would call a real OCR service
  static async processReceipt(imageFile: File): Promise<OCRResult> {
    try {
      // Simulate processing delay
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Mock OCR result based on common receipt patterns
      const mockResults = [
        {
          vendor: "Starbucks Coffee",
          amount: 12.50,
          currency: "USD",
          date: new Date().toISOString().split('T')[0],
          description: "Coffee and pastry",
          category: "Meals & Entertainment",
          confidence: 0.95,
          rawText: "Starbucks Coffee\n123 Main St\nCoffee $8.50\nPastry $4.00\nTotal: $12.50"
        },
        {
          vendor: "Uber",
          amount: 25.30,
          currency: "USD",
          date: new Date().toISOString().split('T')[0],
          description: "Ride to downtown",
          category: "Transportation",
          confidence: 0.92,
          rawText: "Uber\nTrip to Downtown\nFare: $22.50\nTip: $2.80\nTotal: $25.30"
        },
        {
          vendor: "Amazon",
          amount: 89.99,
          currency: "USD",
          date: new Date().toISOString().split('T')[0],
          description: "Office supplies",
          category: "Office Supplies",
          confidence: 0.88,
          rawText: "Amazon.com\nOffice Supplies\nNotebooks $45.99\nPens $44.00\nTotal: $89.99"
        }
      ];

      // Return a random mock result
      const randomResult = mockResults[Math.floor(Math.random() * mockResults.length)];
      
      return randomResult;
    } catch (error) {
      console.error('OCR processing error:', error);
      throw new Error('Failed to process receipt image');
    }
  }

  // Extract vendor name from text
  static extractVendor(text: string): string | undefined {
    const lines = text.split('\n');
    // Usually the first line or a line with common business indicators
    for (const line of lines) {
      if (line.trim() && !line.includes('$') && !line.includes('Total') && !line.includes('Date')) {
        return line.trim();
      }
    }
    return undefined;
  }

  // Extract amount from text
  static extractAmount(text: string): { amount: number; currency: string } | undefined {
    // Look for currency patterns
    const currencyPatterns = [
      /\$(\d+\.?\d*)/g,  // USD
      /€(\d+\.?\d*)/g,   // EUR
      /£(\d+\.?\d*)/g,   // GBP
      /₹(\d+\.?\d*)/g,   // INR
      /¥(\d+\.?\d*)/g,   // JPY
      /(\d+\.?\d*)\s*(USD|EUR|GBP|INR|JPY|CAD|AUD)/gi
    ];

    let maxAmount = 0;
    let currency = 'USD';

    for (const pattern of currencyPatterns) {
      const matches = text.matchAll(pattern);
      for (const match of matches) {
        const amount = parseFloat(match[1]);
        if (amount > maxAmount) {
          maxAmount = amount;
          if (match[0].includes('€')) currency = 'EUR';
          else if (match[0].includes('£')) currency = 'GBP';
          else if (match[0].includes('₹')) currency = 'INR';
          else if (match[0].includes('¥')) currency = 'JPY';
          else if (match[2]) currency = match[2].toUpperCase();
        }
      }
    }

    return maxAmount > 0 ? { amount: maxAmount, currency } : undefined;
  }

  // Extract date from text
  static extractDate(text: string): string | undefined {
    const datePatterns = [
      /(\d{1,2}\/\d{1,2}\/\d{4})/g,
      /(\d{4}-\d{2}-\d{2})/g,
      /(\d{1,2}-\d{1,2}-\d{4})/g
    ];

    for (const pattern of datePatterns) {
      const match = text.match(pattern);
      if (match) {
        return match[0];
      }
    }

    return undefined;
  }

  // Categorize expense based on vendor and description
  static categorizeExpense(vendor: string, description: string): string {
    const vendorLower = vendor.toLowerCase();
    const descLower = description.toLowerCase();

    // Transportation
    if (vendorLower.includes('uber') || vendorLower.includes('lyft') || 
        vendorLower.includes('taxi') || descLower.includes('ride') || 
        descLower.includes('transport')) {
      return 'Transportation';
    }

    // Meals & Entertainment
    if (vendorLower.includes('restaurant') || vendorLower.includes('cafe') || 
        vendorLower.includes('coffee') || vendorLower.includes('starbucks') ||
        vendorLower.includes('mcdonald') || vendorLower.includes('pizza') ||
        descLower.includes('meal') || descLower.includes('lunch') || 
        descLower.includes('dinner')) {
      return 'Meals & Entertainment';
    }

    // Office Supplies
    if (vendorLower.includes('amazon') || vendorLower.includes('office') ||
        vendorLower.includes('staples') || descLower.includes('supplies') ||
        descLower.includes('notebook') || descLower.includes('pen')) {
      return 'Office Supplies';
    }

    // Travel
    if (vendorLower.includes('hotel') || vendorLower.includes('airbnb') ||
        vendorLower.includes('flight') || vendorLower.includes('airline') ||
        descLower.includes('hotel') || descLower.includes('flight')) {
      return 'Travel';
    }

    // Technology
    if (vendorLower.includes('apple') || vendorLower.includes('microsoft') ||
        vendorLower.includes('software') || descLower.includes('software') ||
        descLower.includes('subscription')) {
      return 'Technology';
    }

    // Default category
    return 'Other';
  }

  // Validate OCR result
  static validateOCRResult(result: OCRResult): boolean {
    return !!(
      result.vendor &&
      result.amount &&
      result.amount > 0 &&
      result.currency &&
      result.confidence > 0.5
    );
  }
}
