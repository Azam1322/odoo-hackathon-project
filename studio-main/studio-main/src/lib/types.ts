
export type UserRole = 'admin' | 'manager' | 'finance' | 'director' | 'employee';

export type User = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
  managerId: string | null;
  companyId: string;
  createdAt: Date;
  updatedAt: Date;
};

export type ExpenseStatus = 'pending' | 'approved' | 'rejected' | 'partially_approved';

export type Expense = {
  id: string;
  userId: string;
  vendor: string;
  amount: number;
  currency: string;
  amountInCompanyCurrency?: number;
  exchangeRate?: number;
  category: string;
  description: string;
  date: string; // Keep as yyyy-MM-dd string
  status: ExpenseStatus;
  rejectionReason?: string;
  receiptUrl?: string;
  receiptOcrData?: string;
  currentApprovalStep?: number;
  createdAt: Date;
  updatedAt: Date;
};

export type Company = {
  id: string;
  name: string;
  countryId: string;
  defaultCurrency: string;
  isManagerApprover: boolean;
  approvalRuleType: 'percentage' | 'specific_approver' | 'hybrid';
  approvalPercentage: number;
  specificApproverRole?: string;
  countryName?: string;
  currencyCode?: string;
  currencyName?: string;
  createdAt: Date;
  updatedAt: Date;
};

export type Country = {
  id: string;
  name: string;
  currencyCode: string;
  currencyName: string;
  createdAt: Date;
};

export type ApprovalWorkflow = {
  id: string;
  companyId: string;
  name: string;
  stepOrder: number;
  approverRole: string;
  isRequired: boolean;
  createdAt: Date;
};

export type ExpenseApproval = {
  id: string;
  expenseId: string;
  approverId: string;
  stepOrder: number;
  status: 'pending' | 'approved' | 'rejected';
  comments?: string;
  approvedAt?: Date;
  createdAt: Date;
  approverName?: string;
  approverEmail?: string;
  approverRole?: string;
};

export type CurrencyRate = {
  id: string;
  baseCurrency: string;
  targetCurrency: string;
  rate: number;
  lastUpdated: Date;
};

// Authentication types
export type AuthUser = {
  id: string;
  email: string;
  role: UserRole;
  firstName: string;
  lastName: string;
  companyId: string;
};

export type LoginCredentials = {
  email: string;
  password: string;
};

export type SignupData = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  role: UserRole;
};
