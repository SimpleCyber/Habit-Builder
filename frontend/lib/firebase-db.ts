// firebase-db.ts

import {
  collection,
  doc,
  where,
  addDoc,
  updateDoc,
  setDoc,
  getDoc,
  getDocs,
  query,
  orderBy,
  limit,
  startAfter,
  Timestamp,
  deleteDoc,
  arrayUnion,
  arrayRemove,
  increment,
  QueryDocumentSnapshot,
  onSnapshot,
  type DocumentSnapshot,
} from "firebase/firestore";
import { db } from "./firebase";
import { sanitizeText } from "./security";

/* =========================================================
   ✅ INTERFACES
========================================================= */

export interface Task {
  id: string;
  title: string;
  reason: string;
  icon: string;
  iconBg?: string;
  visibility?: "public" | "private";
  streak: number;
  lastUpdate: string | null;
  createdAt: string;
}

export interface TaskHistoryEntry {
  id: string;
  date: string;
  text: string;
  photo: string | null; // Primary photo (backward-compatible)
  photos?: string[]; // Up to 3 photos
  communityPosts?: boolean;
  scheduledToX?: boolean;
  timestamp: Date;
}

export interface UserData {
  streak: number;
  lastCheckIn: string;
  name?: string | null;
  username?: string | null;
  bio?: string | null;
  location?: string | null;
  photoURL?: string | null;
  socialLinks?: Record<string, string>;
  flejetConfig?: {
    workspaceId: string;
    apiKey: string;
    userId: string;
  } | null;
}

/* =========================================================
   ✅ USER PROFILE HELPERS
========================================================= */

export async function ensureUserProfile(
  uid: string,
  email: string,
  name?: string | null,
  photoURL?: string | null,
) {
  const ref = doc(db, "users", uid);
  const snap = await getDoc(ref);

  const base = {
    uid,
    email,
    emailLower: email.toLowerCase(),
    name: name || null,
    nameLower: (name || "").toLowerCase(),
    photoURL: photoURL || null,
    // We don't overwrite username or socialLinks here
  };

  if (!snap.exists()) {
    await setDoc(ref, { ...base, createdAt: Date.now() });
  } else {
    const data = snap.data() || {};
    await setDoc(
      ref,
      { ...data, ...base, createdAt: data.createdAt || Date.now() },
      { merge: true },
    );
  }
}

export async function getUserData(uid: string): Promise<UserData | null> {
  const ref = doc(db, "users", uid);
  const snap = await getDoc(ref);

  if (!snap.exists()) return null;

  const data = snap.data();
  return {
    streak: data.streak || 0,
    lastCheckIn: data.lastCheckIn || "",
    username: data.username || null,
    flejetConfig: data.flejetConfig || null,
  };
}

export async function saveUserData(uid: string, data: Partial<UserData>) {
  await setDoc(doc(db, "users", uid), data, { merge: true });
}

export async function disconnectFromFlejet(uid: string) {
  await setDoc(doc(db, "users", uid), { flejetConfig: null }, { merge: true });
}

let cachedSuggestedUsers: { data: any[]; timestamp: number } | null = null;
const SUGGESTED_CACHE_TTL = 3 * 60 * 1000; // 3 minutes

