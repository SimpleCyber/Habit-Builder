"use client";

import { useRef, useState } from "react";
import { Pencil, Check, X, Upload, Camera, Loader2 } from "lucide-react";
import type { TaskHistoryEntry } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PhotoCollage, getEntryPhotos } from "@/components/ui/photo-collage";
import { toast } from "sonner";

const MAX_PHOTOS = 3;

interface EditImageItem {
  preview: string;
  existingUrl?: string;
  file?: File;
}

interface HistoryListProps {
  history: TaskHistoryEntry[];
  fullHeight?: boolean;
  onEditEntry?: (
    entryId: string,
    newText: string,
    keptUrls: string[],
    newFiles: File[],
  ) => Promise<void>;
}

export function HistoryList({
  history,
  fullHeight = false,
  onEditEntry,
}: HistoryListProps) {
  const [displayCount, setDisplayCount] = useState(10);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [editImages, setEditImages] = useState<EditImageItem[]>([]);
  const [saving, setSaving] = useState(false);

  const uploadRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  if (history.length === 0) {
    return (
      <p className="text-gray-500 dark:text-gray-400 text-center py-4">
        No history yet. Start checking in!
      </p>
    );
  }

  const sortedHistory = [...history].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );
  const displayedHistory = sortedHistory.slice(0, displayCount);
  const hasMore = displayCount < sortedHistory.length;

  const startEdit = (entry: TaskHistoryEntry) => {
    setEditingId(entry.id);
    setEditText(entry.text || "");
    setEditImages(
      getEntryPhotos(entry).map((url) => ({ preview: url, existingUrl: url })),
    );
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditText("");
    setEditImages([]);
  };

  const handleFilesSelect = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const remainingSlots = MAX_PHOTOS - editImages.length;
    if (remainingSlots <= 0) {
      toast.error(`Maximum ${MAX_PHOTOS} images allowed`);
      return;
    }

    const files = Array.from(fileList).slice(0, remainingSlots);
    if (fileList.length > remainingSlots) {
      toast.warning(`Only ${MAX_PHOTOS} images max — extra files were skipped.`);
    }

    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        setEditImages((prev) =>
          prev.length >= MAX_PHOTOS
            ? prev
            : [...prev, { preview: reader.result as string, file }],
        );
      };
      reader.readAsDataURL(file);
    });

    if (uploadRef.current) uploadRef.current.value = "";
    if (cameraRef.current) cameraRef.current.value = "";
  };

  const removeEditImage = (idx: number) => {
    setEditImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async (entryId: string) => {
    if (!onEditEntry || !editText.trim() || saving) return;
    setSaving(true);
    try {
      const keptUrls = editImages
        .map((img) => img.existingUrl)
        .filter((u): u is string => Boolean(u));
      const newFiles = editImages
        .map((img) => img.file)
        .filter((f): f is File => Boolean(f));
      await onEditEntry(entryId, editText.trim(), keptUrls, newFiles);
      cancelEdit();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-3">
      <div
        className={
          fullHeight
            ? "space-y-3"
            : "space-y-3 max-h-96 overflow-y-auto pr-1"
        }
      >
        {displayedHistory.map((entry, index) => {
          const date = new Date(entry.date);
          const dateStr = date.toLocaleDateString();
          const timeStr = date.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          });
          const dayStr = date.toLocaleDateString("en-US", { weekday: "short" });
          const isEditing = editingId === entry.id;
          const entryPhotos = getEntryPhotos(entry);

          return (
            <div
              key={entry.id || index}
              className="bg-white dark:bg-zinc-800/70 p-3 rounded-xl border border-gray-200 dark:border-zinc-700"
            >
              {isEditing ? (
                <div className="space-y-2.5">
                  <Textarea
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    maxLength={280}
                    className="min-h-[80px] text-sm"
                  />

                  {editImages.length > 0 && (
                    <div className="grid grid-cols-3 gap-2">
                      {editImages.map((img, idx) => (
                        <div
                          key={`${img.preview.slice(0, 24)}-${idx}`}
                          className="relative rounded-lg overflow-hidden border border-border h-20"
                        >
                          <img
                            src={img.preview}
                            alt={`Edit preview ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => removeEditImage(idx)}
                            className="absolute top-1 right-1 p-0.5 rounded-full bg-black/70 text-white hover:bg-black"
                            title="Remove photo"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <input
                    ref={uploadRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => handleFilesSelect(e.target.files)}
                  />
                  <input
                    ref={cameraRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => handleFilesSelect(e.target.files)}
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={editImages.length >= MAX_PHOTOS}
                        onClick={() => uploadRef.current?.click()}
                        className="h-8 text-xs gap-1.5"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        Upload ({editImages.length}/{MAX_PHOTOS})
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={editImages.length >= MAX_PHOTOS}
                        onClick={() => cameraRef.current?.click()}
                        className="h-8 text-xs gap-1.5"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        Camera
                      </Button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={cancelEdit}
                        disabled={saving}
                        className="h-8 text-xs"
                      >
                        <X className="w-3.5 h-3.5 mr-1" />
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleSave(entry.id)}
                        disabled={saving || !editText.trim()}
                        className="h-8 text-xs"
                      >
                        {saving ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" />
                        ) : (
                          <Check className="w-3.5 h-3.5 mr-1" />
                        )}
                        Save
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex justify-between items-start gap-2 mb-2">
                    <p className="text-sm font-medium text-gray-900 dark:text-white flex-1 whitespace-pre-wrap">
                      {entry.text}
                    </p>
                    <div className="flex items-start gap-2 shrink-0">
                      <div className="text-xs text-gray-500 dark:text-gray-400 text-right">
                        <div>{dateStr}</div>
                        <div>
                          {dayStr} {timeStr}
                        </div>
                      </div>
                      {onEditEntry && entry.id && (
                        <button
                          type="button"
                          onClick={() => startEdit(entry)}
                          className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                          title="Edit post"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  {entryPhotos.length > 0 && (
                    <PhotoCollage photos={entryPhotos} compact className="mt-2" />
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>

      {hasMore && (
        <Button
          onClick={() => setDisplayCount((prev) => prev + 10)}
          variant="outline"
          className="w-full bg-transparent"
        >
          Load More
        </Button>
      )}
    </div>
  );
}
