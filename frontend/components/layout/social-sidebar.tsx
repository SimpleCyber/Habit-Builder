"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Users,
  UserPlus,
  User,
  LogOut,
  Mail,
  Settings,
  Plus,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/hooks/use-auth";
import { useTasksContext } from "@/hooks/use-tasks-context";
import { resolveAvatarUrl } from "@/lib/avatar-presets";
import { auth } from "@/lib/firebase";
import { signOut } from "firebase/auth";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const NAV_ITEMS = [
  { label: "Home", href: "/home", icon: Home },
  { label: "Community", href: "/community", icon: Users },
  { label: "Messages", href: "/messages", icon: Mail },
  { label: "Friends", href: "/friends", icon: UserPlus },
  { label: "Settings", href: "/settings", icon: Settings },
];

interface SocialSidebarProps {
  onAddClick?: () => void;
}

export function SocialSidebar({ onAddClick }: SocialSidebarProps) {
  const pathname = usePathname() || "/";
  const { user, profile } = useAuth();
  const { remainingTaskSlots } = useTasksContext();

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  const isForcedCollapsed = pathname === "/messages";
  const showAddButton =
    Boolean(onAddClick) &&
    pathname === "/home" &&
    remainingTaskSlots > 0;
  const displayName = profile?.name || user?.displayName || "User";
  const handle =
    profile?.username ||
    user?.displayName?.toLowerCase().replace(/\s+/g, "") ||
    "user";
  const isProfileActive =
    pathname === "/profile" ||
    (Boolean(profile?.username) && pathname === `/${profile.username}`);

  return (
    <aside
      className={cn(
        "sticky top-0 h-screen flex-col justify-between border-r border-zinc-200 dark:border-zinc-800 px-2 xl:px-3 py-4 hidden md:flex transition-all duration-300 shrink-0",
        isForcedCollapsed ? "w-[76px]" : "w-[76px] xl:w-[240px] 2xl:w-[260px]",
      )}
    >
      <div className="space-y-4">
        <div
          className={cn(
            "py-2 flex items-center",
            isForcedCollapsed
              ? "justify-center px-0"
              : "justify-center xl:justify-start xl:px-3",
          )}
        >
          <Link href="/home" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-green-500 flex items-center justify-center shrink-0 shadow-sm">
              <span className="text-black font-black text-lg">H</span>
            </div>
            {!isForcedCollapsed && (
              <span className="hidden xl:inline text-xl font-bold tracking-tight">
                HabitX
              </span>
            )}
          </Link>
        </div>

        {/* Nav Items */}
        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/home"
                ? pathname === "/home"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-4 py-3 rounded-full text-lg font-medium transition-colors duration-200",
                  isForcedCollapsed
                    ? "justify-center px-0"
                    : "justify-center xl:justify-start px-0 xl:px-4",
                  isActive
                    ? "font-bold text-foreground bg-zinc-100/80 dark:bg-zinc-800/70"
                    : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800",
                )}
                title={item.label}
              >
                <item.icon
                  className={cn("w-6 h-6 shrink-0", isActive && "stroke-[2.5px]")}
                />
                {!isForcedCollapsed && (
                  <span className="hidden xl:inline">{item.label}</span>
                )}
              </Link>
            );
          })}

          <Link
            href="/profile"
            className={cn(
              "flex items-center gap-4 py-3 rounded-full text-lg font-medium transition-colors duration-200",
              isForcedCollapsed
                ? "justify-center px-0"
                : "justify-center xl:justify-start px-0 xl:px-4",
              isProfileActive
                ? "font-bold text-foreground bg-zinc-100/80 dark:bg-zinc-800/70"
                : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800",
            )}
            title="Profile"
          >
            <User
              className={cn("w-6 h-6 shrink-0", isProfileActive && "stroke-[2.5px]")}
            />
            {!isForcedCollapsed && (
              <span className="hidden xl:inline">Profile</span>
            )}
          </Link>
        </nav>

        {/* Primary New Habit CTA (hidden on /community or when limit reached) */}
        {showAddButton && (
          <div className="pt-2">
            <button
              onClick={onAddClick}
              title="New Habit"
              className={cn(
                "flex items-center justify-center gap-2 bg-primary text-primary-foreground font-semibold rounded-full shadow-md hover:opacity-90 active:scale-95 transition-all",
                isForcedCollapsed
                  ? "w-11 h-11 mx-auto"
                  : "w-11 h-11 mx-auto xl:w-full xl:h-11 xl:px-5",
              )}
            >
              <Plus className="w-5 h-5 stroke-[2.5px] shrink-0" />
              {!isForcedCollapsed && (
                <span className="hidden xl:inline text-sm">New Habit</span>
              )}
            </button>
          </div>
        )}
      </div>

      {/* User Profile Footer */}
      {user && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <div
              className={cn(
                "flex items-center gap-3 overflow-hidden p-2 xl:p-3 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer transition-colors mt-auto mb-2",
                isForcedCollapsed
                  ? "justify-center p-0 w-11 h-11 mx-auto"
                  : "justify-center xl:justify-between",
              )}
            >
              <div className="flex items-center gap-3 overflow-hidden">
                <Avatar className="w-9 h-9 shrink-0">
                  <AvatarImage
                    src={resolveAvatarUrl(
                      profile?.photoURL || user.photoURL,
                      user.uid,
                    )}
                  />
                  <AvatarFallback>{displayName[0]?.toUpperCase()}</AvatarFallback>
                </Avatar>
                {!isForcedCollapsed && (
                  <div className="hidden xl:flex flex-col min-w-0 text-left">
                    <span className="font-bold text-sm truncate">
                      {displayName}
                    </span>
                    <span className="text-zinc-500 text-xs truncate">
                      @{handle}
                    </span>
                  </div>
                )}
              </div>
              {!isForcedCollapsed && (
                <div className="hidden xl:block text-zinc-500 text-xs">•••</div>
              )}
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuItem
              className="font-bold text-red-500 cursor-pointer"
              onClick={handleSignOut}
            >
              <LogOut className="w-4 h-4 mr-2" />
              Log out @{handle}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </aside>
  );
}
