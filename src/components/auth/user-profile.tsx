"use client";

import { useAuth } from "@/contexts/auth-context";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { LogOut, Settings, User } from "lucide-react";
import Link from "next/link";

interface UserProfileProps {
  showName?: boolean;
}

export function UserProfile({ showName = false }: UserProfileProps) {
  const { user, logout } = useAuth();

  if (!user) return null;

  const initials = user.user
    ? user.user.substring(0, 2).toUpperCase()
    : "??";

  return (
    <div className="flex items-center gap-3">
      {showName && (
        <div className="flex flex-col items-end mr-1">
          <span className="text-sm font-semibold leading-none">{user.user}</span>
          <span className="text-[10px] text-muted-foreground mt-1 uppercase tracking-wider font-bold">
            Member
          </span>
        </div>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="relative h-9 w-9 rounded-full p-0 overflow-hidden hover:bg-transparent">
            <Avatar className="h-9 w-9 border border-foreground/10 transition-transform hover:scale-105">
              {user.user ? (
                <AvatarImage src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user.user}`} alt={user.user} />
              ) : null}
              <AvatarFallback className="bg-primary/10 text-primary font-bold">{initials}</AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-56" align="end" forceMount>
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col space-y-1">
              <p className="text-sm font-medium leading-none">{user.user}</p>
              <p className="text-xs leading-none text-muted-foreground">
                {user.email || "User Profile"}
              </p>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link href="/settings" className="cursor-pointer w-full flex items-center">
              <User className="mr-2 h-4 w-4" />
              <span>Profile</span>
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/settings" className="cursor-pointer w-full flex items-center">
              <Settings className="mr-2 h-4 w-4" />
              <span>Settings</span>
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-destructive focus:text-destructive cursor-pointer"
            onClick={() => logout()}
          >
            <LogOut className="mr-2 h-4 w-4" />
            <span>Log out</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
