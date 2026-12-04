"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Github,
  Twitter,
  Linkedin,
  Instagram,
  Youtube,
  MessageSquare,
  Globe,
  MapPin,
  User,
  ArrowLeft,
  Loader,
  Moon,
  Sun,
  Monitor,
  Palette,
  Camera,
  ExternalLink,
  Check,
  Sparkles,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { compressImage } from "@/lib/image-utils";
import { useTheme } from "next-themes";
import { saveUserData, getUserProfile } from "@/lib/firebase-db";
import { useFlejet } from "@/hooks/use-flejet";
import { AVATAR_PRESETS, resolveAvatarUrl } from "@/lib/avatar-presets";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

const SOCIAL_PLATFORMS = [
  { id: "github", label: "GitHub", icon: Github },
  { id: "twitter", label: "Twitter", icon: Twitter },
  { id: "linkedin", label: "LinkedIn", icon: Linkedin },
  { id: "instagram", label: "Instagram", icon: Instagram },
  { id: "youtube", label: "YouTube", icon: Youtube },
  { id: "discord", label: "Discord", icon: MessageSquare },
  { id: "website", label: "Website", icon: Globe },
];

export default function SettingsPage() {
  const { user, profile: authProfile, loading: authLoading } = useAuth();
  const { theme, setTheme } = useTheme();
  const {
    flejetInfo,
    isFlejetLoading,
    disconnectFlejet,
    userData: flejetUserData,
  } = useFlejet();
  const router = useRouter();

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [photoURL, setPhotoURL] = useState("");
  const [socialLinks, setSocialLinks] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Instant hydration from authProfile / localStorage so Settings opens in 0ms
  useEffect(() => {
    const applyProfile = (p: any) => {
      if (!p) return;
      setName(p.name || "");
      setUsername(p.username || "");
      setBio(p.bio || "");
      setLocation(p.location || "");
      setPhotoURL(p.photoURL || "");
      setSocialLinks(p.socialLinks || {});
      setLoading(false);
    };

    if (authProfile) {
      applyProfile(authProfile);
    } else if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("habitx_cached_profile");
        if (cached) applyProfile(JSON.parse(cached));
      } catch {}
    }
  }, [authProfile]);

  useEffect(() => {
    async function load() {
      if (!user) return;
      try {
        const profile = await getUserProfile(user.uid);
        if (profile) {
          setName(profile.name || "");
          setUsername(profile.username || "");
          setBio(profile.bio || "");
          setLocation(profile.location || "");
          setPhotoURL(profile.photoURL || "");
          setSocialLinks(profile.socialLinks || {});
          try {
            localStorage.setItem("habitx_cached_profile", JSON.stringify(profile));
          } catch {}
        }
      } catch (err) {
        console.error(err);
        toast.error("Failed to load profile");
      } finally {
        setLoading(false);
      }
    }

    if (!authLoading) {
      if (!user) {
        router.push("/");
      } else {
        load();
      }
    }
  }, [user, authLoading, router]);

  const handleSocialChange = (platform: string, value: string) => {
    setSocialLinks((prev) => ({ ...prev, [platform]: value }));
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsSubmitting(true);
    try {
      const compressedBase64 = await compressImage(file);
      const res = await fetch("/api/cloudinary/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: compressedBase64 }),
      });

      if (!res.ok) throw new Error("Upload failed");
      const data = await res.json();
      setPhotoURL(data.url);
      toast.success("Image uploaded!");
    } catch (err) {
      console.error(err);
      toast.error("Failed to upload image");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSave = async () => {
    if (!user) return;
    setIsSubmitting(true);
    try {
      const finalPhoto = resolveAvatarUrl(photoURL, user.uid);
      await saveUserData(user.uid, {
        name,
        bio,
        location,
        photoURL: finalPhoto,
        socialLinks,
      });
      setPhotoURL(finalPhoto);
      try {
        const cached = localStorage.getItem("habitx_cached_profile");
        const prev = cached ? JSON.parse(cached) : {};
        localStorage.setItem(
          "habitx_cached_profile",
          JSON.stringify({
            ...prev,
            name,
            bio,
            location,
            photoURL: finalPhoto,
            socialLinks,
          }),
        );
      } catch {}
      toast.success("Profile updated!");
      router.back();
    } catch (error: any) {
      toast.error("Failed to update profile");
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const displayAvatar = resolveAvatarUrl(photoURL, user?.uid);

  if (authLoading && loading) {
    return (
      <div className="divide-y divide-zinc-200 dark:divide-zinc-800 animate-pulse">
        <div className="p-5 h-16 bg-muted/30" />
        <div className="p-6 h-48 bg-muted/20" />
        <div className="p-6 h-56 bg-muted/20" />
        <div className="p-6 h-44 bg-muted/20" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-28 md:pb-12">
      {/* Sticky Header (matches Community / Friends / Messages) */}
      <div className="sticky top-0 z-20 bg-white/85 dark:bg-black/85 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800 px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.back()}
            className="md:hidden shrink-0 rounded-full"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight truncate">
              Settings
            </h1>
            <p className="text-xs text-muted-foreground hidden sm:block">
              Profile, avatar, appearance &amp; integrations
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href={username ? `/${username}` : "/profile"}
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border border-zinc-200 dark:border-zinc-800 hover:bg-secondary/60 transition-colors"
          >
            <span>Profile</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <Button
            size="sm"
            onClick={handleSave}
            disabled={isSubmitting}
            className="rounded-full px-5 font-bold"
          >
            {isSubmitting ? (
              <Loader className="w-4 h-4 animate-spin" />
            ) : (
              "Save"
            )}
          </Button>
        </div>
      </div>

      {/* Flat Feed-Style Sections (matches rest of HabitX UI) */}
      <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
        {/* 1. Avatar & Identity Section */}
        <section className="p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-4">
            <div className="relative group shrink-0">
              <Avatar className="w-20 h-20 rounded-full border-2 border-zinc-200 dark:border-zinc-800">
                <AvatarImage src={displayAvatar} className="object-cover" />
                <AvatarFallback className="text-xl font-bold bg-muted">
                  {(name?.[0] || user?.email?.[0] || "U").toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute inset-0 bg-black/45 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                title="Upload custom photo"
              >
                <Camera className="w-5 h-5" />
              </button>
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept="image/*"
                onChange={handleImageChange}
              />
            </div>

            <div className="min-w-0 flex-1">
              <p className="font-bold text-base truncate">
                {name || "HabitX Builder"}
              </p>
              <p className="text-xs text-muted-foreground truncate mb-2">
                {username ? `@${username}` : user?.email}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                className="h-8 rounded-full text-xs gap-1.5"
              >
                <Camera className="w-3.5 h-3.5" />
                Upload Custom Photo
              </Button>
            </div>
          </div>

          {/* 15 Character & Emoji Avatar Picker */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              <span>Choose a Default Avatar</span>
            </div>
            <div className="grid grid-cols-5 sm:grid-cols-8 gap-2.5">
              {AVATAR_PRESETS.map((preset) => {
                const isSelected = displayAvatar === preset.url;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setPhotoURL(preset.url)}
                    title={preset.label}
                    className={`relative rounded-full p-0.5 transition-all hover:scale-105 ${
                      isSelected
                        ? "ring-2 ring-primary ring-offset-2 ring-offset-background"
                        : "opacity-85 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={preset.url}
                      alt={preset.label}
                      className="w-12 h-12 rounded-full object-cover mx-auto"
                    />
                    {isSelected && (
                      <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow">
                        <Check className="w-2.5 h-2.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 2. Basic Info */}
        <section className="p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-bold flex items-center gap-2">
            <User className="w-4 h-4 text-muted-foreground" /> Basic Info
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Name
              </label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your Name"
                className="rounded-xl bg-secondary/40 border-zinc-200 dark:border-zinc-800"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Location
              </label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="City, Country"
                  className="pl-9 rounded-xl bg-secondary/40 border-zinc-200 dark:border-zinc-800"
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Bio
            </label>
            <Textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell the world about your habits..."
              className="h-24 resize-none rounded-xl bg-secondary/40 border-zinc-200 dark:border-zinc-800"
            />
            <p className="text-[11px] text-muted-foreground text-right">
              {bio.length} characters
            </p>
          </div>
        </section>

        {/* 3. Flejet Integration (Mobile & Desktop) */}
        <section className="p-5 sm:p-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold flex items-center gap-2">
              <Twitter className="w-4 h-4 text-primary" /> Flejet (Post to X)
            </h2>
            {flejetUserData?.flejetConfig && (
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500">
                Connected
              </span>
            )}
          </div>

          {flejetUserData?.flejetConfig ? (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Your Flejet workspace is linked. Schedule daily habit wins
                directly to X from your check-ins.
              </p>
              {flejetInfo?.status?.credits !== undefined && (
                <div className="text-xs font-semibold text-primary">
                  Available Credits: {flejetInfo.status.credits}
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <Link
                  href="https://flejet.in/dashboard/schedule-tweets"
                  target="_blank"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-zinc-200 dark:border-zinc-800 text-xs font-semibold hover:bg-secondary/60 transition-colors"
                >
                  View Calendar <ExternalLink className="w-3.5 h-3.5" />
                </Link>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isFlejetLoading}
                  onClick={async () => {
                    if (
                      !confirm("Are you sure you want to disconnect from Flejet?")
                    )
                      return;
                    try {
                      await disconnectFlejet();
                      toast.success("Disconnected from Flejet");
                    } catch {
                      toast.error("Failed to disconnect");
                    }
                  }}
                  className="rounded-full text-xs text-rose-500 hover:text-rose-600"
                >
                  Disconnect
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                Connect your Flejet workspace to schedule your daily wins to X.
              </p>
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  window.open(
                    "https://flejet.in/integrate/habit-builder",
                    "_blank",
                  )
                }
                className="rounded-full font-bold px-5 shrink-0"
              >
                Connect Flejet
              </Button>
            </div>
          )}
        </section>

        {/* 4. Appearance */}
        <section className="p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-bold flex items-center gap-2">
            <Palette className="w-4 h-4 text-muted-foreground" /> Appearance
          </h2>

          <div className="grid grid-cols-3 gap-3">
            {[
              { id: "light", label: "Light", icon: Sun },
              { id: "dark", label: "Dark", icon: Moon },
              { id: "system", label: "System", icon: Monitor },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTheme(t.id)}
                className={`flex flex-col items-center justify-center p-3.5 rounded-2xl border transition-all gap-1.5 ${
                  theme === t.id
                    ? "border-primary bg-primary/5 text-primary"
                    : "border-zinc-200 dark:border-zinc-800 hover:bg-secondary/40 text-muted-foreground"
                }`}
              >
                <t.icon className="w-5 h-5" />
                <span className="text-xs font-bold">{t.label}</span>
              </button>
            ))}
          </div>
        </section>

        {/* 5. Social Links */}
        <section className="p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-bold flex items-center gap-2">
            <Globe className="w-4 h-4 text-muted-foreground" /> Social Links
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {SOCIAL_PLATFORMS.map((platform) => (
              <div key={platform.id} className="space-y-1.5">
                <label className="text-xs font-medium flex items-center gap-1.5 text-muted-foreground">
                  <platform.icon className="w-3.5 h-3.5" /> {platform.label}
                </label>
                <Input
                  value={socialLinks[platform.id] || ""}
                  onChange={(e) =>
                    handleSocialChange(platform.id, e.target.value)
                  }
                  placeholder="Username or URL"
                  className="h-9 text-sm rounded-xl bg-secondary/40 border-zinc-200 dark:border-zinc-800"
                />
              </div>
            ))}
          </div>
        </section>

        {/* Bottom Save Bar */}
        <section className="p-5 sm:p-6 flex items-center gap-3">
          <Button
            className="flex-1 rounded-full font-bold"
            size="lg"
            onClick={handleSave}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader className="w-4 h-4 mr-2 animate-spin" /> Saving...
              </>
            ) : (
              "Save Changes"
            )}
          </Button>
          <Button
            variant="outline"
            size="lg"
            className="rounded-full"
            onClick={() => router.back()}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
        </section>
      </div>
    </div>
  );
}
