"use client";

import { usePathname, useRouter } from "next/navigation";
import { MobileNav } from "@/components/layout/mobile-nav";
import React from "react";
import { useAppBadge } from "@/hooks/use-app-badge";
import { cn } from "@/lib/utils";
import { SocialSidebar } from "@/components/layout/social-sidebar";
import { RightSidebar } from "@/components/layout/right-sidebar";

const EXCLUDED_PREFIXES = [
  "/auth",
  "/onboarding",
  "/_next",
  "/api",
  "/admin",
  "/privacy",
  "/terms",
  "/cookies",
  "/accessibility",
  "/flejet",
];

export function ClientLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/";
  const router = useRouter();

  // Badge count management
  useAppBadge();

  // Authenticated app shell routes (excludes landing page, auth, onboarding, legal, admin)
  const isAppShellPage =
    pathname.length > 1 &&
    !EXCLUDED_PREFIXES.some((p) => pathname.startsWith(p)) &&
    !pathname.includes(".");

  const isMessagesPage = pathname === "/messages";
  const isHomePage = pathname === "/home";
  const isSettingsPage = pathname === "/settings";
  const [isChatOpen, setIsChatOpen] = React.useState(false);

  // Listen for custom event from messages page to know if a chat is open
  React.useEffect(() => {
    const handleChatState = (e: CustomEvent) => {
      setIsChatOpen(e.detail.isOpen);
    };
    window.addEventListener("chat-state-change" as any, handleChatState);
    return () =>
      window.removeEventListener("chat-state-change" as any, handleChatState);
  }, []);

  // Reset chat open state when navigating away from messages
  React.useEffect(() => {
    if (!isMessagesPage) {
      setIsChatOpen(false);
    }
  }, [isMessagesPage]);

  const handleAddClick = () => {
    if (isHomePage) {
      window.dispatchEvent(new CustomEvent("open-add-task"));
    } else {
      router.push("/home?action=add-task");
    }
  };

  if (!isAppShellPage) {
    return <main className="min-h-[100dvh] pb-24 md:pb-0">{children}</main>;
  }

  // Hide mobile nav when on messages page AND a chat is open
  const showMobileNav = !(isMessagesPage && isChatOpen);
  const showRightSidebar = !isMessagesPage && !isHomePage && !isSettingsPage;

  return (
    <div className="min-h-screen bg-background text-foreground flex justify-center">
      <div
        className={cn(
          "flex w-full",
          isHomePage ? "max-w-[1680px]" : "max-w-[1440px]",
        )}
      >
        {/* Left Navigation Rail (Tablet compact, Desktop expanded) */}
        <SocialSidebar onAddClick={handleAddClick} />

        {/* Main Content */}
        <main
          className={cn(
            "flex-1 min-w-0 w-full border-x border-zinc-200 dark:border-zinc-800 min-h-screen pb-24 md:pb-0",
            isMessagesPage || isHomePage
              ? "max-w-none"
              : isSettingsPage
                ? "max-w-3xl mx-auto"
                : "max-w-4xl",
          )}
        >
          {children}
        </main>

        {/* Right Sidebar (Desktop xl+) */}
        {showRightSidebar && <RightSidebar />}
      </div>
      {showMobileNav && <MobileNav onAddClick={handleAddClick} />}
    </div>
  );
}