export async function getSuggestedUsers(limitCount = 3) {
  const now = Date.now();
  if (
    cachedSuggestedUsers &&
    now - cachedSuggestedUsers.timestamp < SUGGESTED_CACHE_TTL
  ) {
    const shuffled = [...cachedSuggestedUsers.data].sort(
      () => 0.5 - Math.random(),
    );
    return shuffled.slice(0, limitCount);
  }

  try {
    // 1. Get top active users (by streak) - fetch a larger pool to shuffle
    const activeQ = query(
      collection(db, "users"),
      orderBy("streak", "desc"),
      limit(10),
    );

    // 2. Also get some other users (e.g., recently created) to mix in
    const recentQ = query(
      collection(db, "users"),
      orderBy("createdAt", "desc"),
      limit(10),
    );

    const [activeSnap, recentSnap] = await Promise.all([
      getDocs(activeQ),
      getDocs(recentQ),
    ]);

    const userMap = new Map();

    activeSnap.forEach((d) => userMap.set(d.id, { uid: d.id, ...d.data() }));
    recentSnap.forEach((d) => userMap.set(d.id, { uid: d.id, ...d.data() }));

    const combined = Array.from(userMap.values());

    // Filter out incomplete profiles (missing name, username, or photoURL)
    const completeProfiles = combined.filter(
      (u: any) => u.name && u.username && u.photoURL,
    );

    cachedSuggestedUsers = { data: completeProfiles, timestamp: now };

    // Shuffle implementation to provide "random" feel within the active/recent pool
    const shuffled = completeProfiles.sort(() => 0.5 - Math.random());

    return shuffled.slice(0, limitCount);
  } catch (error) {
    console.warn("Could not fetch suggested users:", error);
    return cachedSuggestedUsers ? cachedSuggestedUsers.data.slice(0, limitCount) : [];
  }
}

/* =========================================================
   ✅ TASK CRUD
========================================================= */

export async function createTask(
  uid: string,
  data: Omit<Task, "id" | "createdAt" | "streak" | "lastUpdate">,
) {
  const ref = doc(collection(db, "users", uid, "tasks"));
  const id = ref.id;

  await setDoc(ref, {
    id,
    ...data,
    createdAt: new Date().toISOString(),
    streak: 0,
    lastUpdate: null,
  });

  return id;
}

export async function getTasks(uid: string): Promise<Task[]> {
  const ref = collection(db, "users", uid, "tasks");
  const q = query(ref, orderBy("createdAt", "asc")); // ✅ oldest → newest
  const snap = await getDocs(q);

  return snap.docs.map((d) => d.data() as Task);
}

export async function updateTask(
  uid: string,
  taskId: string,
  updates: Partial<Task>,
) {
  await updateDoc(doc(db, "users", uid, "tasks", taskId), updates);
}

/* =========================================================
   ✅ HISTORY CRUD
========================================================= */

export async function addHistoryEntry(
  uid: string,
  taskId: string,
  entry: Omit<TaskHistoryEntry, "id" | "timestamp">,
) {
  const ref = collection(db, "users", uid, "tasks", taskId, "history");
  const newDoc = await addDoc(ref, {
    ...entry,
    timestamp: Timestamp.now(),
  });
  return newDoc.id; // ✅ return ID for index usage
}

export async function getTaskHistory(
  uid: string,
  taskId: string,
): Promise<TaskHistoryEntry[]> {
  const ref = collection(db, "users", uid, "tasks", taskId, "history");
  const snap = await getDocs(ref);

  return snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      date: data.date,
      text: data.text,
      photo: data.photo || null,
      communityPosts: data.communityPosts || false,
      scheduledToX: data.scheduledToX || false,
      timestamp: data.timestamp.toDate(),
    } as TaskHistoryEntry;
  });
}

/* =========================================================
   ✅ DELETE TASK (with all history)
========================================================= */

export const deleteTask = async (userId: string, taskId: string) => {
  try {
    // Delete history docs
    const historyRef = collection(
      db,
      "users",
      userId,
      "tasks",
      taskId,
      "history",
    );
    const historySnap = await getDocs(historyRef);

    await Promise.all(
      historySnap.docs.map((d) =>
        deleteDoc(doc(db, "users", userId, "tasks", taskId, "history", d.id)),
      ),
    );

    // Delete main task
    await deleteDoc(doc(db, "users", userId, "tasks", taskId));

    return { error: null };
  } catch (error: any) {
    console.error("Error deleting task:", error);
    return { error: error.message };
  }
};

/* =========================================================
   ✅ PAGINATED HISTORY (Global)
========================================================= */

