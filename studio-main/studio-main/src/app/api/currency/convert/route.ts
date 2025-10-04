import { NextRequest, NextResponse } from 'next/server';
import { AuthService } from '@/lib/auth';
import { CurrencyService } from '@/lib/currency';

export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get('auth-token')?.value;
    
    if (!token) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const user = await AuthService.getUserByToken(token);
    
    if (!user) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { amount, fromCurrency, toCurrency } = body;

    if (!amount || !fromCurrency || !toCurrency) {
      return NextResponse.json(
        { error: 'Amount, fromCurrency, and toCurrency are required' },
        { status: 400 }
      );
    }

    if (amount <= 0) {
      return NextResponse.json(
        { error: 'Amount must be greater than 0' },
        { status: 400 }
      );
    }

    const conversion = await CurrencyService.convertCurrency(amount, fromCurrency, toCurrency);

    return NextResponse.json({
      success: true,
      originalAmount: amount,
      fromCurrency,
      toCurrency,
      convertedAmount: conversion.convertedAmount,
      exchangeRate: conversion.exchangeRate,
      formattedAmount: CurrencyService.formatCurrency(conversion.convertedAmount, toCurrency)
    });
  } catch (error) {
    console.error('Currency conversion error:', error);
    return NextResponse.json(
      { error: 'Failed to convert currency' },
      { status: 500 }
    );
  }
}
