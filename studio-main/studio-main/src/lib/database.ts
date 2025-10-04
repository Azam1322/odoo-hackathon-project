import sqlite3 from 'sqlite3';
import { promisify } from 'util';
import path from 'path';
import fs from 'fs';

// Database file path
const DB_PATH = path.join(process.cwd(), 'expense_flow.db');

// Create database connection
const db = new sqlite3.Database(DB_PATH);

// Promisify database methods
const dbRun = promisify(db.run.bind(db));
const dbGet = promisify(db.get.bind(db));
const dbAll = promisify(db.all.bind(db));

// Initialize database tables
export async function initializeDatabase() {
  try {
    // Countries table
    await dbRun(`
      CREATE TABLE IF NOT EXISTS countries (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        currency_code TEXT NOT NULL,
        currency_name TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Companies table
    await dbRun(`
      CREATE TABLE IF NOT EXISTS companies (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        country_id TEXT NOT NULL,
        default_currency TEXT NOT NULL DEFAULT 'USD',
        is_manager_approver BOOLEAN DEFAULT 1,
        approval_rule_type TEXT CHECK (approval_rule_type IN ('percentage', 'specific_approver', 'hybrid')) DEFAULT 'percentage',
        approval_percentage INTEGER DEFAULT 60,
        specific_approver_role TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (country_id) REFERENCES countries(id)
      )
    `);

    // Users table
    await dbRun(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        first_name TEXT NOT NULL,
        last_name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL CHECK (role IN ('admin', 'manager', 'finance', 'director', 'employee')),
        avatar_url TEXT,
        manager_id TEXT,
        company_id TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (manager_id) REFERENCES users(id),
        FOREIGN KEY (company_id) REFERENCES companies(id)
      )
    `);

    // Approval workflows table
    await dbRun(`
      CREATE TABLE IF NOT EXISTS approval_workflows (
        id TEXT PRIMARY KEY,
        company_id TEXT NOT NULL,
        name TEXT NOT NULL,
        step_order INTEGER NOT NULL,
        approver_role TEXT NOT NULL,
        is_required BOOLEAN DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (company_id) REFERENCES companies(id)
      )
    `);

    // Expenses table
    await dbRun(`
      CREATE TABLE IF NOT EXISTS expenses (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        vendor TEXT NOT NULL,
        amount REAL NOT NULL,
        currency TEXT NOT NULL DEFAULT 'USD',
        amount_in_company_currency REAL,
        exchange_rate REAL,
        category TEXT NOT NULL,
        description TEXT NOT NULL,
        date TEXT NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'rejected', 'partially_approved')) DEFAULT 'pending',
        rejection_reason TEXT,
        receipt_url TEXT,
        receipt_ocr_data TEXT,
        current_approval_step INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `);

    // Expense approvals table
    await dbRun(`
      CREATE TABLE IF NOT EXISTS expense_approvals (
        id TEXT PRIMARY KEY,
        expense_id TEXT NOT NULL,
        approver_id TEXT NOT NULL,
        step_order INTEGER NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'rejected')) DEFAULT 'pending',
        comments TEXT,
        approved_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (expense_id) REFERENCES expenses(id),
        FOREIGN KEY (approver_id) REFERENCES users(id)
      )
    `);

    // Currency rates table
    await dbRun(`
      CREATE TABLE IF NOT EXISTS currency_rates (
        id TEXT PRIMARY KEY,
        base_currency TEXT NOT NULL,
        target_currency TEXT NOT NULL,
        rate REAL NOT NULL,
        last_updated DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(base_currency, target_currency)
      )
    `);

    // Create indexes for better performance
    await dbRun(`CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)`);
    await dbRun(`CREATE INDEX IF NOT EXISTS idx_users_company ON users(company_id)`);
    await dbRun(`CREATE INDEX IF NOT EXISTS idx_expenses_user ON expenses(user_id)`);
    await dbRun(`CREATE INDEX IF NOT EXISTS idx_expenses_status ON expenses(status)`);
    await dbRun(`CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(date)`);
    await dbRun(`CREATE INDEX IF NOT EXISTS idx_expense_approvals_expense ON expense_approvals(expense_id)`);
    await dbRun(`CREATE INDEX IF NOT EXISTS idx_approval_workflows_company ON approval_workflows(company_id)`);

    // Insert sample countries
    const existingCountries = await dbGet(`SELECT COUNT(*) as count FROM countries`);
    if (existingCountries.count === 0) {
      const countries = [
        { id: '1', name: 'United States', currency_code: 'USD', currency_name: 'US Dollar' },
        { id: '2', name: 'United Kingdom', currency_code: 'GBP', currency_name: 'British Pound' },
        { id: '3', name: 'European Union', currency_code: 'EUR', currency_name: 'Euro' },
        { id: '4', name: 'India', currency_code: 'INR', currency_name: 'Indian Rupee' },
        { id: '5', name: 'Canada', currency_code: 'CAD', currency_name: 'Canadian Dollar' },
        { id: '6', name: 'Australia', currency_code: 'AUD', currency_name: 'Australian Dollar' },
        { id: '7', name: 'Japan', currency_code: 'JPY', currency_name: 'Japanese Yen' },
        { id: '8', name: 'China', currency_code: 'CNY', currency_name: 'Chinese Yuan' }
      ];

      for (const country of countries) {
        await dbRun(`
          INSERT INTO countries (id, name, currency_code, currency_name)
          VALUES (?, ?, ?, ?)
        `, [country.id, country.name, country.currency_code, country.currency_name]);
      }
    }

    // Insert default company if it doesn't exist
    const existingCompany = await dbGet(`SELECT id FROM companies WHERE id = '1'`);
    if (!existingCompany) {
      await dbRun(`
        INSERT INTO companies (id, name, country_id, default_currency, is_manager_approver, approval_rule_type, approval_percentage)
        VALUES ('1', 'Default Company', '1', 'USD', 1, 'percentage', 60)
      `);
    }

    // Insert default admin user if it doesn't exist
    const existingAdmin = await dbGet(`SELECT id FROM users WHERE email = 'admin@example.com'`);
    if (!existingAdmin) {
      const bcrypt = require('bcryptjs');
      const hashedPassword = await bcrypt.hash('password', 10);
      
      await dbRun(`
        INSERT INTO users (id, first_name, last_name, email, password_hash, role, company_id)
        VALUES ('1', 'Admin', 'User', 'admin@example.com', ?, 'admin', '1')
      `, [hashedPassword]);
    }

    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Error initializing database:', error);
    throw error;
  }
}

