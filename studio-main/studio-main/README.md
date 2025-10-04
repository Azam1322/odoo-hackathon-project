# ExpenseFlow - SQL Database Version

A modern expense management system built with Next.js, SQLite, and TypeScript.

## Features

- **User Management**: Complete user CRUD operations with role-based access control
- **Role-Based Access**: Admin, Manager, Finance, Director, and Employee roles
- **SQL Database**: SQLite database with proper schema and relationships
- **Authentication**: JWT-based authentication with secure cookies
- **Modern UI**: Built with Tailwind CSS and Radix UI components

## User Roles

- **Admin**: Full system access, can manage all users and data
- **Manager**: Can manage team members and approve expenses
- **Finance**: Financial oversight and expense approval
- **Director**: Executive-level access and reporting
- **Employee**: Basic user access for expense submission

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Initialize the database:
   ```bash
   npm run init-db
   ```

4. Start the development server:
   ```bash
   npm run dev
   ```

5. Open [http://localhost:9002](http://localhost:9002) in your browser

### Default Login

- **Email**: admin@example.com
- **Password**: password

## Database Schema

The application uses SQLite with the following main tables:

- **users**: User accounts with roles and company associations
- **companies**: Company information and settings
- **expenses**: Expense records with approval workflow

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user

### Users
- `GET /api/users` - Get all users (admin only)
- `POST /api/users` - Create new user (admin only)
- `GET /api/users/[id]` - Get user by ID
- `PUT /api/users/[id]` - Update user
- `DELETE /api/users/[id]` - Delete user (admin only)

## Security Features

- JWT-based authentication
- HTTP-only cookies for token storage
- Password hashing with bcrypt
- Role-based access control
- SQL injection protection with parameterized queries

## Development

### Database Management

The database is automatically initialized when you run `npm run init-db`. The database file (`expense_flow.db`) will be created in the project root.

### Environment Variables

Create a `.env.local` file with:

```env
JWT_SECRET=your-secret-key-change-in-production
NODE_ENV=development
```

## Migration from Firebase

This version has been completely migrated from Firebase to SQLite:

- ✅ Removed all Firebase dependencies
- ✅ Implemented SQLite database with proper schema
- ✅ Added JWT-based authentication
- ✅ Implemented role-based access control
- ✅ Added user management with CRUD operations
- ✅ Added delete user functionality
- ✅ Implemented all user roles (admin, manager, finance, director, employee)

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.