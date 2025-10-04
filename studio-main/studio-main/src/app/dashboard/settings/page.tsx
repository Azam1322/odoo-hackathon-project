
"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useUser, useFirestore, useDoc, useMemoFirebase } from "@/firebase";
import type { Company, User } from "@/lib/types";
import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { doc, updateDoc } from "firebase/firestore";

export default function SettingsPage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);

  const [companyName, setCompanyName] = useState("");
  const [defaultCurrency, setDefaultCurrency] = useState("");

  const currentUserDocRef = useMemoFirebase(() => user ? doc(firestore, 'users', user.uid) : null, [user, firestore]);
  const { data: currentUserData, isLoading: isUserLoading } = useDoc<User>(currentUserDocRef);
  const canEditSettings = currentUserData?.role === 'admin';
  
  const companyDocRef = useMemoFirebase(() => currentUserData ? doc(firestore, 'companies', currentUserData.companyId) : null, [currentUserData, firestore]);
  const { data: company, isLoading: isCompanyLoading } = useDoc<Company>(companyDocRef);

  useEffect(() => {
    if (company) {
      setCompanyName(company.name);
      setDefaultCurrency(company.defaultCurrency);
    }
  }, [company]);

  const handleSaveChanges = async () => {
    if (!canEditSettings || !company) return;
    setIsSaving(true);
    
    try {
        const companyRef = doc(firestore, 'companies', company.id);
        await updateDoc(companyRef, {
            name: companyName,
            defaultCurrency: defaultCurrency,
        });
        toast({
            title: "Settings Saved",
            description: "Company information has been updated.",
        });
    } catch (error) {
        console.error("Error saving settings:", error);
        toast({
            variant: "destructive",
            title: "Error",
            description: "Could not save company settings.",
        });
    } finally {
        setIsSaving(false);
    }
  };
  
  const isLoading = isUserLoading || isCompanyLoading;

  if (!canEditSettings && !isLoading) {
    return (
        <div className="text-center py-10">
          <h1 className="text-2xl font-bold">Access Denied</h1>
          <p className="text-muted-foreground">You must be an admin to view this page.</p>
        </div>
      );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">Manage your company settings and information.</p>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle>Company Profile</CardTitle>
          <CardDescription>Update your company's information.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {isLoading ? (
            <div className="flex justify-center items-center h-24">
              <Loader2 className="w-8 h-8 animate-spin text-primary"/>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <Label htmlFor="company-name">Company Name</Label>
                <Input 
                  id="company-name" 
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  disabled={!canEditSettings}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="currency">Default Currency</Label>
                <Input 
                  id="currency" 
                  value={defaultCurrency}
                  onChange={(e) => setDefaultCurrency(e.target.value)}
                  disabled={!canEditSettings}
                />
              </div>
            </>
          )}
        </CardContent>
      </Card>
      
      {canEditSettings && (
        <div className="flex justify-end">
            <Button onClick={handleSaveChanges} disabled={isSaving || isLoading}>
            {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Changes
            </Button>
        </div>
      )}
    </div>
  );
}
