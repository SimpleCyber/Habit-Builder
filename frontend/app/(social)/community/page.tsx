"use client";

import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useTasksContext } from "@/hooks/use-tasks-context";
import { useRouter } from "next/navigation";
import {
  getCommunityIndexPage,
  getCommunityPostByReference,
  getCommunityPostsByUser,
  getMyFriends,
  getOutgoingRequests,
  sendFriendRequest,
  searchUsers,
} from "@/lib/firebase-db";
import { Loader2, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import type { TaskHistoryEntry, Task } from "@/lib/types";
import {
  CommunityPostCard,
  type CommunityPost,
} from "@/components/community/community-post-card";

function CommunityPostSkeleton() {
  return (
    <div className="p-4 sm:p-5 flex gap-3 animate-pulse">
      <div className="w-10 h-10 rounded-full bg-muted shrink-0" />
      <div className="flex-1 space-y-3">
        <div className="flex items-center gap-2">
          <div className="h-4 w-28 rounded bg-muted" />
          <div className="h-3 w-20 rounded bg-muted" />
        </div>
        <div className="space-y-2">
          <div className="h-4 w-full rounded bg-muted" />
          <div className="h-4 w-3/4 rounded bg-muted" />
        </div>
        <div className="h-44 w-full rounded-2xl bg-muted" />
        <div className="flex items-center justify-between pt-1">
          <div className="h-3 w-32 rounded bg-muted" />
          <div className="flex gap-4">
            <div className="h-4 w-10 rounded bg-muted" />
            <div className="h-4 w-10 rounded bg-muted" />
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------
// ✅ FINAL COMMUNITY PAGE USING communityIndex
// ---------------------------------------------------------

export default function CommunityPage() {
  const { user, profile, loading: authLoading } = useAuth();
  const { tasks, histories, histLoading, refreshHistories } = useTasksContext();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<"feed" | "history">("feed");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [matchedUsers, setMatchedUsers] = useState<any[]>([]);
  const [selectedUserFilter, setSelectedUserFilter] = useState<any | null>(null);
  const [userFilterPosts, setUserFilterPosts] = useState<CommunityPost[]>([]);
  const [loadingUserFilter, setLoadingUserFilter] = useState(false);

  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [displayedPosts, setDisplayedPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);

  // Debounced user search for Community
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2 || selectedUserFilter) {
      setMatchedUsers([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await searchUsers(q);
        setMatchedUsers(res.slice(0, 5));
      } catch {
        setMatchedUsers([]);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, selectedUserFilter]);

  const handleSelectUserFilter = async (targetUser: any) => {
    setSelectedUserFilter(targetUser);
    setMatchedUsers([]);
    setLoadingUserFilter(true);
    try {
      const userPosts = await getCommunityPostsByUser(targetUser.uid);
      setUserFilterPosts(
        userPosts.map((p: any) => ({
          ...p,
          isFriend: friends.has(p.uid),
          requestStatus: sentRequests.has(p.uid) ? "sent" : "none",
        })),
      );
    } catch {
      toast.error("Failed to load user's posts");
    } finally {
      setLoadingUserFilter(false);
    }
  };

  const clearSearch = () => {
    setSearchQuery("");
    setMatchedUsers([]);
    setSelectedUserFilter(null);
    setUserFilterPosts([]);
    setIsSearchOpen(false);
  };

  const myHistoryPosts = useMemo<CommunityPost[]>(() => {
    if (!user) return [];
    const items: CommunityPost[] = [];
    for (const task of tasks) {
      const taskHist = histories[task.id] || [];
      for (const entry of taskHist) {
        items.push({
          id: `${task.id}_${entry.id}`,
          uid: user.uid,
          name: profile?.name || user.displayName || "You",
          username: profile?.username || null,
          email: user.email || "",
          photoURL: profile?.photoURL || user.photoURL || null,
          task,
          update: entry,
          isFriend: false,
          requestStatus: "none",
          createdAt: entry.date,
        });
      }
    }
    return items.sort(
      (a, b) =>
        new Date(b.update.date).getTime() - new Date(a.update.date).getTime(),
    );
  }, [user, profile, tasks, histories]);

  const filteredFeedPosts = useMemo(() => {
    if (selectedUserFilter) return userFilterPosts;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return displayedPosts;
    return displayedPosts.filter((p) => {
      const name = (p.name || "").toLowerCase();
      const username = (p.username || "").toLowerCase();
      const email = (p.email || "").toLowerCase();
      const title = (p.task?.title || "").toLowerCase();
      const text = (p.update?.text || "").toLowerCase();
      return (
        name.includes(q) ||
        username.includes(q) ||
        email.includes(q) ||
        title.includes(q) ||
        text.includes(q)
      );
    });
  }, [displayedPosts, searchQuery, selectedUserFilter, userFilterPosts]);

  const filteredHistoryPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return myHistoryPosts;
    return myHistoryPosts.filter((p) => {
      const title = (p.task?.title || "").toLowerCase();
      const text = (p.update?.text || "").toLowerCase();
      return title.includes(q) || text.includes(q);
    });
  }, [myHistoryPosts, searchQuery]);

  const [friends, setFriends] = useState<Set<string>>(new Set());
  const [sentRequests, setSentRequests] = useState<Set<string>>(new Set());

  const observerTarget = useRef<HTMLDivElement>(null);
  const POSTS_PER_LOAD = 5;

  const lastIndexDoc = useRef<any>(null);

  // Hydrate cached feed immediately for instant back-navigation
  useEffect(() => {
    try {
      const cached = sessionStorage.getItem("habitx_community_cache");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setPosts(parsed);
          setDisplayedPosts(parsed);
          setLoading(false);
        }
      }
    } catch {}
  }, []);

  // -----------------------------
  // ✅ Fetch initial community posts (non-blocking friend lookup)
  // -----------------------------
  const fetchCommunityData = useCallback(async () => {
    try {
      setLoading((prev) => (posts.length === 0 ? true : prev));

      const friendPromise = user
        ? Promise.all([getMyFriends(user.uid), getOutgoingRequests(user.uid)]).catch(
            () => null,
          )
        : Promise.resolve(null);

      // Load first page from communityIndex without waiting for friend lists
      const { index, lastDoc } = await getCommunityIndexPage(POSTS_PER_LOAD);
      lastIndexDoc.current = lastDoc;

      const fullPosts = (
        await Promise.all(
          index.map(async (item) => {
            try {
              const post = await getCommunityPostByReference(
                item.userId,
                item.taskId,
                item.historyId,
              );

              if (!post) return null;

              return {
                id: item.id,
                uid: post.uid,
                name: post.name,
                username: post.username,
                email: post.email,
                photoURL: post.photoURL,

                task: post.task as Task,
                update: post.update as TaskHistoryEntry,

                isFriend: false,
                requestStatus: "none",

                createdAt: post.createdAt,
              } as CommunityPost;
            } catch {
              return null;
            }
          }),
        )
      ).filter((p): p is CommunityPost => p !== null);

      setPosts(fullPosts);
      setDisplayedPosts(fullPosts);
      setHasMore(Boolean(lastDoc) && index.length === POSTS_PER_LOAD);
      setLoading(false);

      try {
        sessionStorage.setItem(
          "habitx_community_cache",
          JSON.stringify(fullPosts),
        );
      } catch {}

      // Merge friend/request status in background once ready
      const friendData = await friendPromise;
      if (friendData) {
        const [friendsList, outgoing] = friendData;
        const friendUids = new Set(friendsList.map((f) => f.uid));
        const sentUids = new Set(
          outgoing.filter((r) => r.status === "pending").map((r) => r.toUid),
        );
        setFriends(friendUids);
        setSentRequests(sentUids);
        setPosts((prev) =>
          prev.map((p) => ({
            ...p,
            isFriend: friendUids.has(p.uid),
            requestStatus: sentUids.has(p.uid) ? "sent" : "none",
          })),
        );
        setDisplayedPosts((prev) =>
          prev.map((p) => ({
            ...p,
            isFriend: friendUids.has(p.uid),
            requestStatus: sentUids.has(p.uid) ? "sent" : "none",
          })),
        );
      }
    } catch (err) {
      console.error("Error loading community feed:", err);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // -----------------------------
  // ✅ Load next page from firestore (real pagination)
  // -----------------------------
  const loadMore = useCallback(async () => {
    if (!lastIndexDoc.current || loading || loadingMore) return;

    try {
      setLoadingMore(true);

      const { index, lastDoc } = await getCommunityIndexPage(
        POSTS_PER_LOAD,
        lastIndexDoc.current,
      );
      lastIndexDoc.current = lastDoc;
      setHasMore(Boolean(lastDoc) && index.length === POSTS_PER_LOAD);

      const newPosts = (
        await Promise.all(
          index.map(async (item) => {
            try {
              const post = await getCommunityPostByReference(
                item.userId,
                item.taskId,
                item.historyId,
              );

              if (!post) return null;

              return {
                id: item.id,
                uid: post.uid,
                name: post.name,
                username: post.username,
                email: post.email,
                photoURL: post.photoURL,

                task: post.task as Task,
                update: post.update as TaskHistoryEntry,

                isFriend: friends.has(post.uid),
                requestStatus: sentRequests.has(post.uid) ? "sent" : "none",

                createdAt: post.createdAt,
              } as CommunityPost;
            } catch {
              return null;
            }
          }),
        )
      ).filter((p): p is CommunityPost => p !== null);

      // Append the new posts
      setPosts((prev) => [...prev, ...newPosts]);
      setDisplayedPosts((prev) => [...prev, ...newPosts]);
    } catch (err) {
      console.error("loadMore error:", err);
    } finally {
      setLoadingMore(false);
    }
  }, [friends, sentRequests, loading, loadingMore]);

  // ✅ Infinite scroll observer
  useEffect(() => {
    if (activeTab !== "feed" || !hasMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !loading && !loadingMore) {
          loadMore();
        }
      },
      { rootMargin: "300px", threshold: 0 },
    );

    const target = observerTarget.current;
    if (target) observer.observe(target);

    return () => observer.disconnect();
  }, [loadMore, loading, loadingMore, hasMore, activeTab]);

  // ✅ initial fetch
  useEffect(() => {
    if (!authLoading) fetchCommunityData();
  }, [authLoading, fetchCommunityData]);

  // ---------------------------------------------------------
  // ✅ Follow Request Handler
  // ---------------------------------------------------------
  const handleFollowRequest = async (targetUid: string) => {
    if (!user) {
      toast.error("Please log in to follow users");
      router.push("/auth");
      return;
    }

    if (sentRequests.has(targetUid)) {
      toast.warning("Request already sent");
      return;
    }

    try {
      await sendFriendRequest(user.uid, targetUid, "all");
      toast.success("Follow request sent!");

      const updated = await getOutgoingRequests(user.uid);
      const newSet = new Set(
        updated.filter((r) => r.status === "pending").map((r) => r.toUid),
      );
      setSentRequests(newSet);
    } catch {
      toast.error("Failed to send request");
    }
  };

  // ---------------------------------------------------------
  // ✅ Render
  // ---------------------------------------------------------

  if (authLoading)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );

  return (
    <div className="min-h-screen pb-24 md:pb-10">
      <div className="border-b border-zinc-200 dark:border-zinc-800 sticky top-0 bg-white/90 dark:bg-black/90 backdrop-blur-md z-30">
        <div className="px-4 sm:px-5 pt-4 pb-3 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold">Community</h1>
              <p className="text-xs text-muted-foreground hidden sm:block">
                Public habit check-ins and your personal history
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (isSearchOpen) {
                  clearSearch();
                } else {
                  setIsSearchOpen(true);
                }
              }}
              className={`p-2 rounded-full transition-colors ${
                isSearchOpen || selectedUserFilter
                  ? "bg-primary/10 text-primary"
                  : "hover:bg-secondary text-muted-foreground hover:text-foreground"
              }`}
              title={isSearchOpen ? "Close search" : "Search posts or users"}
            >
              {isSearchOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Search className="w-5 h-5" />
              )}
            </button>
          </div>

          {/* Search Bar (only shown when top-corner search icon is clicked) */}
          {isSearchOpen && (
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              <Input
                autoFocus
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (selectedUserFilter) {
                    setSelectedUserFilter(null);
                    setUserFilterPosts([]);
                  }
                }}
                placeholder={
                  activeTab === "history"
                    ? "Search your check-ins or habits..."
                    : "Search users (@username), habits, or posts..."
                }
                className="pl-10 pr-9 h-10 rounded-full bg-secondary/50 border-transparent focus:bg-background focus:border-primary text-sm"
              />
              {(searchQuery || selectedUserFilter) && (
                <button
                  type="button"
                  onClick={clearSearch}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground"
                  title="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}

              {/* Matching Users Dropdown (Feed tab) */}
              {activeTab === "feed" && matchedUsers.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1.5 bg-background border border-border rounded-2xl shadow-xl overflow-hidden z-40">
                  <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground border-b border-border/60">
                    Filter posts by user
                  </div>
                  {matchedUsers.map((u) => (
                    <button
                      key={u.uid}
                      type="button"
                      onClick={() => handleSelectUserFilter(u)}
                      className="w-full flex items-center gap-3 px-3.5 py-2.5 hover:bg-secondary/60 transition-colors text-left"
                    >
                      <Avatar className="w-8 h-8 border border-border">
                        <AvatarImage src={u.photoURL || ""} />
                        <AvatarFallback>
                          {(u.name?.[0] || "?").toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold truncate">
                          {u.name || "User"}
                        </div>
                        <div className="text-xs text-muted-foreground truncate">
                          @{u.username || u.email}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {selectedUserFilter && activeTab === "feed" && (
            <div className="flex items-center justify-between bg-primary/10 text-primary px-3 py-1.5 rounded-full text-xs font-medium">
              <span>
                Showing posts by{" "}
                <strong>
                  {selectedUserFilter.name || `@${selectedUserFilter.username}`}
                </strong>
              </span>
              <button
                type="button"
                onClick={clearSearch}
                className="hover:underline font-semibold ml-2"
              >
                Clear
              </button>
            </div>
          )}
        </div>

        <div className="flex border-t border-zinc-200/70 dark:border-zinc-800/70">
          <button
            type="button"
            onClick={() => setActiveTab("feed")}
            className={`flex-1 py-3 text-sm font-semibold transition-colors border-b-2 ${
              activeTab === "feed"
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Feed
          </button>
          {user && (
            <button
              type="button"
              onClick={() => {
                setActiveTab("history");
                if (tasks.length > 0 && Object.keys(histories).length === 0) {
                  refreshHistories(tasks.map((t) => t.id));
                }
              }}
              className={`flex-1 py-3 text-sm font-semibold transition-colors border-b-2 ${
                activeTab === "history"
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              My History
            </button>
          )}
        </div>
      </div>

      {activeTab === "history" && user ? (
        <>
          {histLoading && myHistoryPosts.length === 0 && (
            <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {Array.from({ length: 3 }).map((_, idx) => (
                <CommunityPostSkeleton key={idx} />
              ))}
            </div>
          )}

          {!histLoading && filteredHistoryPosts.length === 0 && (
            <div className="text-center text-muted-foreground py-16 p-6">
              <p className="text-base font-semibold mb-1">
                {searchQuery.trim()
                  ? "No matching history posts."
                  : "No check-in history yet."}
              </p>
              <p className="text-xs">
                {searchQuery.trim()
                  ? "Try a different keyword or clear the search."
                  : "Complete a habit check-in from Home to see your posts here!"}
              </p>
            </div>
          )}

          <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {filteredHistoryPosts.map((post, i) => (
              <CommunityPostCard
                key={`${post.id}-${i}`}
                post={post}
                user={user}
                sentRequests={sentRequests}
                onFollowRequest={handleFollowRequest}
              />
            ))}
          </div>
        </>
      ) : (
        <>
          {/* Skeleton Loading */}
          {((loading && posts.length === 0) || loadingUserFilter) && (
            <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {Array.from({ length: 4 }).map((_, idx) => (
                <CommunityPostSkeleton key={idx} />
              ))}
            </div>
          )}

          {/* Empty */}
          {!loading && !loadingUserFilter && filteredFeedPosts.length === 0 && (
            <div className="text-center text-muted-foreground py-16 p-6">
              <p className="text-base font-semibold mb-1">
                {searchQuery.trim() || selectedUserFilter
                  ? "No matching posts found."
                  : "No community posts yet."}
              </p>
              <p className="text-xs">
                {searchQuery.trim() || selectedUserFilter
                  ? "Try searching another username or clearing the filter."
                  : "Check in on your habits and share them to the community to be the first!"}
              </p>
            </div>
          )}

          {/* Feed */}
          {!loadingUserFilter && (
            <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {filteredFeedPosts.map((post, i) => (
                <CommunityPostCard
                  key={`${post.uid}-${post.task?.id || i}-${post.id}`}
                  post={post}
                  user={user}
                  sentRequests={sentRequests}
                  onFollowRequest={handleFollowRequest}
                />
              ))}
            </div>
          )}

          {/* Infinite Loader */}
          {hasMore && !searchQuery.trim() && !selectedUserFilter && (
            <div ref={observerTarget} className="min-h-[64px] py-4">
              {loadingMore ? (
                <CommunityPostSkeleton />
              ) : (
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={loadMore}
                    className="text-xs font-medium text-muted-foreground hover:text-foreground px-4 py-2 rounded-full border border-border transition-colors"
                  >
                    Load more posts
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