export const getPaginatedHistory = async (
  userId: string,
  pageSize = 10,
  lastDoc?: DocumentSnapshot,
) => {
  try {
    const ref = collection(db, "users", userId, "history");
    let q = query(ref, orderBy("timestamp", "desc"), limit(pageSize));

    if (lastDoc) {
      q = query(
        ref,
        orderBy("timestamp", "desc"),
        startAfter(lastDoc),
        limit(pageSize),
      );
    }

    const snap = await getDocs(q);

    const history = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        date: data.date,
        tasks: data.tasks || [],
        photo: data.photo,
        timestamp: data.timestamp?.toDate() || new Date(),
      };
    });

    return {
      history,
      lastDoc: snap.docs[snap.docs.length - 1],
      hasMore: snap.docs.length === pageSize,
      error: null,
    };
  } catch (error: any) {
    console.error("Error getting paginated history:", error);
    return { history: [], lastDoc: null, hasMore: false, error: error.message };
  }
};

/* =========================================================
   ✅ FRIEND REQUESTS + SHARING
========================================================= */

export async function sendFriendRequest(
  fromUid: string,
  toUid: string,
  type: "all" | "specific" = "all",
) {
  const from = (await getDoc(doc(db, "users", fromUid))).data();
  const to = (await getDoc(doc(db, "users", toUid))).data();

  await addDoc(collection(db, "friendRequests"), {
    fromUid,
    toUid,
    fromEmail: from?.email || "",
    fromName: from?.name || "",
    fromUsername: from?.username || "",
    fromPhotoURL: from?.photoURL || "",
    toEmail: to?.email || "",
    toName: to?.name || "",
    toUsername: to?.username || "",
    toPhotoURL: to?.photoURL || "",
    type,
    status: "pending",
    createdAt: Timestamp.now(),
  });
}

export async function getReceivedRequests(myUid: string) {
  const snap = await getDocs(
    query(
      collection(db, "friendRequests"),
      where("toUid", "==", myUid),
      where("status", "==", "pending"),
    ),
  );

  const requests = await Promise.all(
    snap.docs.map(async (d) => {
      const data = d.id ? { id: d.id, ...d.data() } : { ...d.data() };
      const req = data as any;

      // Backfill missing info for legacy requests
      if (!req.fromUsername || !req.fromPhotoURL) {
        const fromSnap = await getDoc(doc(db, "users", req.fromUid));
        if (fromSnap.exists()) {
          const fromData = fromSnap.data();
          req.fromName = req.fromName || fromData.name || "";
          req.fromUsername = req.fromUsername || fromData.username || "";
          req.fromPhotoURL = req.fromPhotoURL || fromData.photoURL || "";
        }
      }
      return req;
    }),
  );

  return requests;
}

interface FriendRequest {
  id: string;
  fromUid: string;
  toUid: string;
  status: "pending" | "accepted" | "rejected";
  createdAt: Date;
}

export async function getOutgoingRequests(myUid: string): Promise<any[]> {
  const q = query(
    collection(db, "friendRequests"),
    where("fromUid", "==", myUid),
  );

  const snapshot = await getDocs(q);

  const requests = await Promise.all(
    snapshot.docs.map(async (d) => {
      const data = d.id ? { id: d.id, ...d.data() } : { ...d.data() };
      const req = data as any;

      // Backfill missing info for legacy requests
      if (!req.toUsername || !req.toPhotoURL) {
        const toSnap = await getDoc(doc(db, "users", req.toUid));
        if (toSnap.exists()) {
          const toData = toSnap.data();
          req.toName = req.toName || toData.name || "";
          req.toUsername = req.toUsername || toData.username || "";
          req.toPhotoURL = req.toPhotoURL || toData.photoURL || "";
        }
      }

      return {
        ...req,
        createdAt: req.createdAt?.toDate?.() || new Date(req.createdAt),
      };
    }),
  );

  return requests;
}

export async function respondToRequest(
  id: string,
  status: "accepted" | "rejected",
) {
  await updateDoc(doc(db, "friendRequests", id), {
    status,
    respondedAt: Timestamp.now(),
  });
}

export async function grantTaskAccess(
  ownerUid: string,
  requestId: string,
  taskIds: string[],
) {
  await updateDoc(doc(db, "friendRequests", requestId), {
    status: "accepted",
    grantedTaskIds: taskIds,
  });
}

