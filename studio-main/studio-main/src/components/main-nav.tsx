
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

import { useAuth } from "@/lib/auth-context"
import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/components/ui/sidebar"

export function MainNav() {
  const pathname = usePathname()
  const { user, isLoading } = useAuth();

  const menuItems = [
    {
      href: "/dashboard",
      label: "Dashboard",
      icon: LayoutDashboard,
      roles: ["admin", "manager", "finance", "director", "employee"],
    },
    {
      href: "/dashboard/expenses",
      label: "Expenses",
      icon: Receipt,
      roles: ["admin", "manager", "finance", "director", "employee"],
    },
    {
      href: "/dashboard/approvals",
      label: "Approvals",
      icon: BadgeCheck,
      roles: ["admin", "manager", "finance", "director"],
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

  if (isLoading || !user) {
    return (
      <SidebarMenu>
        {[...Array(5)].map((_, i) => (
          <SidebarMenuItem key={i}>
             <div className="h-8 w-full rounded-md bg-sidebar-accent/50 animate-pulse mx-2" />
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    )
  }

  const isLinkActive = (href: string) => {
    // Exact match for dashboard
    if (href === "/dashboard") {
      return pathname === href;
    }
    // Starts with for others
    return pathname.startsWith(href);
  };

  return (
    <SidebarMenu>
      {menuItems.map((item) =>
        user && item.roles.includes(user.role) ? (
          <SidebarMenuItem key={item.label}>
            <SidebarMenuButton
              asChild
              isActive={isLinkActive(item.href)}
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
