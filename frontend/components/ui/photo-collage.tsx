"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export function optimizeImageUrl(url: string, width = 800): string {
  if (!url) return url;
  if (url.includes("res.cloudinary.com") && url.includes("/upload/")) {
    return url.replace("/upload/", `/upload/f_auto,q_auto:good,w_${width}/`);
  }
  return url;
}

export function getEntryPhotos(entry?: {
  photo?: string | null;
  photos?: string[] | null;
}): string[] {
  if (!entry) return [];
  if (Array.isArray(entry.photos) && entry.photos.length > 0) {
    return entry.photos.filter(Boolean).slice(0, 3);
  }
  if (entry.photo) {
    return [entry.photo];
  }
  return [];
}

interface CollageImageProps {
  src: string;
  alt: string;
  width?: number;
  className?: string;
  onClick?: (e: React.MouseEvent) => void;
}

function CollageImage({
  src,
  alt,
  width = 800,
  className,
  onClick,
}: CollageImageProps) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div
      className={cn(
        "relative overflow-hidden bg-muted/40 cursor-pointer group",
        className,
      )}
      onClick={onClick}
    >
      {!loaded && <div className="absolute inset-0 bg-muted animate-pulse" />}
      <img
        src={optimizeImageUrl(src, width)}
        alt={alt}
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        className={cn(
          "w-full h-full object-cover transition-all duration-300 group-hover:scale-[1.02]",
          loaded ? "opacity-100" : "opacity-0",
        )}
      />
    </div>
  );
}

interface PhotoCollageProps {
  photos: string[];
  compact?: boolean;
  enableLightbox?: boolean;
  className?: string;
}

/**
 * Displays 1, 2, or 3 images in a responsive social-media collage:
 * - 1 image: standard rounded attachment
 * - 2 images: equal 2-column side-by-side grid
 * - 3 images: 1 large featured slot on the left + 2 stacked small slots on the right
 */
export function PhotoCollage({
  photos,
  compact = false,
  enableLightbox = true,
  className,
}: PhotoCollageProps) {
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const items = photos.filter(Boolean).slice(0, 3);

  if (items.length === 0) return null;

  const openLightbox = enableLightbox
    ? (e: React.MouseEvent, src: string) => {
        e.stopPropagation();
        setLightboxSrc(src);
      }
    : undefined;

  return (
    <>
      {items.length === 1 && (
        <div
          className={cn(
            "relative overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-700",
            compact ? "h-36 w-full" : "max-h-[400px] w-full",
            className,
          )}
        >
          <CollageImage
            src={items[0]}
            alt="Post attachment"
            width={compact ? 540 : 800}
            className={compact ? "h-36 w-full" : "h-64 sm:h-80 w-full"}
            onClick={openLightbox ? (e) => openLightbox(e, items[0]) : undefined}
          />
        </div>
      )}

      {items.length === 2 && (
        <div
          className={cn(
            "grid grid-cols-2 gap-1.5 overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-700",
            compact ? "h-36" : "h-56 sm:h-64",
            className,
          )}
        >
          {items.map((src, idx) => (
            <CollageImage
              key={`${src}-${idx}`}
              src={src}
              alt={`Attachment ${idx + 1}`}
              width={compact ? 400 : 600}
              className="w-full h-full"
              onClick={openLightbox ? (e) => openLightbox(e, src) : undefined}
            />
          ))}
        </div>
      )}

      {items.length >= 3 && (
        <div
          className={cn(
            "grid grid-cols-3 grid-rows-2 gap-1.5 overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-700",
            compact ? "h-44" : "h-64 sm:h-80",
            className,
          )}
        >
          {/* Big primary slot */}
          <CollageImage
            src={items[0]}
            alt="Attachment 1"
            className="col-span-2 row-span-2 w-full h-full"
            onClick={openLightbox ? (e) => openLightbox(e, items[0]) : undefined}
          />
          {/* Small top-right slot */}
          <CollageImage
            src={items[1]}
            alt="Attachment 2"
            className="col-span-1 row-span-1 w-full h-full"
            onClick={openLightbox ? (e) => openLightbox(e, items[1]) : undefined}
          />
          {/* Small bottom-right slot */}
          <CollageImage
            src={items[2]}
            alt="Attachment 3"
            className="col-span-1 row-span-1 w-full h-full"
            onClick={openLightbox ? (e) => openLightbox(e, items[2]) : undefined}
          />
        </div>
      )}

      {/* Lightbox preview */}
      {lightboxSrc && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            e.stopPropagation();
            setLightboxSrc(null);
          }}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxSrc(null);
            }}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
            title="Close"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={lightboxSrc}
            alt="Full preview"
            className="max-w-full max-h-[90vh] rounded-xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}