export async function searchUsers(term: string) {
  if (!term.trim()) return [];

  const termLower = term.toLowerCase();

  const emailQ = query(
    collection(db, "users"),
    where("emailLower", ">=", termLower),
    where("emailLower", "<=", termLower + "\uf8ff"),
  );

  const nameQ = query(
    collection(db, "users"),
    where("nameLower", ">=", termLower),
    where("nameLower", "<=", termLower + "\uf8ff"),
  );

  const [emailSnap, nameSnap] = await Promise.all([
    getDocs(emailQ),
    getDocs(nameQ),
  ]);

  const users = new Map();

  emailSnap.forEach((d) =>
    users.set(d.id, {
      uid: d.id,
      email: d.data().email,
      displayName: d.data().name || d.data().email,
      name: d.data().name,
      photoURL: d.data().photoURL,
      username: d.data().username,
    }),
  );

  nameSnap.forEach((d) =>
    users.set(d.id, {
      uid: d.id,
      email: d.data().email,
      displayName: d.data().name || d.data().email,
      name: d.data().name,
      photoURL: d.data().photoURL,
      username: d.data().username,
    }),
  );

  return [...users.values()];
}

// friends

export async function findUserByEmail(email: string) {
  const q = query(collection(db, "users"), where("email", "==", email));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const docSnap = snap.docs[0];
  return { uid: docSnap.id, email: docSnap.data().email };
}

export async function getSentRequests() {
  // In real usage, pass the current user's uid; for now we'll return empty
  return [];
}

export async function getIncomingRequests(myUid: string) {
  const qReq = query(
    collection(db, "friendRequests"),
    where("toUid", "==", myUid),
    where("status", "==", "pending"),
  );
  const [snap, meSnap] = await Promise.all([
    getDocs(qReq),
    getDoc(doc(db, "users", myUid)),
  ]);
  const myTasks = (meSnap.data()?.tasks || []).map((t: any) => ({
    id: t.id,
    title: t.title,
  }));
  const availableTaskIds = myTasks.map((t: any) => t.id);
  return snap.docs.map((d) => ({
    id: d.id,
    ...d.data(),
    availableTasks: myTasks,
    availableTaskIds,
  }));
}

export async function getMyFriends(myUid: string) {
  const qSent = query(
    collection(db, "friendRequests"),
    where("fromUid", "==", myUid),
    where("status", "==", "accepted"),
  );
  const qReceived = query(
    collection(db, "friendRequests"),
    where("toUid", "==", myUid),
    where("status", "==", "accepted"),
  );
  const [sSent, sReceived] = await Promise.all([
    getDocs(qSent),
    getDocs(qReceived),
  ]);
  const friendUids = new Set<string>();
  sSent.forEach((d) => friendUids.add(d.data().toUid));
  sReceived.forEach((d) => friendUids.add(d.data().fromUid));
  const users = await Promise.all(
    Array.from(friendUids).map(async (uid) => {
      const uSnap = await getDoc(doc(db, "users", uid));
      const u = uSnap.data() || {};
      return {
        uid,
        email: u.email || "",
        name: u.name || null,
        photoURL: u.photoURL || null,
        username: u.username || null,
      };
    }),
  );
  return users;
}

export async function unfollowUser(myUid: string, friendUid: string) {
  // Find "accepted" request from me to them
  const q1 = query(
    collection(db, "friendRequests"),
    where("fromUid", "==", myUid),
    where("toUid", "==", friendUid),
    where("status", "==", "accepted"),
  );

  // Find "accepted" request from them to me
  const q2 = query(
    collection(db, "friendRequests"),
    where("fromUid", "==", friendUid),
    where("toUid", "==", myUid),
    where("status", "==", "accepted"),
  );

  const [s1, s2] = await Promise.all([getDocs(q1), getDocs(q2)]);

  const deletes = [...s1.docs, ...s2.docs].map((d) => deleteDoc(d.ref));
  await Promise.all(deletes);
}