// Database operations
export const database = {
  // User operations
  async createUser(userData: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    passwordHash: string;
    role: string;
    companyId: string;
    managerId?: string;
    avatarUrl?: string;
  }) {
    const result = await dbRun(`
      INSERT INTO users (id, first_name, last_name, email, password_hash, role, company_id, manager_id, avatar_url)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      userData.id,
      userData.firstName,
      userData.lastName,
      userData.email,
      userData.passwordHash,
      userData.role,
      userData.companyId,
      userData.managerId || null,
      userData.avatarUrl || null
    ]);
    return result;
  },

  async getUserByEmail(email: string) {
    return await dbGet(`SELECT * FROM users WHERE email = ?`, [email]);
  },

  async getUserById(id: string) {
    return await dbGet(`SELECT * FROM users WHERE id = ?`, [id]);
  },

  async getAllUsers(companyId?: string) {
    if (companyId) {
      return await dbAll(`SELECT * FROM users WHERE company_id = ? ORDER BY created_at DESC`, [companyId]);
    }
    return await dbAll(`SELECT * FROM users ORDER BY created_at DESC`);
  },

  async updateUser(id: string, updates: Partial<{
    firstName: string;
    lastName: string;
    email: string;
    role: string;
    managerId: string;
    avatarUrl: string;
  }>) {
    const fields = [];
    const values = [];
    
    if (updates.firstName !== undefined) {
      fields.push('first_name = ?');
      values.push(updates.firstName);
    }
    if (updates.lastName !== undefined) {
      fields.push('last_name = ?');
      values.push(updates.lastName);
    }
    if (updates.email !== undefined) {
      fields.push('email = ?');
      values.push(updates.email);
    }
    if (updates.role !== undefined) {
      fields.push('role = ?');
      values.push(updates.role);
    }
    if (updates.managerId !== undefined) {
      fields.push('manager_id = ?');
      values.push(updates.managerId);
    }
    if (updates.avatarUrl !== undefined) {
      fields.push('avatar_url = ?');
      values.push(updates.avatarUrl);
    }
    
    fields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);
    
    return await dbRun(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values);
  },

  async deleteUser(id: string) {
    return await dbRun(`DELETE FROM users WHERE id = ?`, [id]);
  },

  // Expense operations
  async createExpense(expenseData: {
    id: string;
    userId: string;
    vendor: string;
    amount: number;
    currency: string;
    category: string;
    description: string;
    date: string;
    receiptUrl?: string;
  }) {
    return await dbRun(`
      INSERT INTO expenses (id, user_id, vendor, amount, currency, category, description, date, receipt_url)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      expenseData.id,
      expenseData.userId,
      expenseData.vendor,
      expenseData.amount,
      expenseData.currency,
      expenseData.category,
      expenseData.description,
      expenseData.date,
      expenseData.receiptUrl || null
    ]);
  },

  async getExpenseById(id: string) {
    return await dbGet(`SELECT * FROM expenses WHERE id = ?`, [id]);
  },

  async getExpensesByUserId(userId: string) {
    return await dbAll(`SELECT * FROM expenses WHERE user_id = ? ORDER BY date DESC`, [userId]);
  },

  async getAllExpenses(companyId?: string) {
    if (companyId) {
      return await dbAll(`
        SELECT e.*, u.first_name, u.last_name, u.email 
        FROM expenses e 
        JOIN users u ON e.user_id = u.id 
        WHERE u.company_id = ? 
        ORDER BY e.date DESC
      `, [companyId]);
    }
    return await dbAll(`
      SELECT e.*, u.first_name, u.last_name, u.email 
      FROM expenses e 
      JOIN users u ON e.user_id = u.id 
      ORDER BY e.date DESC
    `);
  },

  async updateExpenseStatus(id: string, status: string, rejectionReason?: string) {
    return await dbRun(`
      UPDATE expenses 
      SET status = ?, rejection_reason = ?, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `, [status, rejectionReason || null, id]);
  },

  async deleteExpense(id: string) {
    return await dbRun(`DELETE FROM expenses WHERE id = ?`, [id]);
  },

  // Company operations
  async createCompany(companyData: {
    id: string;
    name: string;
    countryId: string;
    defaultCurrency: string;
    isManagerApprover?: boolean;
    approvalRuleType?: string;
    approvalPercentage?: number;
    specificApproverRole?: string;
  }) {
    return await dbRun(`
      INSERT INTO companies (id, name, country_id, default_currency, is_manager_approver, approval_rule_type, approval_percentage, specific_approver_role)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      companyData.id,
      companyData.name,
      companyData.countryId,
      companyData.defaultCurrency,
      companyData.isManagerApprover || true,
      companyData.approvalRuleType || 'percentage',
      companyData.approvalPercentage || 60,
      companyData.specificApproverRole || null
    ]);
  },

  async getCompanyById(id: string) {
    return await dbGet(`
      SELECT c.*, co.name as country_name, co.currency_code, co.currency_name 
      FROM companies c 
      JOIN countries co ON c.country_id = co.id 
      WHERE c.id = ?
    `, [id]);
  },

  async getAllCompanies() {
    return await dbAll(`
      SELECT c.*, co.name as country_name, co.currency_code, co.currency_name 
      FROM companies c 
      JOIN countries co ON c.country_id = co.id 
      ORDER BY c.created_at DESC
    `);
  },

  async updateCompany(id: string, updates: Partial<{
    name: string;
    isManagerApprover: boolean;
    approvalRuleType: string;
    approvalPercentage: number;
    specificApproverRole: string;
  }>) {
    const fields = [];
    const values = [];
    
    if (updates.name !== undefined) {
      fields.push('name = ?');
      values.push(updates.name);
    }
    if (updates.isManagerApprover !== undefined) {
      fields.push('is_manager_approver = ?');
      values.push(updates.isManagerApprover);
    }
    if (updates.approvalRuleType !== undefined) {
      fields.push('approval_rule_type = ?');
      values.push(updates.approvalRuleType);
    }
    if (updates.approvalPercentage !== undefined) {
      fields.push('approval_percentage = ?');
      values.push(updates.approvalPercentage);
    }
    if (updates.specificApproverRole !== undefined) {
      fields.push('specific_approver_role = ?');
      values.push(updates.specificApproverRole);
    }
    
    fields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);
    
    return await dbRun(`UPDATE companies SET ${fields.join(', ')} WHERE id = ?`, values);
  },

  // Country operations
  async getAllCountries() {
    return await dbAll(`SELECT * FROM countries ORDER BY name`);
  },

  async getCountryById(id: string) {
    return await dbGet(`SELECT * FROM countries WHERE id = ?`, [id]);
  },

  // Approval workflow operations
  async createApprovalWorkflow(workflowData: {
    id: string;
    companyId: string;
    name: string;
    stepOrder: number;
    approverRole: string;
    isRequired?: boolean;
  }) {
    return await dbRun(`
      INSERT INTO approval_workflows (id, company_id, name, step_order, approver_role, is_required)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [
      workflowData.id,
      workflowData.companyId,
      workflowData.name,
      workflowData.stepOrder,
      workflowData.approverRole,
      workflowData.isRequired || true
    ]);
  },

  async getApprovalWorkflowsByCompany(companyId: string) {
    return await dbAll(`
      SELECT * FROM approval_workflows 
      WHERE company_id = ? 
      ORDER BY step_order
    `, [companyId]);
  },

  async deleteApprovalWorkflowsByCompany(companyId: string) {
    return await dbRun(`DELETE FROM approval_workflows WHERE company_id = ?`, [companyId]);
  },

  // Enhanced expense operations
  async createExpenseWithApprovals(expenseData: {
    id: string;
    userId: string;
    vendor: string;
    amount: number;
    currency: string;
    amountInCompanyCurrency?: number;
    exchangeRate?: number;
    category: string;
    description: string;
    date: string;
    receiptUrl?: string;
    receiptOcrData?: string;
  }, companyId: string) {
    // Create the expense
    await dbRun(`
      INSERT INTO expenses (id, user_id, vendor, amount, currency, amount_in_company_currency, exchange_rate, category, description, date, receipt_url, receipt_ocr_data)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      expenseData.id,
      expenseData.userId,
      expenseData.vendor,
      expenseData.amount,
      expenseData.currency,
      expenseData.amountInCompanyCurrency || null,
      expenseData.exchangeRate || null,
      expenseData.category,
      expenseData.description,
      expenseData.date,
      expenseData.receiptUrl || null,
      expenseData.receiptOcrData || null
    ]);

    // Get company approval settings
    const company = await this.getCompanyById(companyId);
    if (!company) throw new Error('Company not found');

    // Get approval workflows
    const workflows = await this.getApprovalWorkflowsByCompany(companyId);
    
    // Create approval records
    for (const workflow of workflows) {
      const approvalId = Math.random().toString(36).substr(2, 9);
      await dbRun(`
        INSERT INTO expense_approvals (id, expense_id, approver_id, step_order, status)
        VALUES (?, ?, ?, ?, 'pending')
      `, [approvalId, expenseData.id, 'pending', workflow.step_order]);
    }

    return expenseData.id;
  },

  async getExpenseWithApprovals(expenseId: string) {
    const expense = await dbGet(`
      SELECT e.*, u.first_name, u.last_name, u.email as user_email
      FROM expenses e
      JOIN users u ON e.user_id = u.id
      WHERE e.id = ?
    `, [expenseId]);

    if (!expense) return null;

    const approvals = await dbAll(`
      SELECT ea.*, u.first_name, u.last_name, u.email, u.role
      FROM expense_approvals ea
      LEFT JOIN users u ON ea.approver_id = u.id
      WHERE ea.expense_id = ?
      ORDER BY ea.step_order
    `, [expenseId]);

    return { ...expense, approvals };
  },

  async approveExpense(expenseId: string, approverId: string, stepOrder: number, comments?: string) {
    // Update the approval record
    await dbRun(`
      UPDATE expense_approvals 
      SET status = 'approved', comments = ?, approved_at = CURRENT_TIMESTAMP
      WHERE expense_id = ? AND step_order = ?
    `, [comments || null, expenseId, stepOrder]);

    // Check if this was the final approval
    const totalSteps = await dbGet(`
      SELECT COUNT(*) as count FROM expense_approvals WHERE expense_id = ?
    `, [expenseId]);

    const approvedSteps = await dbGet(`
      SELECT COUNT(*) as count FROM expense_approvals 
      WHERE expense_id = ? AND status = 'approved'
    `, [expenseId]);

    // Get company approval settings
    const expense = await dbGet(`SELECT * FROM expenses WHERE id = ?`, [expenseId]);
    const company = await this.getCompanyById(expense.company_id);

    let shouldApprove = false;

    if (company.approval_rule_type === 'percentage') {
      const percentage = (approvedSteps.count / totalSteps.count) * 100;
      shouldApprove = percentage >= company.approval_percentage;
    } else if (company.approval_rule_type === 'specific_approver') {
      const specificApproval = await dbGet(`
        SELECT * FROM expense_approvals ea
        JOIN users u ON ea.approver_id = u.id
        WHERE ea.expense_id = ? AND u.role = ? AND ea.status = 'approved'
      `, [expenseId, company.specific_approver_role]);
      shouldApprove = !!specificApproval;
    } else if (company.approval_rule_type === 'hybrid') {
      const percentage = (approvedSteps.count / totalSteps.count) * 100;
      const specificApproval = await dbGet(`
        SELECT * FROM expense_approvals ea
        JOIN users u ON ea.approver_id = u.id
        WHERE ea.expense_id = ? AND u.role = ? AND ea.status = 'approved'
      `, [expenseId, company.specific_approver_role]);
      shouldApprove = percentage >= company.approval_percentage || !!specificApproval;
    }

    if (shouldApprove) {
      await dbRun(`
        UPDATE expenses 
        SET status = 'approved', updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `, [expenseId]);
    } else {
      await dbRun(`
        UPDATE expenses 
        SET status = 'partially_approved', current_approval_step = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `, [stepOrder + 1, expenseId]);
    }

    return shouldApprove;
  },

  async rejectExpense(expenseId: string, approverId: string, stepOrder: number, comments: string) {
    // Update the approval record
    await dbRun(`
      UPDATE expense_approvals 
      SET status = 'rejected', comments = ?, approved_at = CURRENT_TIMESTAMP
      WHERE expense_id = ? AND step_order = ?
    `, [comments, expenseId, stepOrder]);

    // Reject the entire expense
    await dbRun(`
      UPDATE expenses 
      SET status = 'rejected', rejection_reason = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [comments, expenseId]);

    return true;
  },

  async getExpensesForApproval(approverId: string) {
    return await dbAll(`
      SELECT DISTINCT e.*, u.first_name, u.last_name, u.email as user_email
      FROM expenses e
      JOIN users u ON e.user_id = u.id
      JOIN expense_approvals ea ON e.id = ea.expense_id
      WHERE ea.approver_id = ? AND ea.status = 'pending' AND e.status IN ('pending', 'partially_approved')
      ORDER BY e.created_at DESC
    `, [approverId]);
  },

  // Currency operations
  async updateCurrencyRate(baseCurrency: string, targetCurrency: string, rate: number) {
    return await dbRun(`
      INSERT OR REPLACE INTO currency_rates (id, base_currency, target_currency, rate, last_updated)
      VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
    `, [`${baseCurrency}_${targetCurrency}`, baseCurrency, targetCurrency, rate]);
  },

  async getCurrencyRate(baseCurrency: string, targetCurrency: string) {
    return await dbGet(`
      SELECT * FROM currency_rates 
      WHERE base_currency = ? AND target_currency = ?
    `, [baseCurrency, targetCurrency]);
  }
};

// Close database connection
export function closeDatabase() {
  return new Promise<void>((resolve, reject) => {
    db.close((err) => {
      if (err) {
        reject(err);
      } else {
        resolve();
      }
    });
  });
}

export default database;
