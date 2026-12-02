"use client";

import Link from "next/link";
import Image from "next/image";
import { User } from "@prisma/client";
import { useSignOut } from "@/hooks/use-sign-out";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ThemeToggle } from "./theme-toggle";
import { LogOut, Settings, User as UserIcon, Shield } from "lucide-react";
import { toast } from "sonner";
import { PremiumBadge } from "@/components/plan-badge";

interface HeaderProps {
  user: Pick<User, "id" | "username" | "email" | "avatarUrl" | "role">;
  isPremium?: boolean;
}

export function Header({ user, isPremium = false }: HeaderProps) {
  const signOut = useSignOut();

  const handleSignOut = async () => {
    if (await signOut()) {
      toast.success("Signed out successfully");
    }
  };

  const initials = user.username
    ? user.username.slice(0, 2).toUpperCase()
    : user.email?.slice(0, 2).toUpperCase() || "U";

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex h-14 items-center px-4">
        {/* Logo */}
        <div className="flex items-center gap-2 md:mr-6">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 font-bold text-xl"
          >
            <Image
              src="/icons/icon-192x192.png"
              alt="ViewDex"
              width={28}
              height={28}
              className="rounded-md"
              priority
            />
            <span className="hidden sm:inline">
              <span className="text-primary">View</span>Dex
            </span>
          </Link>
          {isPremium && (
            <Link href="/dashboard/settings" aria-label="Premium plan">
              <PremiumBadge className="px-2 py-0.5 text-xs" />
            </Link>
          )}
        </div>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Right side actions */}
        <div className="flex items-center gap-2">
          <ThemeToggle />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-9 w-9 rounded-full">
                <Avatar className="h-9 w-9">
                  <AvatarImage src={user.avatarUrl || undefined} alt={user.username} />
                  <AvatarFallback>{initials}</AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="flex items-center gap-2 text-sm font-medium leading-none">
                    @{user.username}
                    {isPremium && <PremiumBadge className="px-1.5 py-0 text-[10px]" />}
                  </p>
                  <p className="text-xs leading-none text-muted-foreground">
                    {user.email}
                  </p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/dashboard" className="cursor-pointer">
                  <UserIcon className="mr-2 h-4 w-4" />
                  Dashboard
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/dashboard/settings" className="cursor-pointer">
                  <Settings className="mr-2 h-4 w-4" />
                  Settings
                </Link>
              </DropdownMenuItem>
              {user.role === "ADMIN" && (
                <DropdownMenuItem asChild>
                  <Link href="/admin" className="cursor-pointer">
                    <Shield className="mr-2 h-4 w-4" />
                    Admin
                  </Link>
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="cursor-pointer text-destructive focus:text-destructive"
                onClick={handleSignOut}
              >
                <LogOut className="mr-2 h-4 w-4" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
