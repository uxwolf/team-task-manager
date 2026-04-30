import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { authenticate } from "@/lib/middleware";
import { membershipSchema } from "@/lib/validations";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  const auth = await authenticate(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { projectId } = await params;

    const membership = await prisma.membership.findFirst({
      where: { projectId, userId: auth.userId },
    });

    if (!membership) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const members = await prisma.membership.findMany({
      where: { projectId },
      include: { user: { select: { id: true, name: true, email: true } } },
    });

    return NextResponse.json({ members });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  const auth = await authenticate(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { projectId } = await params;

    const adminMembership = await prisma.membership.findFirst({
      where: { projectId, userId: auth.userId, role: "ADMIN" },
    });

    if (!adminMembership) {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }

    const body = await request.json();
    const validation = membershipSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation failed", details: validation.error.issues },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({ where: { email: validation.data.email } });
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const existingMembership = await prisma.membership.findUnique({
      where: { userId_projectId: { userId: user.id, projectId } },
    });

    if (existingMembership) {
      return NextResponse.json({ error: "User is already a member" }, { status: 409 });
    }

    const membership = await prisma.membership.create({
      data: {
        userId: user.id,
        projectId,
        role: validation.data.role,
      },
      include: { user: { select: { id: true, name: true, email: true } } },
    });

    return NextResponse.json({ membership }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  const auth = await authenticate(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { projectId } = await params;
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json({ error: "userId is required" }, { status: 400 });
    }

    const adminMembership = await prisma.membership.findFirst({
      where: { projectId, userId: auth.userId, role: "ADMIN" },
    });

    if (!adminMembership) {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }

    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (project?.ownerId === userId) {
      return NextResponse.json({ error: "Cannot remove the project owner" }, { status: 400 });
    }

    await prisma.membership.delete({
      where: { userId_projectId: { userId, projectId } },
    });

    return NextResponse.json({ message: "Member removed" });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
