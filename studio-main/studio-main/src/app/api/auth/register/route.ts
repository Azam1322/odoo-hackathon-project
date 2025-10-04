import { NextRequest, NextResponse } from 'next/server';
import { AuthService } from '@/lib/auth';
import { SignupData } from '@/lib/types';

export async function POST(request: NextRequest) {
  try {
    const body: SignupData = await request.json();
    
    if (!body.email || !body.password || !body.firstName || !body.lastName) {
      return NextResponse.json(
        { error: 'All fields are required' },
        { status: 400 }
      );
    }

    if (body.password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters long' },
        { status: 400 }
      );
    }

    const result = await AuthService.register(body);
    
    if (!result) {
      return NextResponse.json(
        { error: 'Registration failed. User may already exist.' },
        { status: 400 }
      );
    }

    // Set HTTP-only cookie
    const response = NextResponse.json({
      user: result.user,
      message: 'Registration successful'
    });

    response.cookies.set('auth-token', result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });

    return response;
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