export async function getCategorizedFriends(myUid: string) {
  const qSent = query(
    collection(db, "friendRequests"),
    where("fromUid", "==", myUid),
  );
  const qReceived = query(
    collection(db, "friendRequests"),
    where("toUid", "==", myUid),
  );

  const [sSent, sReceived] = await Promise.all([
    getDocs(qSent),
    getDocs(qReceived),
  ]);

  // Handle potentially duplicate/stale requests if any
  const sentMap = new Map();
  sSent.forEach((d) => {
    const data = d.data();
    if (data.status !== "rejected")
      sentMap.set(data.toUid, { id: d.id, ...data });
  });

  const receivedMap = new Map();
  sReceived.forEach((d) => {
    const data = d.data();
    if (data.status !== "rejected")
      receivedMap.set(data.fromUid, { id: d.id, ...data });
  });

  const followingUids = Array.from(sentMap.keys());
  const followerUids = Array.from(receivedMap.keys());

  const fetchProfiles = async (uids: string[], sourceMap: Map<string, any>) => {
    return Promise.all(
      uids.map(async (uid) => {
        const uSnap = await getDoc(doc(db, "users", uid));
        const u = uSnap.data() || {};
        const requestData = sourceMap.get(uid);
        return {
          uid,
          email: u.email || "",
          name: u.name || null,
          photoURL: u.photoURL || null,
          username: u.username || null,
          requestId: requestData?.id,
          status: requestData?.status,
        };
      }),
    );
  };

  const [following, followers] = await Promise.all([
    fetchProfiles(followingUids, sentMap),
    fetchProfiles(followerUids, receivedMap),
  ]);

  // Connections are mutual accepted follows
  const connections = following.filter(
    (f) =>
      f.status === "accepted" && receivedMap.get(f.uid)?.status === "accepted",
  );

  return { following, followers, connections };
}

const PROFILE_CACHE_TTL_MS = 60 * 1000;
const profileCache = new Map<string, { data: any; expiresAt: number }>();
const profileInFlight = new Map<string, Promise<any>>();
const taskDocCache = new Map<string, { data: any; expiresAt: number }>();

export async function getUserProfile(uid: string) {
  if (!uid) return null;
  const now = Date.now();
  const cached = profileCache.get(uid);
  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  const existingPromise = profileInFlight.get(uid);
  if (existingPromise) {
    return existingPromise;
  }

  const promise = (async () => {
    try {
      const snap = await getDoc(doc(db, "users", uid));
      if (!snap.exists()) {
        profileCache.set(uid, { data: null, expiresAt: Date.now() + PROFILE_CACHE_TTL_MS });
        return null;
      }
      const d = snap.data() as any;
      const result = {
        uid,
        email: d.email,
        name: d.name || null,
        photoURL: d.photoURL || null,
        displayName: d.name || d.email,
        username: d.username || null,
        bio: d.bio || null,
        location: d.location || null,
        socialLinks: d.socialLinks || {},
      };
      profileCache.set(uid, {
        data: result,
        expiresAt: Date.now() + PROFILE_CACHE_TTL_MS,
      });
      return result;
    } finally {
      profileInFlight.delete(uid);
    }
  })();

  profileInFlight.set(uid, promise);
  return promise;
}

export async function getViewableTasksByFriend(
  friendUid: string,
  viewerUid: string,
) {
  const friendDoc = await getDoc(doc(db, "users", friendUid));

  if (!friendDoc.exists()) return [];

  const grantsSnap = await getDocs(
    query(
      collection(db, "users", friendUid, "grants"),
      where("viewerUid", "==", viewerUid),
    ),
  );

  const grantedIds = new Set<string>();
  grantsSnap.forEach((g) =>
    (g.data().taskIds || []).forEach((id: string) => grantedIds.add(id)),
  );

  const tasksSnap = await getDocs(collection(db, "users", friendUid, "tasks"));

  const tasks = await Promise.all(
    tasksSnap.docs
      .filter((d) => {
        const t = d.data();
        return t.visibility === "public" || grantedIds.has(t.id);
      })
      .map(async (d) => {
        const task = d.data() as any;

        // 🔥 Get last 1 history entry
        const lastHistorySnap = await getDocs(
          query(
            collection(db, "users", friendUid, "tasks", task.id, "history"),
            orderBy("timestamp", "desc"),
            limit(1),
          ),
        );

        let lastUpdateDate: string | null = null;

        if (!lastHistorySnap.empty) {
          const h = lastHistorySnap.docs[0].data();
          lastUpdateDate = h.date;
        }

        return {
          ...task,
          history: lastUpdateDate
            ? [{ date: lastUpdateDate }] // ✅ minimal history for streak checks
            : [],
        };
      }),
  );

  return tasks;
}

