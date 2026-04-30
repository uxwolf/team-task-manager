"use client";

import { useEffect, useState } from "react";

interface Stats {
  totalTasks: number;
  todoTasks: number;
  inProgressTasks: number;
  doneTasks: number;
  overdueTasks: number;
  totalProjects: number;
}

interface Task {
  id: string;
  title: string;
  status: string;
  dueDate: string | null;
  project: { id: string; name: string };
  assignee: { id: string; name: string } | null;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentTasks, setRecentTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchDashboard() {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch("/api/dashboard", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (res.ok) {
          const data = await res.json();
          setStats(data.stats);
          setRecentTasks(data.recentTasks);
        }
      } catch {
        console.error("Failed to fetch dashboard");
      } finally {
        setLoading(false);
      }
    }

    fetchDashboard();
  }, []);

  const statusColors: Record<string, string> = {
    TODO: "bg-gray-100 text-gray-700",
    IN_PROGRESS: "bg-blue-100 text-blue-700",
    DONE: "bg-green-100 text-green-700",
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Dashboard</h1>

      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
          <StatCard label="Projects" value={stats.totalProjects} color="bg-violet-100 text-violet-700" />
          <StatCard label="Total Tasks" value={stats.totalTasks} color="bg-gray-100 text-gray-700" />
          <StatCard label="To Do" value={stats.todoTasks} color="bg-yellow-100 text-yellow-700" />
          <StatCard label="In Progress" value={stats.inProgressTasks} color="bg-blue-100 text-blue-700" />
          <StatCard label="Done" value={stats.doneTasks} color="bg-green-100 text-green-700" />
          <StatCard label="Overdue" value={stats.overdueTasks} color="bg-red-100 text-red-700" />
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold">Recent Tasks</h2>
        </div>
        <div className="divide-y divide-gray-200">
          {recentTasks.length === 0 ? (
            <p className="p-6 text-gray-500 text-center">No tasks yet</p>
          ) : (
            recentTasks.map((task) => (
              <div key={task.id} className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-medium">{task.title}</p>
                  <p className="text-sm text-gray-500">
                    {task.project.name}
                    {task.assignee && ` • Assigned to ${task.assignee.name}`}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {task.dueDate && new Date(task.dueDate) < new Date() && task.status !== "DONE" && (
                    <span className="text-xs text-red-600">Overdue</span>
                  )}
                  <span className={`px-2 py-1 rounded text-xs font-medium ${statusColors[task.status]}`}>
                    {task.status.replace("_", " ")}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className={`p-4 rounded-xl ${color}`}>
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-sm opacity-80">{label}</p>
    </div>
  );
}
