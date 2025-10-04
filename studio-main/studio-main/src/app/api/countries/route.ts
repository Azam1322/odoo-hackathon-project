import { NextResponse } from 'next/server';
import { database } from '@/lib/database';

export async function GET() {
  try {
    const countries = await database.getAllCountries();
    return NextResponse.json({ countries });
  } catch (error) {
    console.error('Get countries error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