export async function updateHistoryEntry(
  uid: string,
  taskId: string,
  historyId: string,
  updates: Partial<TaskHistoryEntry>,
) {
  const ref = doc(db, "users", uid, "tasks", taskId, "history", historyId);
  await updateDoc(ref, updates);
}

// =========================================================
// ✅ COMMUNITY INDEX HELPERS (IDs only)
// =========================================================

/**
 * Document shape in communityIndex:
 * {
 *   userId: string,
 *   taskId: string,
 *   historyId: string,
 *   createdAt: Timestamp
 * }
 */

export async function addToCommunityIndex(
  userId: string,
  taskId: string,
  historyId: string,
) {
  await addDoc(collection(db, "communityIndex"), {
    userId,
    taskId,
    historyId,
    createdAt: Timestamp.now(),
  });
}

export async function removeFromCommunityIndex(
  userId: string,
  taskId: string,
  historyId: string,
) {
  const qRef = query(
    collection(db, "communityIndex"),
    where("userId", "==", userId),
    where("taskId", "==", taskId),
    where("historyId", "==", historyId),
  );

  const snap = await getDocs(qRef);
  await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
}

const usernameCache = new Map<string, { data: any; expiresAt: number }>();

export async function findUserByUsername(username: string) {
  if (!username) return null;
  const clean = username.trim();
  const cleanLower = clean.toLowerCase();

  const cached = usernameCache.get(cleanLower);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  try {
    // Run exact, lowercase, and registry lookups in parallel (1 round-trip instead of 4 sequential)
    const [snap1, snap2, uSnap] = await Promise.all([
      getDocs(query(collection(db, "users"), where("username", "==", clean))),
      getDocs(
        query(collection(db, "users"), where("usernameLower", "==", cleanLower)),
      ),
      getDoc(doc(db, "usernames", cleanLower)),
    ]);

    let found: any = null;
    if (!snap1.empty) {
      const docSnap = snap1.docs[0];
      found = { uid: docSnap.id, ...docSnap.data() };
    } else if (!snap2.empty) {
      const docSnap = snap2.docs[0];
      found = { uid: docSnap.id, ...docSnap.data() };
    } else if (uSnap.exists()) {
      const uid = uSnap.data()?.uid;
      if (uid) {
        const userSnap = await getDoc(doc(db, "users", uid));
        if (userSnap.exists()) {
          found = { uid: userSnap.id, ...userSnap.data() };
        }
      }
    }

    if (found) {
      usernameCache.set(cleanLower, {
        data: found,
        expiresAt: Date.now() + PROFILE_CACHE_TTL_MS,
      });
      return found;
    }
  } catch (err) {
    console.error("Error in findUserByUsername:", err);
  }

  return null;
}

export async function getCommunityPostsByUser(uid: string) {
  try {
    let snap;
    try {
      const q = query(
        collection(db, "communityIndex"),
        where("userId", "==", uid),
        orderBy("createdAt", "desc"),
        limit(20),
      );
      snap = await getDocs(q);
    } catch {
      // Fallback query without composite index requirement
      const fallbackQuery = query(
        collection(db, "communityIndex"),
        where("userId", "==", uid),
        limit(20),
      );
      snap = await getDocs(fallbackQuery);
    }

    const posts = await Promise.all(
      snap.docs.map(async (d) => {
        try {
          const { userId, taskId, historyId } = d.data();
          const post = await getCommunityPostByReference(userId, taskId, historyId);
          if (!post) return null;
          return { ...post, id: d.id, createdAt: d.data().createdAt };
        } catch {
          return null;
        }
      }),
    );

    return posts
      .filter(Boolean)
      .sort((a, b) => {
        const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : new Date(a.createdAt || 0).getTime();
        const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : new Date(b.createdAt || 0).getTime();
        return timeB - timeA;
      });
  } catch (err) {
    console.error("Error fetching community posts for user:", err);
    return [];
  }
}

