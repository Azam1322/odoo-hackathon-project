import { NextRequest, NextResponse } from 'next/server';
import { database } from '@/lib/database';
import { AuthService } from '@/lib/auth';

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

    // Only admin, manager, finance, and director can view all users
    if (!['admin', 'manager', 'finance', 'director'].includes(user.role)) {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    const users = await database.getAllUsers(user.companyId);
    
    // Remove password hashes from response
    const sanitizedUsers = users.map((u: any) => ({
      id: u.id,
      firstName: u.first_name,
      lastName: u.last_name,
      email: u.email,
      role: u.role,
      avatarUrl: u.avatar_url,
      managerId: u.manager_id,
      companyId: u.company_id,
      createdAt: u.created_at,
      updatedAt: u.updated_at
    }));

    return NextResponse.json({ users: sanitizedUsers });
  } catch (error) {
    console.error('Get users error:', error);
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

    // Only admin can create users
    if (user.role !== 'admin') {
      return NextResponse.json(
        { error: 'Only admins can create users' },
        { status: 403 }
      );
    }

    const body = await request.json();
    
    if (!body.firstName || !body.lastName || !body.email || !body.role) {
      return NextResponse.json(
        { error: 'All fields are required' },
        { status: 400 }
      );
    }

    // Check if user already exists
    const existingUser = await database.getUserByEmail(body.email);
    if (existingUser) {
      return NextResponse.json(
        { error: 'User with this email already exists' },
        { status: 400 }
      );
    }

    // Generate user ID and hash password
    const userId = Math.random().toString(36).substr(2, 9);
    const passwordHash = await AuthService.hashPassword(body.password || 'password123');

    await database.createUser({
      id: userId,
      firstName: body.firstName,
      lastName: body.lastName,
      email: body.email,
      passwordHash,
      role: body.role,
      companyId: user.companyId,
      managerId: body.managerId || (body.role === 'employee' ? '1' : null),
      avatarUrl: body.avatarUrl
    });

    return NextResponse.json({
      message: 'User created successfully',
      userId
    });
  } catch (error) {
    console.error('Create user error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
