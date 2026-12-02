"use client";
import { signOut } from "@/lib/firebase-auth";
import { useRouter, usePathname } from "next/navigation";
import { UserMenu } from "@/components/layout/user-menu";
import Link from "next/link";
import { NewspaperIcon, Plus } from "lucide-react";
import { useTasksContext } from "@/hooks/use-tasks-context";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface HeaderProps {
  onPhotoClick?: () => void;
}

export function Header({ onPhotoClick }: HeaderProps) {
  const router = useRouter();
  const pathname = usePathname() || "/";
  const { remainingTaskSlots } = useTasksContext();
  const showAddIcon = !pathname.startsWith("/community") && remainingTaskSlots > 0;

  const handleAddClick = () => {
    if (pathname === "/home") {
      window.dispatchEvent(new CustomEvent("open-add-task"));
    } else {
      router.push("/home?action=add-task");
    }
  };

  const handleSignOut = async () => {
    await signOut();
    router.push("/");
  };

  const goback = async () => {
    router.back();
  };

  return (
    <header className="w-full sticky top-0 z-10">
      <div className="glass-effect rounded-2xl shadow-xl p-4 mb-4">
        <div className="flex items-center justify-between">
          <Link
            href="/home"
            className="text-2xl font-black tracking-tighter hover:opacity-80 transition-opacity"
          >
            Habitx
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/community"
              className="flex items-center gap-2 p-1.5 rounded-full hover:bg-muted transition-colors"
              title="Community"
            >
              <NewspaperIcon className="w-5 h-5" />
            </Link>
            {showAddIcon && (
              <button
                type="button"
                onClick={handleAddClick}
                className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground shadow-sm hover:opacity-90 active:scale-95 transition-all"
                title="Add Habit"
              >
                <Plus className="w-4 h-4 stroke-[2.5px]" />
              </button>
            )}

            <UserMenu />
          </div>
        </div>
      </div>
    </header>
  );
}