export async function getCommunityPostById(communityIndexId: string) {
  const indexDoc = await getDoc(doc(db, "communityIndex", communityIndexId));
  if (!indexDoc.exists()) return null;

  const { userId, taskId, historyId } = indexDoc.data();
  const post = await getCommunityPostByReference(userId, taskId, historyId);
  if (!post) return null;

  return { ...post, id: communityIndexId };
}

/**
 * Paginated index fetch (IDs only)
 */
export async function getCommunityIndexPage(
  pageSize = 10,
  lastDoc?: QueryDocumentSnapshot,
) {
  let qRef = query(
    collection(db, "communityIndex"),
    orderBy("createdAt", "desc"),
    limit(pageSize),
  );

  if (lastDoc) {
    qRef = query(
      collection(db, "communityIndex"),
      orderBy("createdAt", "desc"),
      startAfter(lastDoc),
      limit(pageSize),
    );
  }

  const snap = await getDocs(qRef);
  const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as any);

  return {
    index: docs, // [{id, userId, taskId, historyId, createdAt}]
    lastDoc: snap.docs[snap.docs.length - 1] || null,
    hasMore: snap.docs.length === pageSize,
  };
}

/**
 * Given refs (userId, taskId, historyId), fetch full data.
 * Returns null if anything is missing.
 */
export async function getCommunityPostByReference(
  userId: string,
  taskId: string,
  historyId: string,
) {
  const now = Date.now();
  const taskCacheKey = `${userId}_${taskId}`;
  const cachedTask = taskDocCache.get(taskCacheKey);

  const [userProfile, taskData, histSnap] = await Promise.all([
    getUserProfile(userId),
    cachedTask && cachedTask.expiresAt > now
      ? Promise.resolve(cachedTask.data)
      : getDoc(doc(db, "users", userId, "tasks", taskId)).then((snap) => {
          const data = snap.exists() ? snap.data() : null;
          taskDocCache.set(taskCacheKey, {
            data,
            expiresAt: Date.now() + PROFILE_CACHE_TTL_MS,
          });
          return data;
        }),
    getDoc(doc(db, "users", userId, "tasks", taskId, "history", historyId)),
  ]);

  if (!userProfile || !taskData || !histSnap.exists()) {
    return null;
  }

  const update = histSnap.data();

  return {
    uid: userId,
    name: userProfile.name || null,
    username: userProfile.username || null,
    email: userProfile.email || "",
    photoURL: userProfile.photoURL || null,
    task: taskData,
    update: {
      id: histSnap.id,
      ...update,
      likes: update?.likes || [],
      commentsCount: update?.commentsCount || 0,
    },
    createdAt: update?.date || "",
  };
}

/* =========================================================
   ✅ COMMUNITY INTERACTIONS (Likes & Comments)
   ========================================================= */

export async function toggleCommunityPostLike(
  postOwnerUid: string,
  taskId: string,
  historyId: string,
  myUid: string,
  isLiked: boolean,
) {
  const ref = doc(
    db,
    "users",
    postOwnerUid,
    "tasks",
    taskId,
    "history",
    historyId,
  );
  if (isLiked) {
    // If currently liked, we want to UNLIKE -> remove from array
    await updateDoc(ref, {
      likes: arrayRemove(myUid),
    });
  } else {
    // If not liked, we want to LIKE -> add to array
    await updateDoc(ref, {
      likes: arrayUnion(myUid),
    });
  }
}

export async function addCommunityPostComment(
  postOwnerUid: string,
  taskId: string,
  historyId: string,
  commentData: {
    uid: string;
    text: string;
    username?: string;
    photoURL?: string;
  },
) {
  // 1. Add comment to subcollection
  const commentsRef = collection(
    db,
    "users",
    postOwnerUid,
    "tasks",
    taskId,
    "history",
    historyId,
    "comments",
  );

  await addDoc(commentsRef, {
    ...commentData,
    text: sanitizeText(commentData.text, 1000),
    createdAt: Timestamp.now(),
  });

  // 2. Increment comment count on parent doc
  const parentRef = doc(
    db,
    "users",
    postOwnerUid,
    "tasks",
    taskId,
    "history",
    historyId,
  );

  await updateDoc(parentRef, {
    commentsCount: increment(1),
  });
}

