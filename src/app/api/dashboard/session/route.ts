import { NextRequest, NextResponse } from "next/server";
import {
  dashboardConfigured,
  dashboardCookieName,
  isDashboardAuthorized,
  setDashboardCookie,
  verifyDashboardPassword,
} from "@/lib/dashboard-auth";

export async function GET(req: NextRequest) {
  return NextResponse.json({ configured: dashboardConfigured(), authenticated: isDashboardAuthorized(req) });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({})) as { password?: string };
  if (!verifyDashboardPassword(body.password || "")) {
    return NextResponse.json({ error: "Invalid dashboard access secret" }, { status: 401 });
  }
  return setDashboardCookie(NextResponse.json({ authenticated: true }));
}

export async function DELETE() {
  const response = NextResponse.json({ authenticated: false });
  response.cookies.set(dashboardCookieName, "", { httpOnly: true, sameSite: "strict", path: "/", maxAge: 0 });
  return response;
}
