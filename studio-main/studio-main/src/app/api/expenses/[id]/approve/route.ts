import { NextRequest, NextResponse } from 'next/server';
import { database } from '@/lib/database';
import { AuthService } from '@/lib/auth';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    // Only managers, finance, directors, and admins can approve
    if (!['manager', 'finance', 'director', 'admin'].includes(user.role)) {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { action, comments, stepOrder } = body;

    if (!action || !['approve', 'reject'].includes(action)) {
      return NextResponse.json(
        { error: 'Invalid action. Must be "approve" or "reject"' },
        { status: 400 }
      );
    }

    if (action === 'reject' && !comments) {
      return NextResponse.json(
        { error: 'Comments are required for rejection' },
        { status: 400 }
      );
    }

    const expenseId = params.id;
    const step = stepOrder || 1;

    if (action === 'approve') {
      const isFullyApproved = await database.approveExpense(expenseId, user.id, step, comments);
      
      return NextResponse.json({
        message: isFullyApproved ? 'Expense fully approved' : 'Expense partially approved',
        fullyApproved: isFullyApproved
      });
    } else {
      await database.rejectExpense(expenseId, user.id, step, comments);
      
      return NextResponse.json({
        message: 'Expense rejected'
      });
    }
  } catch (error) {
    console.error('Expense approval error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
