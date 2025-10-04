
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
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { MoreHorizontal, PlusCircle, Loader2, Trash2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { User, UserRole } from "@/lib/types";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useState, useEffect } from "react";

const roleColors: Record<UserRole, string> = {
  admin: "bg-purple-100 text-purple-800 border-purple-200 hover:bg-purple-100/80",
  manager: "bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-100/80",
  finance: "bg-green-100 text-green-800 border-green-200 hover:bg-green-100/80",
  director: "bg-orange-100 text-orange-800 border-orange-200 hover:bg-orange-100/80",
  employee: "bg-gray-100 text-gray-800 border-gray-200 hover:bg-gray-100/80",
};

export default function UsersPage() {
    const { toast } = useToast();
    const { user: authUser } = useAuth();
    const [users, setUsers] = useState<User[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isFormDialogOpen, setIsFormDialogOpen] = useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [editingUser, setEditingUser] = useState<Partial<User> | null>(null);
    const [userToDelete, setUserToDelete] = useState<User | null>(null);

    // Fetch users
    const fetchUsers = async () => {
      try {
        const response = await fetch('/api/users', {
          credentials: 'include'
        });
        
        if (response.ok) {
          const data = await response.json();
          setUsers(data.users);
        } else {
          toast({ variant: "destructive", title: "Failed to fetch users" });
        }
      } catch (error) {
        console.error("Error fetching users:", error);
        toast({ variant: "destructive", title: "Error fetching users" });
      } finally {
        setIsLoading(false);
      }
    };

    useEffect(() => {
      fetchUsers();
    }, []);

    const handleAddNew = () => {
      setEditingUser({ firstName: '', lastName: '', email: '', role: 'employee' });
      setIsFormDialogOpen(true);
    };

    const handleEdit = (user: User) => {
      setEditingUser(user);
      setIsFormDialogOpen(true);
    };

    const handleDelete = (user: User) => {
      setUserToDelete(user);
      setIsDeleteDialogOpen(true);
    };

    const confirmDelete = async () => {
      if (!userToDelete) return;
      
      try {
        const response = await fetch(`/api/users/${userToDelete.id}`, {
          method: 'DELETE',
          credentials: 'include'
        });

        if (response.ok) {
          toast({
            title: "User Deleted",
            description: `${userToDelete.firstName} ${userToDelete.lastName} has been deleted.`,
          });
          await fetchUsers(); // Refresh the list
        } else {
          const errorData = await response.json();
          toast({ variant: "destructive", title: errorData.error || "Failed to delete user" });
        }
      } catch (error) {
        console.error("Error deleting user:", error);
        toast({ variant: "destructive", title: "Error deleting user" });
      } finally {
        setIsDeleteDialogOpen(false);
        setUserToDelete(null);
      }
    };

    const handleSave = async () => {
      if (!editingUser) return;
      setIsSaving(true);
      
      try {
        const isNewUser = !editingUser.id;
        const url = isNewUser ? '/api/users' : `/api/users/${editingUser.id}`;
        const method = isNewUser ? 'POST' : 'PUT';
        
        const response = await fetch(url, {
          method,
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify({
            firstName: editingUser.firstName,
            lastName: editingUser.lastName,
            email: editingUser.email,
            role: editingUser.role,
            managerId: editingUser.managerId,
            avatarUrl: editingUser.avatarUrl,
            password: isNewUser ? 'password123' : undefined // Default password for new users
          }),
        });

        if (response.ok) {
          toast({
            title: isNewUser ? "User Added" : "User Updated",
            description: `${editingUser.firstName} ${editingUser.lastName} has been saved.`,
          });
          setIsFormDialogOpen(false);
          setEditingUser(null);
          await fetchUsers(); // Refresh the list
        } else {
          const errorData = await response.json();
          toast({ variant: "destructive", title: errorData.error || "Error saving user" });
        }
      } catch (error) {
        console.error("Error saving user:", error);
        toast({ variant: "destructive", title: "Error saving user" });
      } finally {
        setIsSaving(false);
      }
    };

    const managers = users?.filter(u => ['manager', 'admin', 'director'].includes(u.role)) ?? [];
    const canManageUsers = authUser?.role === 'admin';

    if (isLoading) {
        return (
            <div className="flex h-[80vh] items-center justify-center">
              <Loader2 className="w-16 h-16 animate-spin text-primary" />
            </div>
        );
    }
    
    if (!canManageUsers && !isLoading) {
      return (
        <div className="text-center py-10">
          <h1 className="text-2xl font-bold">Access Denied</h1>
          <p className="text-muted-foreground">You must be an admin to view this page.</p>
        </div>
      );
    }


  return (
    <>
      <div className="space-y-6">
        <div className="flex items-center">
          <div className="flex-1">
            <h1 className="text-3xl font-bold tracking-tight">User Management</h1>
            <p className="text-muted-foreground">Add, edit, and manage users in your organization.</p>
          </div>
          {canManageUsers && (
            <Button onClick={handleAddNew}>
              <PlusCircle className="mr-2 h-4 w-4" /> Add User
            </Button>
          )}
        </div>
        <Card>
          <CardHeader>
            <CardTitle>All Users</CardTitle>
            <CardDescription>
              A list of all users in your company.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead className="hidden md:table-cell">Manager</TableHead>
                  <TableHead className="text-center">Role</TableHead>
                  {canManageUsers && <TableHead><span className="sr-only">Actions</span></TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {users && users.map((user) => {
                  const manager = users.find(m => m.id === user.managerId);
                  return (
                    <TableRow key={user.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="hidden h-9 w-9 sm:flex">
                            <AvatarImage src={user.avatarUrl} alt={`${user.firstName} ${user.lastName}`} />
                            <AvatarFallback>{user.firstName?.charAt(0)}{user.lastName?.charAt(0)}</AvatarFallback>
                          </Avatar>
                          <div className="grid gap-0.5">
                            <p className="font-medium">{user.firstName} {user.lastName}</p>
                            <p className="text-xs text-muted-foreground">{user.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">{manager ? `${manager.firstName} ${manager.lastName}` : 'N/A'}</TableCell>
                      <TableCell className="text-center">
                        <Badge className={roleColors[user.role] + " capitalize"}>
                          {user.role}
                        </Badge>
                      </TableCell>
                      {canManageUsers && (
                          <TableCell>
                          {authUser?.id !== user.id && (
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                <Button aria-haspopup="true" size="icon" variant="ghost">
                                    <MoreHorizontal className="h-4 w-4" />
                                    <span className="sr-only">Toggle menu</span>
                                </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                <DropdownMenuItem onClick={() => handleEdit(user)}>Edit User</DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem 
                                  onClick={() => handleDelete(user)}
                                  className="text-red-600 focus:text-red-600"
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Delete User
                                </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                          </TableCell>
                      )}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <Dialog open={isFormDialogOpen} onOpenChange={setIsFormDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{editingUser?.id ? 'Edit User' : 'Add New User'}</DialogTitle>
            <DialogDescription>
              {editingUser?.id ? "Update the user's details below." : "Enter the details for the new user."}
            </DialogDescription>
          </DialogHeader>
          {editingUser && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="firstName" className="text-right">First Name</Label>
                <Input id="firstName" value={editingUser.firstName} onChange={(e) => setEditingUser({...editingUser, firstName: e.target.value})} className="col-span-3" />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="lastName" className="text-right">Last Name</Label>
                <Input id="lastName" value={editingUser.lastName} onChange={(e) => setEditingUser({...editingUser, lastName: e.target.value})} className="col-span-3" />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="email" className="text-right">Email</Label>
                <Input id="email" type="email" value={editingUser.email} disabled={!!editingUser.id} onChange={(e) => setEditingUser({...editingUser, email: e.target.value})} className="col-span-3" />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="role" className="text-right">Role</Label>
                <Select value={editingUser.role} onValueChange={(value: UserRole) => setEditingUser({...editingUser, role: value})}>
                  <SelectTrigger className="col-span-3">
                    <SelectValue placeholder="Select a role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="employee">Employee</SelectItem>
                    <SelectItem value="manager">Manager</SelectItem>
                    <SelectItem value="finance">Finance</SelectItem>
                    <SelectItem value="director">Director</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {editingUser.role === 'employee' && (
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="manager" className="text-right">Manager</Label>
                  <Select value={editingUser.managerId ?? undefined} onValueChange={(value) => setEditingUser({...editingUser, managerId: value})}>
                      <SelectTrigger className="col-span-3">
                          <SelectValue placeholder="Assign a manager" />
                      </SelectTrigger>
                      <SelectContent>
                          {managers.map(manager => (
                              <SelectItem key={manager.id} value={manager.id}>{manager.firstName} {manager.lastName}</SelectItem>
                          ))}
                      </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => { setIsFormDialogOpen(false); setEditingUser(null); }}>Cancel</Button>
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the user
              <strong> {userToDelete?.firstName} {userToDelete?.lastName}</strong> and remove all their data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete User
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
