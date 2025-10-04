
"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  Receipt,
  Users,
  Settings,
  BadgeCheck,
} from "lucide-react"

import { useFirestore, useUser, useMemoFirebase } from "@/firebase"
import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/components/ui/sidebar"
import { doc } from "firebase/firestore"
import { User as UserType } from "@/lib/types"
import { useDoc } from "@/firebase/firestore/use-doc"

export function MainNav() {
  const pathname = usePathname()
  const { user } = useUser()
  const firestore = useFirestore()

  const userDocRef = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return doc(firestore, "users", user.uid);
  }, [user, firestore]);

  const { data: currentUser, isLoading: isUserLoading } = useDoc<UserType>(userDocRef);

  const menuItems = [
    {
      href: "/dashboard",
      label: "Dashboard",
      icon: LayoutDashboard,
      roles: ["admin", "manager", "employee"],
    },
    {
      href: "/dashboard/expenses",
      label: "Expenses",
      icon: Receipt,
      roles: ["admin", "manager", "employee"],
    },
    {
      href: "/dashboard/approvals",
      label: "Approvals",
      icon: BadgeCheck,
      roles: ["admin", "manager"],
    },
    {
      href: "/dashboard/users",
      label: "Users",
      icon: Users,
      roles: ["admin"],
    },
    {
      href: "/dashboard/settings",
      label: "Settings",
      icon: Settings,
      roles: ["admin"],
    },
  ]

  if (isUserLoading || !currentUser) {
    return (
      <SidebarMenu>
        {[...Array(5)].map((_, i) => (
          <SidebarMenuItem key={i} className="px-2">
             <div className="h-8 w-full rounded-md bg-sidebar-accent/50 animate-pulse" />
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    )
  }

  return (
    <SidebarMenu>
      {menuItems.map((item) =>
        item.roles.includes(currentUser.role) ? (
          <SidebarMenuItem key={item.label}>
            <SidebarMenuButton
              asChild
              isActive={pathname.startsWith(item.href)}
              tooltip={item.label}
            >
              <Link href={item.href}>
                <item.icon />
                <span>{item.label}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ) : null
      )}
    </SidebarMenu>
  )
}
