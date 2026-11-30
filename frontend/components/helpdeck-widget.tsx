"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { useAuth } from "@/hooks/use-auth";

const HELPDECK_WEBSITE_ID = "ws_1796047711318_nz75tfh8j";
const HELPDECK_OWNER_ID = "c77uN9hZnAd7NUCxmcspVJxPapm1";
const HELPDECK_ORIGIN = "https://help-deck-gamma.vercel.app";

const HIDDEN_LAUNCHER_EXACT_PATHS = ["/"];
const HIDDEN_LAUNCHER_PREFIXES = [
  "/auth",
  "/login",
  "/sign-in",
  "/sign-up",
  "/admin",
];

interface HelpDeckUser {
  name?: string;
  email?: string;
  userId?: string;
  userHash?: string;
  username?: string;
  [key: string]: unknown;
}

interface HelpDeckSettings {
  draggable?: boolean;
  hideLauncher?: boolean;
  buttonSelector?: string;
  position?: {
    bottom?: string;
    right?: string;
    top?: string;
    left?: string;
  };
}

declare global {
  interface Window {
    HELPDECK_WEBSITE_ID?: string;
    HELPDECK_OWNER_ID?: string;
    HELPDECK_USER?: HelpDeckUser;
    HELPDECK_SETTINGS?: HelpDeckSettings;
    $HelpDeck?: {
      open?: () => void;
      close?: () => void;
      toggle?: () => void;
      updateSettings?: (newSettings: HelpDeckSettings) => void;
    };
  }
}

function isLauncherHiddenPath(pathname: string): boolean {
  if (HIDDEN_LAUNCHER_EXACT_PATHS.includes(pathname)) {
    return true;
  }
  return HIDDEN_LAUNCHER_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

function postUserToIframe(user: HelpDeckUser | null) {
  const iframe = document.getElementById(
    "helpdeck-widget-iframe",
  ) as HTMLIFrameElement | null;
  if (!iframe?.contentWindow) return;

  try {
    iframe.contentWindow.postMessage(
      {
        type: "HELPDECK_SET_USER",
        user,
      },
      HELPDECK_ORIGIN,
    );
  } catch (err) {
    console.error("Failed to sync HelpDeck user to iframe:", err);
  }
}

/**
 * Mounts the HelpDeck support & analytics widget across all routes,
 * hides the chat launcher on landing/auth/admin pages, and syncs
 * authenticated user attributes with server-side HMAC identity verification.
 */
export function HelpDeckWidget() {
  const pathname = usePathname() || "/";
  const { user, profile, loading } = useAuth();
  const [readyToLoad, setReadyToLoad] = useState(false);
  const shouldHideLauncher = isLauncherHiddenPath(pathname);

  // Sync launcher visibility on initial mount and client-side route changes
  useEffect(() => {
    window.HELPDECK_WEBSITE_ID = HELPDECK_WEBSITE_ID;
    window.HELPDECK_OWNER_ID = HELPDECK_OWNER_ID;
    window.HELPDECK_SETTINGS = {
      ...window.HELPDECK_SETTINGS,
      draggable: true,
      hideLauncher: shouldHideLauncher,
      position: { bottom: "16px", right: "16px" },
    };

    window.$HelpDeck?.updateSettings?.({ hideLauncher: shouldHideLauncher });
    if (shouldHideLauncher) {
      window.$HelpDeck?.close?.();
    }
  }, [shouldHideLauncher]);

  // Wait for auth + identity hash before loading widget-loader.js so
  // window.HELPDECK_USER is populated when the widget initializes, and
  // also push updates to the iframe if user/profile changes later.
  useEffect(() => {
    if (loading) return;

    let cancelled = false;

    async function syncUser() {
      if (!user) {
        delete window.HELPDECK_USER;
        postUserToIframe(null);
        if (!cancelled) {
          setReadyToLoad(true);
        }
        return;
      }

      let userHash: string | undefined;
      try {
        const idToken = await user.getIdToken();
        const res = await fetch("/api/helpdeck/identity", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${idToken}`,
          },
        });
        if (res.ok) {
          const data = (await res.json()) as { userHash?: string | null };
          if (data.userHash) {
            userHash = data.userHash;
          }
        }
      } catch (err) {
        console.error("Failed to fetch HelpDeck identity hash:", err);
      }

      if (cancelled) return;

      const displayName =
        profile?.name ||
        profile?.displayName ||
        profile?.username ||
        user.displayName ||
        user.email?.split("@")[0] ||
        "User";

      const helpDeckUser: HelpDeckUser = {
        name: displayName,
        ...(user.email ? { email: user.email } : {}),
        userId: user.uid,
        ...(profile?.username ? { username: profile.username } : {}),
        ...(userHash ? { userHash } : {}),
      };

      window.HELPDECK_USER = helpDeckUser;
      postUserToIframe(helpDeckUser);
      setReadyToLoad(true);
    }

    syncUser();

    return () => {
      cancelled = true;
    };
  }, [user, profile, loading]);

  if (!readyToLoad) {
    return null;
  }

  return (
    <Script id="helpdeck-widget" strategy="afterInteractive">{`
      window.HELPDECK_WEBSITE_ID = "${HELPDECK_WEBSITE_ID}";
      window.HELPDECK_OWNER_ID = "${HELPDECK_OWNER_ID}";
      window.HELPDECK_SETTINGS = Object.assign(
        {
          draggable: true,
          hideLauncher: ${shouldHideLauncher},
          position: { bottom: "16px", right: "16px" }
        },
        window.HELPDECK_SETTINGS || {}
      );
      (function() {
        if (document.querySelector('script[src="${HELPDECK_ORIGIN}/widget-loader.js"]')) return;
        var s = document.createElement("script");
        s.src = "${HELPDECK_ORIGIN}/widget-loader.js";
        s.async = 1;
        document.head.appendChild(s);
      })();
    `}</Script>
  );
}