export async function getCommunityPostComments(
  postOwnerUid: string,
  taskId: string,
  historyId: string,
) {
  if (!postOwnerUid || !taskId || !historyId) return []; // ✅ Safety check

  const commentsRef = collection(
    db,
    "users",
    postOwnerUid,
    "tasks",
    taskId,
    "history",
    historyId,
    "comments",
  );

  const q = query(commentsRef, orderBy("createdAt", "asc"));
  const snap = await getDocs(q);

  return snap.docs.map((d) => ({
    id: d.id,
    ...d.data(),
    createdAt: (d.data().createdAt as Timestamp).toDate(),
  }));
}

/* =========================================================
   ✅ USERNAME SYSTEM
   ========================================================= */

export async function checkUsernameAvailable(
  username: string,
): Promise<boolean> {
  const cleanUsername = username.toLowerCase().trim();
  if (cleanUsername.length < 3) return false;

  const ref = doc(db, "usernames", cleanUsername);
  const snap = await getDoc(ref);
  return !snap.exists();
}

export async function claimUsername(uid: string, username: string) {
  const cleanUsername = username.toLowerCase().trim();

  // 1. Check availability again (safety)
  const usernameRef = doc(db, "usernames", cleanUsername);
  const userRef = doc(db, "users", uid);

  // We should ideally use a transaction here, but for simplicity in this MVP:
  const snap = await getDoc(usernameRef);
  if (snap.exists()) {
    throw new Error("Username already taken");
  }

  // 2. Reserve username
  await setDoc(usernameRef, { uid });

  // 3. Update user profile
  await updateDoc(userRef, {
    username: username, // Display version
    usernameLower: cleanUsername, // Search/Index version
  });
}

export async function getUserByUsername(username: string) {
  const cleanUsername = username.toLowerCase().trim();
  const usernameRef = doc(db, "usernames", cleanUsername);
  const usernameSnap = await getDoc(usernameRef);

  if (!usernameSnap.exists()) return null;

  const { uid } = usernameSnap.data() as { uid: string };
  return getUserProfile(uid);
}

/* =========================================================
   ✅ CHAT / MESSAGING
========================================================= */

export async function getOrCreateConversation(
  myUid: string,
  friendUid: string,
) {
  const participantUids = [myUid, friendUid].sort();
  const q = query(
    collection(db, "conversations"),
    where("participantUids", "==", participantUids),
  );

  const snap = await getDocs(q);
  if (!snap.empty) {
    return snap.docs[0].id;
  }

  const docRef = await addDoc(collection(db, "conversations"), {
    participantUids,
    updatedAt: Timestamp.now(),
    lastMessage: "",
    lastMessageAt: Timestamp.now(),
  });

  return docRef.id;
}

export async function sendMessage(
  convId: string,
  senderId: string,
  text: string,
  photoURL?: string,
) {
  const cleanText = sanitizeText(text, 2000);
  const messageData = {
    senderId,
    text: cleanText,
    photoURL: photoURL || null,
    createdAt: Timestamp.now(),
  };

  await addDoc(
    collection(db, "conversations", convId, "messages"),
    messageData,
  );

  // Update conversation summary
  const convRef = doc(db, "conversations", convId);
  await updateDoc(convRef, {
    lastMessage: cleanText || (photoURL ? "Photo" : ""),
    lastMessageAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  });
}

export async function getConversations(uid: string) {
  const q = query(
    collection(db, "conversations"),
    where("participantUids", "array-contains", uid),
    orderBy("updatedAt", "desc"),
  );

  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export function subscribeToMessages(
  convId: string,
  callback: (messages: any[]) => void,
) {
  const q = query(
    collection(db, "conversations", convId, "messages"),
    orderBy("createdAt", "asc"),
    limit(100),
  );

  return onSnapshot(q, (snap: any) => {
    const messages = snap.docs.map((d: any) => ({ id: d.id, ...d.data() }));
    callback(messages);
  });
}
