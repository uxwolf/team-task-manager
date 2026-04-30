import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "./auth";

export interface AuthenticatedRequest extends NextRequest {
  userId: string;
  userEmail: string;
}

export async function authenticate(request: NextRequest): Promise<{ userId: string; userEmail: string } | NextResponse> {
  const authHeader = request.headers.get("authorization");

  if (!authHeader?.startsWith("Bearer ")) {
    return NextResponse.json({ error: "Unauthorized: No token provided" }, { status: 401 });
  }

  const token = authHeader.split(" ")[1];
  const payload = verifyToken(token);

  if (!payload) {
    return NextResponse.json({ error: "Unauthorized: Invalid token" }, { status: 401 });
  }

  return { userId: payload.userId, userEmail: payload.email };
}
