
"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useUser, useFirestore, useCollection, useDoc, useMemoFirebase } from "@/firebase";
import { formatCurrency, formatDate, cn } from "@/lib/utils";
import { DollarSign, Hourglass, CheckCircle, XCircle, Users, Loader2 } from "lucide-react";
import type { Expense, ExpenseStatus, User } from "@/lib/types";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { collection, query, where, doc, limit, orderBy } from 'firebase/firestore';

const statusColors: Record<ExpenseStatus, string> = {
  pending: "bg-amber-100 text-amber-800 border-amber-200",
  approved: "bg-green-100 text-green-800 border-green-200",
  rejected: "bg-red-100 text-red-800 border-red-200",
};

export default function DashboardPage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  const currentUserDocRef = useMemoFirebase(() => user ? doc(firestore, 'users', user.uid) : null, [user, firestore]);
  const { data: currentUserData, isLoading: isCurrentUserDataLoading } = useDoc<User>(currentUserDocRef);
  
  const userExpensesQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(
      collection(firestore, 'expenses'), 
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(5)
    );
  }, [user, firestore]);
  const { data: userExpenses, isLoading: isExpensesLoading } = useCollection<Expense>(userExpensesQuery);

  const teamMemberIdsQuery = useMemoFirebase(() => {
      if (!user || !currentUserData || currentUserData.role === 'employee') return null;
      if (currentUserData.role === 'admin') {
          return collection(firestore, 'users');
      }
      if (currentUserData.role === 'manager') {
          return query(collection(firestore, 'users'), where('managerId', '==', user.uid));
      }
      return null;
  }, [user, currentUserData, firestore]);
  const { data: teamMembers } = useCollection<User>(teamMemberIdsQuery);

  const teamMemberIds = teamMembers?.map(m => m.id);

  const teamExpensesQuery = useMemoFirebase(() => {
    if (!teamMemberIds || teamMemberIds.length === 0) return null;
    return query(
        collection(firestore, 'expenses'), 
        where('userId', 'in', teamMemberIds),
        where('status', '==', 'pending')
    );
  }, [teamMemberIds, firestore]);
  const { data: teamExpenses, isLoading: isTeamExpensesLoading } = useCollection<Expense>(teamExpensesQuery);

  const isLoading = isUserLoading || isCurrentUserDataLoading || isExpensesLoading || (currentUserData?.role !== 'employee' && isTeamExpensesLoading);

  const pendingCount = userExpenses?.filter(e => e.status === 'pending').length ?? 0;
  const approvedThisMonth = userExpenses?.filter(e => {
    const expenseDate = new Date(e.date);
    const today = new Date();
    return e.status === 'approved' && expenseDate.getMonth() === today.getMonth() && expenseDate.getFullYear() === today.getFullYear();
  }).reduce((sum, e) => sum + e.amount, 0) ?? 0;

  const approvalsPending = teamExpenses?.length ?? 0;

  const recentExpenses = userExpenses || [];

  if (isLoading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <Loader2 className="w-16 h-16 animate-spin text-primary" />
      </div>
    );
  }
  
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Welcome back, {currentUserData?.firstName}!</h1>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Expenses</CardTitle>
            <Hourglass className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingCount}</div>
            <p className="text-xs text-muted-foreground">items awaiting approval</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Approved This Month</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(approvedThisMonth)}</div>
            <p className="text-xs text-muted-foreground">across all your expenses</p>
          </CardContent>
        </Card>
        {(currentUserData?.role === 'manager' || currentUserData?.role === 'admin') && (
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Team Approvals</CardTitle>
                    <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{approvalsPending}</div>
                    <p className="text-xs text-muted-foreground">expenses from your team waiting</p>
                </CardContent>
            </Card>
        )}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center">
            <div className="grid gap-2">
                <CardTitle>Recent Expenses</CardTitle>
                <CardDescription>A quick look at your latest expense submissions.</CardDescription>
            </div>
            <Button asChild size="sm" className="ml-auto gap-1">
                <Link href="/dashboard/expenses">
                    View All
                </Link>
            </Button>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Vendor</TableHead>
                <TableHead className="hidden sm:table-cell">Date</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-center">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentExpenses.length > 0 ? recentExpenses.map((expense) => (
                <TableRow key={expense.id}>
                  <TableCell>
                    <div className="font-medium">{expense.vendor}</div>
                    <div className="hidden text-sm text-muted-foreground md:inline">{expense.category}</div>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">{formatDate(expense.date)}</TableCell>
                  <TableCell className="text-right">{formatCurrency(expense.amount, expense.currency)}</TableCell>
                  <TableCell className="text-center">
                    <Badge className={cn(statusColors[expense.status], "capitalize")}>
                      {expense.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              )) : (
                <TableRow>
                  <TableCell colSpan={4} className="text-center h-24">No recent expenses.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
