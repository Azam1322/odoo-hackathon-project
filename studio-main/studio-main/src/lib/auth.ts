import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { database } from './database';
import { AuthUser, LoginCredentials, SignupData } from './types';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const JWT_EXPIRES_IN = '7d';

export class AuthService {
  // Generate JWT token
  static generateToken(user: AuthUser): string {
    return jwt.sign(
      { 
        id: user.id, 
        email: user.email, 
        role: user.role,
        companyId: user.companyId 
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );
  }

  // Verify JWT token
  static verifyToken(token: string): AuthUser | null {
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as any;
      return {
        id: decoded.id,
        email: decoded.email,
        role: decoded.role,
        firstName: decoded.firstName,
        lastName: decoded.lastName,
        companyId: decoded.companyId
      };
    } catch (error) {
      return null;
    }
  }

  // Hash password
  static async hashPassword(password: string): Promise<string> {
    return await bcrypt.hash(password, 10);
  }

  // Compare password
  static async comparePassword(password: string, hash: string): Promise<boolean> {
    return await bcrypt.compare(password, hash);
  }

  // Login user
  static async login(credentials: LoginCredentials): Promise<{ user: AuthUser; token: string } | null> {
    try {
      const user = await database.getUserByEmail(credentials.email);
      
      if (!user) {
        return null;
      }

      const isValidPassword = await this.comparePassword(credentials.password, user.password_hash);
      
      if (!isValidPassword) {
        return null;
      }

      const authUser: AuthUser = {
        id: user.id,
        email: user.email,
        role: user.role,
        firstName: user.first_name,
        lastName: user.last_name,
        companyId: user.company_id
      };

      const token = this.generateToken(authUser);

      return { user: authUser, token };
    } catch (error) {
      console.error('Login error:', error);
      return null;
    }
  }

  // Register user
  static async register(signupData: SignupData & { countryId?: string; companyName?: string }): Promise<{ user: AuthUser; token: string } | null> {
    try {
      // Check if user already exists
      const existingUser = await database.getUserByEmail(signupData.email);
      if (existingUser) {
        throw new Error('User already exists');
      }

      // Hash password
      const passwordHash = await this.hashPassword(signupData.password);

      // Generate user ID
      const userId = Math.random().toString(36).substr(2, 9);

      let companyId = '1'; // Default company

      // If this is the first user (admin), create a new company
      if (signupData.role === 'admin' && signupData.countryId && signupData.companyName) {
        const companyId_new = Math.random().toString(36).substr(2, 9);
        
        // Get country info
        const country = await database.getCountryById(signupData.countryId);
        if (!country) {
          throw new Error('Invalid country selected');
        }

        // Create new company
        await database.createCompany({
          id: companyId_new,
          name: signupData.companyName,
          countryId: signupData.countryId,
          defaultCurrency: country.currency_code,
          isManagerApprover: true,
          approvalRuleType: 'percentage',
          approvalPercentage: 60
        });

        // Create default approval workflow
        await database.createApprovalWorkflow({
          id: Math.random().toString(36).substr(2, 9),
          companyId: companyId_new,
          name: 'Manager Approval',
          stepOrder: 1,
          approverRole: 'manager',
          isRequired: true
        });

        companyId = companyId_new;
      }

      // Create user
      await database.createUser({
        id: userId,
        firstName: signupData.firstName,
        lastName: signupData.lastName,
        email: signupData.email,
        passwordHash,
        role: signupData.role,
        companyId,
        managerId: signupData.role === 'employee' ? '1' : null // Default to admin as manager
      });

      const authUser: AuthUser = {
        id: userId,
        email: signupData.email,
        role: signupData.role,
        firstName: signupData.firstName,
        lastName: signupData.lastName,
        companyId
      };

      const token = this.generateToken(authUser);

      return { user: authUser, token };
    } catch (error) {
      console.error('Registration error:', error);
      return null;
    }
  }

  // Get user by token
  static async getUserByToken(token: string): Promise<AuthUser | null> {
    try {
      const decoded = this.verifyToken(token);
      if (!decoded) {
        return null;
      }

      const user = await database.getUserById(decoded.id);
      if (!user) {
        return null;
      }

      return {
        id: user.id,
        email: user.email,
        role: user.role,
        firstName: user.first_name,
        lastName: user.last_name,
        companyId: user.company_id
      };
    } catch (error) {
      console.error('Get user by token error:', error);
      return null;
    }
  }
}

// Middleware for protecting routes
export function requireAuth(handler: any) {
  return async (req: any, res: any) => {
    try {
      const token = req.headers.authorization?.replace('Bearer ', '');
      
      if (!token) {
        return res.status(401).json({ error: 'No token provided' });
      }

      const user = await AuthService.getUserByToken(token);
      
      if (!user) {
        return res.status(401).json({ error: 'Invalid token' });
      }

      req.user = user;
      return handler(req, res);
    } catch (error) {
      return res.status(401).json({ error: 'Authentication failed' });
    }
  };
}

// Role-based access control
export function requireRole(roles: string[]) {
  return (handler: any) => {
    return async (req: any, res: any) => {
      if (!req.user) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      if (!roles.includes(req.user.role)) {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }

      return handler(req, res);
    };
  };
}
