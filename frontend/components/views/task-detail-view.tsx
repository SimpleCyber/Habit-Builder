"use client";

import { useState, useRef, useEffect } from "react";
import {
  History,
  X,
  EyeOff,
  Share2,
  Settings,
  Twitter,
  Loader2,
  Upload,
  Camera,
} from "lucide-react";
import type { Task, TaskHistoryEntry, UserData } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { compressImage } from "@/lib/image-utils";
import { CalendarView } from "@/components/calendar/calendar-view";
import { HistoryList } from "@/components/history/history-list";
import {
  calculateCalendarStreak,
  calculateStreak,
  normalizeToLocalDateString,
  getTodayString,
} from "@/lib/date-utils";
import { toast } from "sonner";

import {
  addHistoryEntry,
  updateHistoryEntry,
  addToCommunityIndex,
  removeFromCommunityIndex,
  getUserData,
} from "@/lib/firebase-db";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { Header } from "@/components/layout/header";
import { TaskCard } from "@/components/tasks/task-card";
import { PhotoCollage, getEntryPhotos } from "@/components/ui/photo-collage";

const MAX_PHOTOS = 3;

interface TaskDetailViewProps {
  task: Task;
  history: TaskHistoryEntry[];
  uid: string;
  onDelete: () => void | Promise<void>;
  onClose: () => void;
  onUpdate: (taskId: string, updates: Partial<Task>) => Promise<void>;
  onHome?: () => void;
  onRefresh: () => void; // parent reload function
  onEdit?: () => void;
  embedded?: boolean;
}

