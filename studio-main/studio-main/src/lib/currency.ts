import { database } from './database';

export class CurrencyService {
  // Get currency conversion rate from API
  static async getExchangeRate(baseCurrency: string, targetCurrency: string): Promise<number> {
    try {
      // Check if we have a recent rate in database (less than 1 hour old)
      const cachedRate = await database.getCurrencyRate(baseCurrency, targetCurrency);
      if (cachedRate) {
        const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
        if (new Date(cachedRate.last_updated) > oneHourAgo) {
          return cachedRate.rate;
        }
      }

      // Fetch from API
      const response = await fetch(`https://api.exchangerate-api.com/v4/latest/${baseCurrency}`);
      if (!response.ok) {
        throw new Error('Failed to fetch exchange rates');
      }

      const data = await response.json();
      const rate = data.rates[targetCurrency];
      
      if (!rate) {
        throw new Error(`Currency ${targetCurrency} not found`);
      }

      // Cache the rate
      await database.updateCurrencyRate(baseCurrency, targetCurrency, rate);
      
      return rate;
    } catch (error) {
      console.error('Currency conversion error:', error);
      // Return 1 as fallback (same currency)
      return 1;
    }
  }

  // Convert amount from one currency to another
  static async convertCurrency(
    amount: number, 
    fromCurrency: string, 
    toCurrency: string
  ): Promise<{ convertedAmount: number; exchangeRate: number }> {
    if (fromCurrency === toCurrency) {
      return { convertedAmount: amount, exchangeRate: 1 };
    }

    const exchangeRate = await this.getExchangeRate(fromCurrency, toCurrency);
    const convertedAmount = amount * exchangeRate;

    return { convertedAmount, exchangeRate };
  }

  // Get all available currencies from countries
  static async getAvailableCurrencies() {
    const countries = await database.getAllCountries();
    const currencies = new Map();
    
    countries.forEach(country => {
      currencies.set(country.currency_code, {
        code: country.currency_code,
        name: country.currency_name,
        country: country.name
      });
    });

    return Array.from(currencies.values());
  }

  // Format currency amount
  static formatCurrency(amount: number, currency: string, locale: string = 'en-US'): string {
    try {
      return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }).format(amount);
    } catch (error) {
      // Fallback formatting
      return `${currency} ${amount.toFixed(2)}`;
    }
  }
}
