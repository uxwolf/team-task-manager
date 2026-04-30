import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { authenticate } from "@/lib/middleware";

export async function GET(request: NextRequest) {
  const auth = await authenticate(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const now = new Date();

    const projectIds = await prisma.project.findMany({
      where: {
        OR: [
          { ownerId: auth.userId },
          { memberships: { some: { userId: auth.userId } } },
        ],
      },
      select: { id: true },
    });

    const projectIdList = projectIds.map((p) => p.id);

    const [totalTasks, todoTasks, inProgressTasks, doneTasks, overdueTasks] = await Promise.all([
      prisma.task.count({ where: { projectId: { in: projectIdList } } }),
      prisma.task.count({ where: { projectId: { in: projectIdList }, status: "TODO" } }),
      prisma.task.count({ where: { projectId: { in: projectIdList }, status: "IN_PROGRESS" } }),
      prisma.task.count({ where: { projectId: { in: projectIdList }, status: "DONE" } }),
      prisma.task.count({
        where: {
          projectId: { in: projectIdList },
          dueDate: { lt: now },
          status: { not: "DONE" },
        },
      }),
    ]);

    const recentTasks = await prisma.task.findMany({
      where: { projectId: { in: projectIdList } },
      include: {
        project: { select: { id: true, name: true } },
        assignee: { select: { id: true, name: true } },
      },
      orderBy: { updatedAt: "desc" },
      take: 10,
    });

    const projects = await prisma.project.count({
      where: {
        OR: [
          { ownerId: auth.userId },
          { memberships: { some: { userId: auth.userId } } },
        ],
      },
    });

    return NextResponse.json({
      stats: {
        totalTasks,
        todoTasks,
        inProgressTasks,
        doneTasks,
        overdueTasks,
        totalProjects: projects,
      },
      recentTasks,
    });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
