"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth-context";
import { Loader2, CheckCircle, XCircle, Eye } from "lucide-react";
import { Expense, ExpenseStatus } from "@/lib/types";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function ApprovalsPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);
  const [isApprovalDialogOpen, setIsApprovalDialogOpen] = useState(false);
  const [approvalAction, setApprovalAction] = useState<'approve' | 'reject' | null>(null);
  const [comments, setComments] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  // Check if user has approval permissions
  if (!user || !['manager', 'finance', 'director', 'admin'].includes(user.role)) {
    return (
      <div className="text-center py-10">
        <h1 className="text-2xl font-bold">Access Denied</h1>
        <p className="text-muted-foreground">You must be a manager, finance, director, or admin to view this page.</p>
      </div>
    );
  }

  // Fetch expenses pending approval
  const fetchApprovals = async () => {
    try {
      const response = await fetch('/api/approvals', {
        credentials: 'include'
      });
      
      if (response.ok) {
        const data = await response.json();
        setExpenses(data.expenses);
      } else {
        toast({ variant: "destructive", title: "Failed to fetch approvals" });
      }
    } catch (error) {
      console.error("Error fetching approvals:", error);
      toast({ variant: "destructive", title: "Error fetching approvals" });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchApprovals();
  }, []);

  const handleApproval = (expense: Expense, action: 'approve' | 'reject') => {
    setSelectedExpense(expense);
    setApprovalAction(action);
    setComments("");
    setIsApprovalDialogOpen(true);
  };

  const submitApproval = async () => {
    if (!selectedExpense || !approvalAction) return;

    setIsProcessing(true);

    try {
      const response = await fetch(`/api/expenses/${selectedExpense.id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          action: approvalAction,
          comments: comments || undefined,
          stepOrder: 1 // For now, assuming single step approval
        })
      });

      if (response.ok) {
        const data = await response.json();
        toast({
          title: approvalAction === 'approve' ? "Expense Approved" : "Expense Rejected",
          description: data.message,
        });
        
        // Refresh the list
        await fetchApprovals();
        setIsApprovalDialogOpen(false);
        setSelectedExpense(null);
        setApprovalAction(null);
        setComments("");
      } else {
        const errorData = await response.json();
        toast({
          variant: "destructive",
          title: "Error",
          description: errorData.error || "Failed to process approval",
        });
      }
    } catch (error) {
      console.error("Approval error:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to process approval",
      });
    } finally {
      setIsProcessing(false);
    }
  };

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
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Expense Approvals</h1>
        <p className="text-muted-foreground">Review and approve expense claims.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Pending Approvals</CardTitle>
          <CardDescription>
            Expenses waiting for your approval.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {expenses.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-muted-foreground">No expenses pending approval.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Vendor</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {expenses.map((expense) => (
                  <TableRow key={expense.id}>
                    <TableCell className="font-medium">
                      {expense.firstName} {expense.lastName}
                    </TableCell>
                    <TableCell>{expense.vendor}</TableCell>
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
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleApproval(expense, 'approve')}
                        >
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleApproval(expense, 'reject')}
                        >
                          <XCircle className="h-4 w-4 text-red-600" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Approval Dialog */}
      <Dialog open={isApprovalDialogOpen} onOpenChange={setIsApprovalDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {approvalAction === 'approve' ? 'Approve Expense' : 'Reject Expense'}
            </DialogTitle>
            <DialogDescription>
              {selectedExpense && (
                <>
                  {approvalAction === 'approve' 
                    ? `Approve expense of ${formatCurrency(selectedExpense.amount, selectedExpense.currency)} from ${selectedExpense.vendor}?`
                    : `Reject expense of ${formatCurrency(selectedExpense.amount, selectedExpense.currency)} from ${selectedExpense.vendor}?`
                  }
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="comments">
                Comments {approvalAction === 'reject' && '(Required)'}
              </Label>
              <Textarea
                id="comments"
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder={approvalAction === 'approve' 
                  ? "Optional comments..." 
                  : "Please provide a reason for rejection..."
                }
                rows={3}
                required={approvalAction === 'reject'}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsApprovalDialogOpen(false)}
              disabled={isProcessing}
            >
              Cancel
            </Button>
            <Button
              onClick={submitApproval}
              disabled={isProcessing || (approvalAction === 'reject' && !comments.trim())}
              variant={approvalAction === 'reject' ? 'destructive' : 'default'}
            >
              {isProcessing ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                approvalAction === 'approve' ? (
                  <CheckCircle className="mr-2 h-4 w-4" />
                ) : (
                  <XCircle className="mr-2 h-4 w-4" />
                )
              )}
              {approvalAction === 'approve' ? 'Approve' : 'Reject'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}