"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth-context";
import { Loader2, Plus, Eye, CheckCircle, XCircle, Clock } from "lucide-react";
import { Expense, ExpenseStatus } from "@/lib/types";

const statusColors: Record<ExpenseStatus, string> = {
  pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
  approved: "bg-green-100 text-green-800 border-green-200",
  rejected: "bg-red-100 text-red-800 border-red-200",
  partially_approved: "bg-blue-100 text-blue-800 border-blue-200",
};

const statusIcons: Record<ExpenseStatus, React.ReactNode> = {
  pending: <Clock className="h-4 w-4" />,
  approved: <CheckCircle className="h-4 w-4" />,
  rejected: <XCircle className="h-4 w-4" />,
  partially_approved: <Clock className="h-4 w-4" />,
};

export default function ExpensesPage() {
  const { user } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch expenses
  const fetchExpenses = async () => {
    try {
      const response = await fetch('/api/expenses', {
        credentials: 'include'
      });
      
      if (response.ok) {
        const data = await response.json();
        setExpenses(data.expenses);
      } else {
        toast({ variant: "destructive", title: "Failed to fetch expenses" });
      }
    } catch (error) {
      console.error("Error fetching expenses:", error);
      toast({ variant: "destructive", title: "Error fetching expenses" });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchExpenses();
  }, []);

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  if (isLoading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <Loader2 className="w-16 h-16 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Expenses</h1>
          <p className="text-muted-foreground">View and manage your expense claims.</p>
        </div>
        <Button onClick={() => router.push('/dashboard/expenses/new')}>
          <Plus className="mr-2 h-4 w-4" />
          New Expense
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Your Expenses</CardTitle>
          <CardDescription>
            A list of all your expense claims and their approval status.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {expenses.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-muted-foreground mb-4">No expenses found.</p>
              <Button onClick={() => router.push('/dashboard/expenses/new')}>
                <Plus className="mr-2 h-4 w-4" />
                Submit Your First Expense
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Vendor</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {expenses.map((expense) => (
                  <TableRow key={expense.id}>
                    <TableCell className="font-medium">{expense.vendor}</TableCell>
                    <TableCell>
                      {formatCurrency(expense.amount, expense.currency)}
                      {expense.amountInCompanyCurrency && expense.currency !== 'USD' && (
                        <div className="text-xs text-muted-foreground">
                          ≈ {formatCurrency(expense.amountInCompanyCurrency, 'USD')}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>{expense.category}</TableCell>
                    <TableCell>{formatDate(expense.date)}</TableCell>
                    <TableCell>
                      <Badge className={`${statusColors[expense.status]} flex items-center gap-1 w-fit`}>
                        {statusIcons[expense.status]}
                        {expense.status.replace('_', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => router.push(`/dashboard/expenses/${expense.id}`)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}