"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth-context";
import { Loader2, Upload, Camera, CheckCircle } from "lucide-react";
import { Country, CurrencyRate } from "@/lib/types";

const expenseCategories = [
  "Meals & Entertainment",
  "Transportation",
  "Office Supplies",
  "Travel",
  "Technology",
  "Marketing",
  "Training",
  "Other"
];

export default function NewExpensePage() {
  const { user } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    vendor: "",
    amount: "",
    currency: "USD",
    category: "",
    description: "",
    date: new Date().toISOString().split('T')[0]
  });

  const [countries, setCountries] = useState<Country[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isProcessingOCR, setIsProcessingOCR] = useState(false);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [convertedAmount, setConvertedAmount] = useState<number | null>(null);
  const [exchangeRate, setExchangeRate] = useState<number>(1);

  // Fetch countries and currencies
  useEffect(() => {
    const fetchCountries = async () => {
      try {
        const response = await fetch('/api/countries');
        if (response.ok) {
          const data = await response.json();
          setCountries(data.countries);
        }
      } catch (error) {
        console.error('Error fetching countries:', error);
      }
    };

    fetchCountries();
  }, []);

  // Currency conversion
  useEffect(() => {
    const convertCurrency = async () => {
      if (formData.amount && formData.currency && user?.companyId) {
        try {
          const response = await fetch('/api/currency/convert', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
              amount: parseFloat(formData.amount),
              fromCurrency: formData.currency,
              toCurrency: 'USD' // Assuming company currency is USD for now
            })
          });

          if (response.ok) {
            const data = await response.json();
            setConvertedAmount(data.convertedAmount);
            setExchangeRate(data.exchangeRate);
          }
        } catch (error) {
          console.error('Currency conversion error:', error);
        }
      }
    };

    convertCurrency();
  }, [formData.amount, formData.currency, user?.companyId]);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setReceiptFile(file);
    setIsProcessingOCR(true);

    try {
      const formData_ocr = new FormData();
      formData_ocr.append('image', file);

      const response = await fetch('/api/ocr/process', {
        method: 'POST',
        credentials: 'include',
        body: formData_ocr
      });

      if (response.ok) {
        const data = await response.json();
        const ocrData = data.data;

        // Auto-fill form with OCR data
        setFormData(prev => ({
          ...prev,
          vendor: ocrData.vendor || prev.vendor,
          amount: ocrData.amount?.toString() || prev.amount,
          currency: ocrData.currency || prev.currency,
          category: ocrData.category || prev.category,
          description: ocrData.description || prev.description,
          date: ocrData.date || prev.date
        }));

        toast({
          title: "Receipt Processed!",
          description: "Form has been auto-filled with receipt data.",
        });
      } else {
        toast({
          variant: "destructive",
          title: "OCR Failed",
          description: "Could not process receipt. Please fill the form manually.",
        });
      }
    } catch (error) {
      console.error('OCR processing error:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to process receipt.",
      });
    } finally {
      setIsProcessingOCR(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          ...formData,
          amount: parseFloat(formData.amount),
          receiptUrl: receiptFile ? URL.createObjectURL(receiptFile) : undefined
        })
      });

      if (response.ok) {
        toast({
          title: "Expense Submitted!",
          description: "Your expense has been submitted for approval.",
        });
        router.push('/dashboard/expenses');
      } else {
        const errorData = await response.json();
        toast({
          variant: "destructive",
          title: "Submission Failed",
          description: errorData.error || "Failed to submit expense.",
        });
      }
    } catch (error) {
      console.error('Expense submission error:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to submit expense.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Submit New Expense</h1>
        <p className="text-muted-foreground">Submit an expense claim for approval.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Expense Details</CardTitle>
          <CardDescription>Fill in the details of your expense claim.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Receipt Upload */}
            <div className="space-y-2">
              <Label>Receipt (Optional)</Label>
              <div className="flex items-center gap-4">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="receipt-upload"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => document.getElementById('receipt-upload')?.click()}
                  disabled={isProcessingOCR}
                >
                  {isProcessingOCR ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Camera className="mr-2 h-4 w-4" />
                  )}
                  {receiptFile ? "Change Receipt" : "Upload Receipt"}
                </Button>
                {receiptFile && (
                  <div className="flex items-center text-green-600">
                    <CheckCircle className="mr-1 h-4 w-4" />
                    <span className="text-sm">Receipt uploaded</span>
                  </div>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                Upload a receipt image to auto-fill the form using OCR.
              </p>
            </div>

            {/* Vendor */}
            <div className="space-y-2">
              <Label htmlFor="vendor">Vendor *</Label>
              <Input
                id="vendor"
                value={formData.vendor}
                onChange={(e) => handleInputChange('vendor', e.target.value)}
                placeholder="e.g., Starbucks, Uber, Amazon"
                required
              />
            </div>

            {/* Amount and Currency */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="amount">Amount *</Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.amount}
                  onChange={(e) => handleInputChange('amount', e.target.value)}
                  placeholder="0.00"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="currency">Currency *</Label>
                <Select value={formData.currency} onValueChange={(value) => handleInputChange('currency', value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {countries.map((country) => (
                      <SelectItem key={country.currencyCode} value={country.currencyCode}>
                        {country.currencyCode} - {country.currencyName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Currency Conversion Display */}
            {convertedAmount && formData.currency !== 'USD' && (
              <div className="p-3 bg-blue-50 rounded-lg">
                <p className="text-sm text-blue-800">
                  <strong>Converted Amount:</strong> ${convertedAmount.toFixed(2)} USD
                  <br />
                  <strong>Exchange Rate:</strong> 1 {formData.currency} = {exchangeRate.toFixed(4)} USD
                </p>
              </div>
            )}

            {/* Category */}
            <div className="space-y-2">
              <Label htmlFor="category">Category *</Label>
              <Select value={formData.category} onValueChange={(value) => handleInputChange('category', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  {expenseCategories.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Date */}
            <div className="space-y-2">
              <Label htmlFor="date">Date *</Label>
              <Input
                id="date"
                type="date"
                value={formData.date}
                onChange={(e) => handleInputChange('date', e.target.value)}
                required
              />
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                placeholder="Describe the expense..."
                rows={3}
                required
              />
            </div>

            {/* Submit Button */}
            <div className="flex gap-4">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="mr-2 h-4 w-4" />
                )}
                Submit Expense
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push('/dashboard/expenses')}
              >
                Cancel
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}