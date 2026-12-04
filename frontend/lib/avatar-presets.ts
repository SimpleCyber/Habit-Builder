export interface AvatarPreset {
  id: string;
  label: string;
  url: string;
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  { id: "arjun", label: "Arjun", url: "/avatars/avatar-01.svg" },
  { id: "priya", label: "Priya", url: "/avatars/avatar-02.svg" },
  { id: "amara", label: "Amara", url: "/avatars/avatar-03.svg" },
  { id: "chidi", label: "Chidi", url: "/avatars/avatar-04.svg" },
  { id: "kenji", label: "Kenji", url: "/avatars/avatar-05.svg" },
  { id: "yuki", label: "Yuki", url: "/avatars/avatar-06.svg" },
  { id: "tyler", label: "Tyler", url: "/avatars/avatar-07.svg" },
  { id: "chloe", label: "Chloe", url: "/avatars/avatar-08.svg" },
  { id: "joe", label: "Grandpa Joe", url: "/avatars/avatar-09.svg" },
  { id: "mei", label: "Nana Mei", url: "/avatars/avatar-10.svg" },
  { id: "sammy", label: "Sammy", url: "/avatars/avatar-11.svg" },
  { id: "zuri", label: "Zuri", url: "/avatars/avatar-12.svg" },
  { id: "goofy", label: "Goofy", url: "/avatars/avatar-13.svg" },
  { id: "cool", label: "Cool", url: "/avatars/avatar-14.svg" },
  { id: "party", label: "Starry", url: "/avatars/avatar-15.svg" },
];

/**
 * Returns a deterministic default SVG avatar for a given user ID or seed.
 */
export function getDefaultAvatar(seed?: string | null): string {
  if (!seed) return AVATAR_PRESETS[0].url;
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_PRESETS[hash % AVATAR_PRESETS.length].url;
}

/**
 * Replaces empty or Google-hosted default profile URLs with a deterministic
 * HabitX SVG avatar so users get our custom illustrated avatars by default.
 */
export function resolveAvatarUrl(
  photoURL?: string | null,
  seed?: string | null,
): string {
  if (!photoURL) return getDefaultAvatar(seed);
  if (photoURL.includes("googleusercontent.com")) {
    return getDefaultAvatar(seed);
  }
  return photoURL;
}
