import { NextRequest, NextResponse } from 'next/server';
import { database } from '@/lib/database';
import { AuthService } from '@/lib/auth';
import { CurrencyService } from '@/lib/currency';

export async function GET(request: NextRequest) {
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

    // Get expenses based on user role
    let expenses;
    if (user.role === 'admin') {
      expenses = await database.getAllExpenses(user.companyId);
    } else {
      expenses = await database.getExpensesByUserId(user.id);
    }

    return NextResponse.json({ expenses });
  } catch (error) {
    console.error('Get expenses error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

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
    
    if (!body.vendor || !body.amount || !body.currency || !body.category || !body.description || !body.date) {
      return NextResponse.json(
        { error: 'All required fields must be provided' },
        { status: 400 }
      );
    }

    // Get company info for currency conversion
    const company = await database.getCompanyById(user.companyId);
    if (!company) {
      return NextResponse.json(
        { error: 'Company not found' },
        { status: 404 }
      );
    }

    // Convert currency if needed
    let amountInCompanyCurrency = body.amount;
    let exchangeRate = 1;
    
    if (body.currency !== company.default_currency) {
      const conversion = await CurrencyService.convertCurrency(
        body.amount,
        body.currency,
        company.default_currency
      );
      amountInCompanyCurrency = conversion.convertedAmount;
      exchangeRate = conversion.exchangeRate;
    }

    const expenseId = Math.random().toString(36).substr(2, 9);

    await database.createExpenseWithApprovals({
      id: expenseId,
      userId: user.id,
      vendor: body.vendor,
      amount: body.amount,
      currency: body.currency,
      amountInCompanyCurrency,
      exchangeRate,
      category: body.category,
      description: body.description,
      date: body.date,
      receiptUrl: body.receiptUrl,
      receiptOcrData: body.receiptOcrData
    }, user.companyId);

    return NextResponse.json({
      message: 'Expense created successfully',
      expenseId
    });
  } catch (error) {
    console.error('Create expense error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