export function TaskDetailView({
  task,
  history,
  uid,
  onDelete,
  onClose,
  onUpdate,
  onRefresh,
  onEdit,
  embedded = false,
}: TaskDetailViewProps) {
  const draftKey = `habitx_draft_${uid}_${task.id}`;
  const [updateText, setUpdateText] = useState("");
  const [showHistory, setShowHistory] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [formError, setFormError] = useState("");
  const [communityPosts, setCommunityPosts] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false); // ✅ Prevention
  const [isSchedulingToX, setIsSchedulingToX] = useState(false);
  const [userData, setUserData] = useState<UserData | null>(null);

  const [localHistory, setLocalHistory] = useState(history);

  // Sync localHistory whenever parent history prop refreshes
  useEffect(() => {
    setLocalHistory(history);
  }, [history]);

  // Restore saved draft from localStorage
  useEffect(() => {
    try {
      const savedDraft = localStorage.getItem(draftKey);
      if (savedDraft) setUpdateText(savedDraft);
    } catch {}
  }, [draftKey]);

  const handleDraftChange = (value: string) => {
    setUpdateText(value);
    try {
      if (value) {
        localStorage.setItem(draftKey, value);
      } else {
        localStorage.removeItem(draftKey);
      }
    } catch {}
  };

  const handlePhotosSelect = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const remainingSlots = MAX_PHOTOS - selectedFiles.length;
    if (remainingSlots <= 0) {
      toast.error(`You can attach up to ${MAX_PHOTOS} images per check-in.`);
      return;
    }

    const incoming = Array.from(fileList).slice(0, remainingSlots);
    if (fileList.length > remainingSlots) {
      toast.warning(`Maximum ${MAX_PHOTOS} images allowed — extra files were skipped.`);
    }

    setSelectedFiles((prev) => [...prev, ...incoming].slice(0, MAX_PHOTOS));

    incoming.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        setPreviewUrls((prev) =>
          prev.length >= MAX_PHOTOS ? prev : [...prev, reader.result as string],
        );
      };
      reader.readAsDataURL(file);
    });

    if (uploadInputRef.current) uploadInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
  };

  const removeSelectedPhoto = (idx: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== idx));
    setPreviewUrls((prev) => prev.filter((_, i) => i !== idx));
  };

  const clearSelectedPhotos = () => {
    setSelectedFiles([]);
    setPreviewUrls([]);
    if (uploadInputRef.current) uploadInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
  };

  const todayStr = getTodayString();

  const todayEntry = localHistory.find(
    (h) => normalizeToLocalDateString(h.date) === todayStr,
  );

  const alreadyChecked = Boolean(todayEntry);

  useEffect(() => {
    getUserData(uid).then((data) => {
      setUserData(data);
    });
    if (history.length === 0) {
      onRefresh();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, task.id]);

  /* ---------------------------------------------------------
     ✅ Schedule to X via Flejet
  --------------------------------------------------------- */
  const handleScheduleToX = async () => {
    if (!todayEntry || !userData?.flejetConfig) return;

    if (todayEntry.scheduledToX) {
      toast.error("This post has already been scheduled to X!");
      return;
    }

    setIsSchedulingToX(true);
    try {
      const photos = getEntryPhotos(todayEntry);
      const streakDay = Math.max(
        1,
        task.streak || calculateCalendarStreak(localHistory),
      );
      const content = `${task.title} · Continuous Streak Day ${streakDay}\n\n${todayEntry.text}\n\n#HabitBuilder #Flejet`;

      const res = await fetch("/api/flejet/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content,
          imageUrl: photos[0] || null,
          imageUrls: photos,
          flejetConfig: userData.flejetConfig,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to schedule");

      // Update Local State & Firebase
      await updateHistoryEntry(uid, task.id, todayEntry.id, {
        scheduledToX: true,
      });

      setLocalHistory((prev) =>
        prev.map((h) =>
          h.id === todayEntry.id ? { ...h, scheduledToX: true } : h,
        ),
      );

      toast.success("Successfully scheduled to X!");
    } catch (err: any) {
      console.error("Scheduling error:", err);
      toast.error(err.message || "Failed to schedule to X");
    } finally {
      setIsSchedulingToX(false);
    }
  };

  /* ---------------------------------------------------------
     ✅ Toggle Community Visibility
  --------------------------------------------------------- */
  const toggleCommunityPost = async () => {
    if (!todayEntry) return;

    const newValue = !todayEntry.communityPosts;

    await updateHistoryEntry(uid, task.id, todayEntry.id, {
      communityPosts: newValue,
    });

    if (newValue) {
      await addToCommunityIndex(uid, task.id, todayEntry.id);
    } else {
      await removeFromCommunityIndex(uid, task.id, todayEntry.id);
    }

    setLocalHistory((prev) =>
      prev.map((h) =>
        h.id === todayEntry.id ? { ...h, communityPosts: newValue } : h,
      ),
    );
  };

  const uploadPhotoToCloudinary = async (file: File): Promise<string> => {
    const compressedBase64 = await compressImage(file);
    const res = await fetch("/api/cloudinary/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image: compressedBase64 }),
    });
    if (!res.ok) throw new Error("Image upload failed");
    const data = await res.json();
    return data.url;
  };

  /* ---------------------------------------------------------
     ✅ Edit an existing History Post
  --------------------------------------------------------- */
  const handleEditHistoryEntry = async (
    entryId: string,
    newText: string,
    keptUrls: string[],
    newFiles: File[],
  ) => {
    try {
      const uploadedUrls =
        newFiles.length > 0
          ? await Promise.all(newFiles.map(uploadPhotoToCloudinary))
          : [];
      const finalPhotos = [...keptUrls, ...uploadedUrls].slice(0, MAX_PHOTOS);

      const updates: Partial<TaskHistoryEntry> = {
        text: newText,
        photos: finalPhotos,
        photo: finalPhotos[0] || null,
      };

      await updateHistoryEntry(uid, task.id, entryId, updates);

      setLocalHistory((prev) =>
        prev.map((h) => (h.id === entryId ? { ...h, ...updates } : h)),
      );
      toast.success("Post updated!");
      onRefresh();
    } catch (err) {
      console.error("Failed to edit history post:", err);
      toast.error("Failed to update post. Please try again.");
      throw err;
    }
  };

  /* ---------------------------------------------------------
     ✅ Handle Today's Update Save
  --------------------------------------------------------- */
  const handleSaveUpdate = async () => {
    if (isSubmitting) return;

    if (!updateText.trim()) {
      setFormError("Please add a description.");
      return;
    }
    setFormError("");
    setIsSubmitting(true);

    try {
      let uploadedPhotos: string[] = [];
      if (selectedFiles.length > 0) {
        try {
          uploadedPhotos = await Promise.all(
            selectedFiles.slice(0, MAX_PHOTOS).map(uploadPhotoToCloudinary),
          );
        } catch (err) {
          console.error("Upload error:", err);
          setFormError("Failed to upload image(s). Please try again.");
          setIsSubmitting(false);
          return;
        }
      }

      const primaryPhoto = uploadedPhotos[0] || null;
      const todayISO = new Date().toISOString();
      const newHistoryEntry = {
        date: todayISO,
        text: updateText,
        photo: primaryPhoto,
        photos: uploadedPhotos,
        communityPosts,
      };

      const newHistoryId = await addHistoryEntry(uid, task.id, newHistoryEntry);
      if (communityPosts) {
        await addToCommunityIndex(uid, task.id, newHistoryId);
      }

      const newEntryWithId: TaskHistoryEntry = {
        id: newHistoryId,
        date: todayISO,
        text: updateText,
        photo: primaryPhoto,
        photos: uploadedPhotos,
        communityPosts,
        timestamp: new Date(),
      };

      const updatedHistory = [...localHistory, newEntryWithId];
      updatedHistory.sort(
        (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
      );
      setLocalHistory(updatedHistory);

      const streak = Math.max(
        calculateCalendarStreak(updatedHistory),
        calculateStreak(task.lastUpdate, task.streak),
      );
      await onUpdate(task.id, {
        lastUpdate: todayISO,
        streak,
      });

      if (streak > 1) {
        toast.success(`🔥 Streak is now ${streak} days! Keep the momentum going!`);
      } else {
        toast.success("✅ Habit checked in for today!");
      }

      handleDraftChange("");
      clearSelectedPhotos();
      onRefresh();
      if (!embedded) {
        onClose();
      }
    } catch (error) {
      console.error("Failed to save update:", error);
      setFormError("Failed to save. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className={
        embedded
          ? "flex flex-col bg-background"
          : "flex flex-col min-h-[100dvh] bg-background"
      }
    >
      {/* Mobile / Tablet Sticky Header */}
      {!embedded && (
        <div className="lg:hidden flex items-center gap-3 px-4 sm:px-6 py-4 border-b border-border sticky top-0 bg-background/80 backdrop-blur-xl z-30">
          <button
            onClick={showHistory ? () => setShowHistory(false) : onClose}
            className="p-2 -ml-2 rounded-full hover:bg-muted transition-colors active:scale-90 text-foreground"
            title={showHistory ? "Back to activity" : "Close"}
          >
            <X className="w-6 h-6" />
          </button>
          <h2 className="text-xl font-bold truncate flex-1">
            {showHistory ? `${task.title} · History` : task.title}
          </h2>
          <button
            type="button"
            onClick={() => setShowHistory(!showHistory)}
            className={`p-2 rounded-full transition-colors active:scale-90 ${
              showHistory
                ? "bg-primary/10 text-primary"
                : "hover:bg-muted text-foreground"
            }`}
            title={showHistory ? "Close History" : "View History"}
          >
            <History className="w-5 h-5" />
          </button>
          {onEdit && !showHistory && (
            <button
              onClick={onEdit}
              className="p-2 rounded-full hover:bg-muted transition-colors active:scale-90 text-foreground"
              title="Edit Habit"
            >
              <Settings className="w-5 h-5" />
            </button>
          )}
        </div>
      )}

      {/* Desktop Embedded Header Bar */}
      {embedded && (
        <div className="hidden lg:flex items-center justify-between px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 sticky top-0 bg-background/80 backdrop-blur-xl z-20">
          <h2 className="text-lg font-bold truncate">
            {showHistory ? `${task.title} · History` : task.title}
          </h2>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant={showHistory ? "secondary" : "outline"}
              size="sm"
              onClick={() => setShowHistory(!showHistory)}
              className="rounded-full gap-1.5"
            >
              {showHistory ? (
                <>
                  <X className="w-4 h-4" />
                  Cancel
                </>
              ) : (
                <>
                  <History className="w-4 h-4" />
                  History
                </>
              )}
            </Button>
          </div>
        </div>
      )}

      <div
        className={
          embedded
            ? "flex-1 px-6 py-6 space-y-6 w-full"
            : "flex-1 overflow-y-auto px-4 sm:px-6 py-4 lg:py-6 pb-24 lg:pb-10 space-y-6 max-w-2xl mx-auto w-full"
        }
      >
        {/* Mobile/Tablet: History replaces body below header; Desktop (embedded): History stays in right side column */}
        {showHistory && !embedded ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold">History</h3>
                <p className="text-xs text-muted-foreground">
                  {localHistory.length} check-in{localHistory.length === 1 ? "" : "s"}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowHistory(false)}
                className="rounded-full gap-1.5"
              >
                <X className="w-4 h-4" />
                Cancel
              </Button>
            </div>
            <HistoryList
              history={localHistory}
              fullHeight
              onEditEntry={handleEditHistoryEntry}
            />
          </div>
        ) : (
          <div
            className={
              embedded
                ? "grid grid-cols-1 xl:grid-cols-12 gap-6 items-start"
                : "space-y-6"
            }
          >
            {/* Left Column (Task Summary + Check-in + Actions) */}
            <div className={embedded ? "xl:col-span-6 space-y-6" : "space-y-6"}>
              <TaskCard task={task} history={localHistory} readOnly />

              <div className="glass-effect rounded-2xl shadow-xl p-6">
                <h3 className="text-xl font-bold mb-4">
                  {alreadyChecked ? "Today's Update" : "Update Today"}
                </h3>

              {formError && (
                <p className="text-sm text-destructive mb-2">{formError}</p>
              )}

              {alreadyChecked && todayEntry && (
                <div className="space-y-4">
                  <div className="rounded-lg border p-3 space-y-2.5">
                    {getEntryPhotos(todayEntry).length > 0 && (
                      <PhotoCollage photos={getEntryPhotos(todayEntry)} />
                    )}
                    <p className="text-sm whitespace-pre-wrap">{todayEntry.text}</p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={toggleCommunityPost}
                      className="flex items-center gap-2 px-4 py-2 rounded-full border transition-all hover:bg-muted"
                    >
                      {todayEntry.communityPosts ? (
                        <>
                          <Share2 className="w-4 h-4 text-primary" />
                          <span className="text-sm font-bold text-primary">
                            Shared to Community
                          </span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm font-bold text-muted-foreground">
                            Private (Share Now)
                          </span>
                        </>
                      )}
                    </button>

                    {userData?.flejetConfig && (
                      <Button
                        onClick={handleScheduleToX}
                        disabled={isSchedulingToX || todayEntry.scheduledToX}
                        className="rounded-full px-4 h-9 font-bold bg-[#1DA1F2] hover:bg-[#1DA1F2]/90 text-white border-0 shadow-lg shadow-[#1DA1F2]/20 disabled:opacity-50 disabled:bg-zinc-800"
                      >
                        {isSchedulingToX ? (
                          <Loader2 className="w-4 h-4 animate-spin mr-2" />
                        ) : (
                          <Twitter
                            className="w-4 h-4 mr-2"
                            fill="currentColor"
                          />
                        )}
                        {isSchedulingToX
                          ? "Scheduling..."
                          : todayEntry.scheduledToX
                            ? "Scheduled"
                            : "Schedule to X"}
                      </Button>
                    )}
                  </div>
                </div>
              )}

              {!alreadyChecked && (
                <>
                  <Textarea
                    value={updateText}
                    onChange={(e) => handleDraftChange(e.target.value)}
                    placeholder="What did you accomplish today?"
                    maxLength={280}
                    className="w-full h-24"
                  />
                  <div className="text-right text-xs text-muted-foreground mt-1">
                    {updateText.length} / 280
                  </div>

                  {/* Hidden file inputs for gallery upload (up to 3) vs camera capture */}
                  <input
                    ref={uploadInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => handlePhotosSelect(e.target.files)}
                  />
                  <input
                    ref={cameraInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => handlePhotosSelect(e.target.files)}
                  />

                  <div className="flex items-center justify-between mt-3 mb-1.5">
                    <span className="text-xs text-muted-foreground">
                      Photos ({selectedFiles.length}/{MAX_PHOTOS})
                    </span>
                    {selectedFiles.length > 0 && (
                      <button
                        type="button"
                        onClick={clearSelectedPhotos}
                        className="text-xs text-muted-foreground hover:text-foreground underline"
                      >
                        Clear all
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={selectedFiles.length >= MAX_PHOTOS}
                      onClick={() => uploadInputRef.current?.click()}
                      className="gap-2"
                    >
                      <Upload className="w-4 h-4" />
                      Upload Image
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={selectedFiles.length >= MAX_PHOTOS}
                      onClick={() => cameraInputRef.current?.click()}
                      className="gap-2"
                    >
                      <Camera className="w-4 h-4" />
                      Take Photo
                    </Button>
                  </div>

                  {previewUrls.length > 0 && (
                    <div className="grid grid-cols-3 gap-2 mt-3">
                      {previewUrls.map((url, idx) => (
                        <div
                          key={`${url.slice(0, 24)}-${idx}`}
                          className="relative rounded-lg overflow-hidden border border-border h-24"
                        >
                          <img
                            src={url}
                            alt={`Selected preview ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => removeSelectedPhoto(idx)}
                            className="absolute top-1.5 right-1.5 p-1 rounded-full bg-black/65 text-white hover:bg-black/85"
                            title="Remove photo"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <label className="flex items-center space-x-2 mt-3 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={communityPosts}
                      onChange={(e) => setCommunityPosts(e.target.checked)}
                    />
                    <span>Share this update to community</span>
                  </label>

                  <Button
                    onClick={handleSaveUpdate}
                    className="w-full mt-4"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? "Saving..." : "Mark as Done"}
                  </Button>
                </>
              )}
              </div>

              {/* Habit Actions (Left column on desktop) */}
              <div className="glass-effect rounded-2xl shadow-xl p-6 space-y-3">
                {onEdit && (
                  <Button
                    variant="outline"
                    className="w-full flex items-center justify-center gap-2"
                    onClick={onEdit}
                  >
                    <Settings className="w-4 h-4" />
                    Edit Habit Details
                  </Button>
                )}
                <Button
                  variant="destructive"
                  className="w-full"
                  onClick={() => setConfirmDelete(true)}
                >
                  Delete Habit
                </Button>
              </div>
            </div>

            {/* Right Column: Monthly Progress + Side History on Desktop */}
            <div className={embedded ? "xl:col-span-6 space-y-6" : "space-y-6"}>
              <div className="glass-effect rounded-2xl shadow-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-bold">This Month's Progress</h3>
                  <button
                    onClick={() => setShowHistory(!showHistory)}
                    className="p-2 rounded-full hover:bg-muted"
                    title={showHistory ? "Hide History" : "Show History"}
                  >
                    {showHistory ? <X /> : <History />}
                  </button>
                </div>
                <CalendarView history={localHistory} />
              </div>

              {embedded && showHistory && (
                <div className="glass-effect rounded-2xl shadow-xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-xl font-bold">History</h3>
                      <p className="text-xs text-muted-foreground">
                        {localHistory.length} check-in
                        {localHistory.length === 1 ? "" : "s"}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowHistory(false)}
                      className="rounded-full gap-1"
                    >
                      <X className="w-4 h-4" />
                      Close
                    </Button>
                  </div>
                  <HistoryList
                    history={localHistory}
                    onEditEntry={handleEditHistoryEntry}
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this habit?</DialogTitle>
            <DialogDescription>This cannot be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={onDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
