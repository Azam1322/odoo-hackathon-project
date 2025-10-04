
"use client";

import { useFirestore } from "@/firebase";
import { writeBatch, doc, collection, getDocs } from "firebase/firestore";
import type { User } from "./types";
import placeholderImages from './placeholder-images.json';

// --- NEW USER DATA ---

const usersToSeed: Omit<User, 'companyId'>[] = [
  {
    id: "1",
    firstName: "Alice",
    lastName: "Admin",
    email: "admin@example.com",
    role: "admin",
    managerId: null,
    avatarUrl: placeholderImages.placeholderImages.find(p => p.id === 'user1')?.imageUrl
  },
  {
    id: "2",
    firstName: "Bob",
    lastName: "Manager",
    email: "manager@example.com",
    role: "manager",
    managerId: "1", // Reports to Admin
    avatarUrl: placeholderImages.placeholderImages.find(p => p.id === 'user2')?.imageUrl
  },
  {
    id: "3",
    firstName: "Charlie",
    lastName: "Employee",
    email: "employee1@example.com",
    role: "employee",
    managerId: "2", // Reports to Manager
    avatarUrl: placeholderImages.placeholderImages.find(p => p.id === 'user3')?.imageUrl
  },
  {
    id: "4",
    firstName: "Diana",
    lastName: "Developer",
    email: "employee2@example.com",
    role: "employee",
    managerId: "2", // Reports to Manager
    avatarUrl: placeholderImages.placeholderImages.find(p => p.id === 'user4')?.imageUrl
  },
];

const companyToSeed = {
    id: '1',
    name: 'ExpenseFlow Inc.',
    defaultCurrency: 'USD'
};

export async function seedDatabase(firestore: any) {
  if (!firestore) {
    throw new Error("Firestore instance is not available");
  }

  // NOTE: This seeding script is destructive. It overwrites existing documents.
  // In a real application, you would want a more sophisticated migration strategy.

  const batch = writeBatch(firestore);

  // --- Step 1: Delete all existing expenses to ensure a clean slate ---
  try {
    const expensesSnapshot = await getDocs(collection(firestore, "expenses"));
    expensesSnapshot.forEach(doc => {
        batch.delete(doc.ref);
    });
  } catch (e) {
    console.warn("Could not clear expenses collection. It might not exist yet.", e);
  }


  // --- Step 2: Seed the new users ---
  usersToSeed.forEach(user => {
    const userRef = doc(firestore, "users", user.id);
    batch.set(userRef, { ...user, companyId: "1" });
  });

  // --- Step 3: Seed the company ---
  const companyRef = doc(firestore, "companies", "1");
  batch.set(companyRef, companyToSeed);


  await batch.commit();
}
