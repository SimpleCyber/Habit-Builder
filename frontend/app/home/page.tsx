"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { useRouter } from "next/navigation";

// Auth + Tasks hooks
import { useAuth } from "@/hooks/use-auth";
import { useTasksContext } from "@/hooks/use-tasks-context";

// Views & Modals
import { MainView } from "@/components/views/main-view";
import { TaskDetailView } from "@/components/views/task-detail-view";
import { TaskModal } from "@/components/modals/task-modal";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

// Types
import type { Task, TaskHistoryEntry } from "@/lib/types";

export default function HomePage() {
  const router = useRouter();

  // ✅ Auth
  const { user, loading: authLoading } = useAuth();

  // ✅ Tasks & Histories from Global Context
  const {
    tasks,
    histories,
    loading: tasksLoading,
    histLoading,
    addTask,
    deleteTask,
    updateTask,
    refreshHistories,
  } = useTasksContext();

  // ✅ UI state
  const [currentTaskId, setCurrentTaskId] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showMaxTasks, setShowMaxTasks] = useState(false);
  const searchParams = useSearchParams();
  const [darkMode, setDarkMode] = useState(false);

  // Redirect if unauthenticated
  useEffect(() => {
    if (!authLoading && !user) router.push("/");
  }, [user, authLoading, router]);

  // Load dark mode preference
  useEffect(() => {
    const isDark = localStorage.getItem("darkMode") === "true";
    setDarkMode(isDark);
    if (isDark) document.documentElement.classList.add("dark");
  }, []);

  const toggleDarkMode = () => {
    const next = !darkMode;
    setDarkMode(next);
    localStorage.setItem("darkMode", String(next));
    document.documentElement.classList.toggle("dark");
  };

  const handleOpenTask = (taskId: string) => setCurrentTaskId(taskId);
  const handleCloseTask = () => setCurrentTaskId(null);

  const handleOpenAddModal = useCallback(() => {
    if (tasks.length >= 5) {
      setShowMaxTasks(true);
    } else {
      setShowAddModal(true);
    }
  }, [tasks.length]);

  // ✅ Listen for global Add trigger from MobileNav (in layout.tsx)
  useEffect(() => {
    const handleTrigger = () => handleOpenAddModal();
    window.addEventListener("open-add-task", handleTrigger);
    return () => window.removeEventListener("open-add-task", handleTrigger);
  }, [handleOpenAddModal]);

  // ✅ Check for URL param trigger
  useEffect(() => {
    if (searchParams.get("action") === "add-task") {
      handleOpenAddModal();
      // Remove the param without full reload
      const url = new URL(window.location.href);
      url.searchParams.delete("action");
      window.history.replaceState({}, "", url.toString());
    }
  }, [searchParams, handleOpenAddModal]);

  // ✅ New task payload
  const handleAddTask = async (
    task: Omit<Task, "id" | "createdAt" | "streak" | "lastUpdate">,
  ) => {
    await addTask(task);
    setShowAddModal(false);
  };

  const handleEditTask = async (
    taskData: Omit<Task, "id" | "createdAt" | "history" | "iconBg">,
  ) => {
    if (!currentTaskId) return;
    await updateTask(currentTaskId, taskData);
    setShowEditModal(false);
  };

  const handleDeleteTask = async (taskId: string) => {
    await deleteTask(taskId);
    setCurrentTaskId(null);
  };

  // Helper to refresh the currently open task’s history (after check-in)
  const handleRefresh = async () => {
    if (!user || !currentTaskId) return;
    await refreshHistories([currentTaskId]);
  };

  const currentTask = useMemo(
    () => (tasks ? tasks.find((t: Task) => t.id === currentTaskId) : null),
    [tasks, currentTaskId],
  );

  // On desktop master-detail, default to the first task when none is explicitly selected
  const desktopTask = currentTask || tasks[0] || null;
  const activeEditTask = currentTask || desktopTask;

  // Non-blocking Loading state: Only block screen if zero cached data exists
  const isInitialTasksLoading = tasksLoading && tasks.length === 0;

  if ((authLoading && !user) || isInitialTasksLoading) {
    return (
      <div className="p-4 sm:p-6 space-y-4 max-w-2xl mx-auto lg:max-w-none animate-pulse">
        <div className="h-14 rounded-2xl bg-muted" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-4">
            <div className="h-24 rounded-2xl bg-muted" />
            <div className="h-24 rounded-2xl bg-muted" />
            <div className="h-24 rounded-2xl bg-muted" />
          </div>
          <div className="hidden lg:block lg:col-span-7 space-y-4">
            <div className="h-44 rounded-2xl bg-muted" />
            <div className="h-64 rounded-2xl bg-muted" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Mobile & Tablet (< lg): Single-pane list -> detail flow */}
      <div className="lg:hidden">
        {!currentTaskId ? (
          <MainView
            tasks={tasks}
            histories={histories}
            onOpenTask={handleOpenTask}
            onOpenAddModal={handleOpenAddModal}
            darkMode={darkMode}
            onToggleDarkMode={toggleDarkMode}
          />
        ) : currentTask ? (
          <TaskDetailView
            key={currentTask.id}
            task={currentTask}
            history={histories[currentTask.id] || []}
            uid={user!.uid}
            onDelete={() => handleDeleteTask(currentTask.id)}
            onClose={handleCloseTask}
            onUpdate={updateTask}
            onHome={() => router.push("/home")}
            onRefresh={handleRefresh}
            onEdit={() => setShowEditModal(true)}
          />
        ) : null}
      </div>

      {/* Desktop (lg+): Expanded Master-Detail split workspace */}
      <div className="hidden lg:flex h-screen overflow-hidden">
        <div className="w-[340px] xl:w-[390px] 2xl:w-[430px] shrink-0 border-r border-zinc-200 dark:border-zinc-800 overflow-y-auto">
          <MainView
            tasks={tasks}
            histories={histories}
            onOpenTask={handleOpenTask}
            onOpenAddModal={handleOpenAddModal}
            darkMode={darkMode}
            onToggleDarkMode={toggleDarkMode}
            selectedTaskId={desktopTask?.id || null}
          />
        </div>

        <div className="flex-1 min-w-0 overflow-y-auto">
          {desktopTask ? (
            <TaskDetailView
              key={desktopTask.id}
              embedded
              task={desktopTask}
              history={histories[desktopTask.id] || []}
              uid={user!.uid}
              onDelete={() => handleDeleteTask(desktopTask.id)}
              onClose={handleCloseTask}
              onUpdate={updateTask}
              onHome={() => router.push("/home")}
              onRefresh={async () => {
                if (!user) return;
                await refreshHistories([desktopTask.id]);
              }}
              onEdit={() => {
                setCurrentTaskId(desktopTask.id);
                setShowEditModal(true);
              }}
            />
          ) : (
            <div className="h-full flex flex-col items-center justify-center p-10 text-center">
              <div className="glass-effect rounded-3xl p-10 max-w-md space-y-4">
                <h2 className="text-2xl font-bold">Welcome to HabitX</h2>
                <p className="text-sm text-muted-foreground">
                  Create your first daily habit to track streaks, post check-ins,
                  and visualize your monthly progress.
                </p>
                <Button onClick={handleOpenAddModal} className="rounded-full px-6">
                  Create Your First Habit
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ✅ TASK MODALS */}
      {showAddModal && (
        <TaskModal
          onClose={() => setShowAddModal(false)}
          onSave={handleAddTask}
          maxTasks={tasks.length >= 5}
        />
      )}

      {showEditModal && activeEditTask && (
        <TaskModal
          task={activeEditTask}
          onClose={() => setShowEditModal(false)}
          onSave={handleEditTask}
        />
      )}

      <Dialog open={showMaxTasks} onOpenChange={setShowMaxTasks}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Limit Reached</DialogTitle>
            <DialogDescription>
              You've hit the 5-habit limit. Please complete or delete an
              existing habit to start a new journey.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button onClick={() => setShowMaxTasks(false)} className="w-full">
              Got it
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
