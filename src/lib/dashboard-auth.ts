import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

export const dashboardCookieName = "conversion_status_dashboard";

function tokenFor(secret: string) {
  return createHmac("sha256", secret).update("conversion-status-sheets-dashboard-v1").digest("hex");
}

function equal(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function dashboardConfigured() {
  return Boolean(process.env.DASHBOARD_ACCESS_SECRET);
}

export function verifyDashboardPassword(password: string) {
  const secret = process.env.DASHBOARD_ACCESS_SECRET;
  return Boolean(secret && password && equal(password, secret));
}

export function isDashboardAuthorized(req: NextRequest) {
  const secret = process.env.DASHBOARD_ACCESS_SECRET;
  const cookie = req.cookies.get(dashboardCookieName)?.value || "";
  return Boolean(secret && cookie && equal(cookie, tokenFor(secret)));
}

export function requireDashboardAuth(req: NextRequest): NextResponse | null {
  if (!dashboardConfigured()) return NextResponse.json({ error: "Dashboard access is not configured" }, { status: 503 });
  if (!isDashboardAuthorized(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return null;
}

export function setDashboardCookie(response: NextResponse) {
  const secret = process.env.DASHBOARD_ACCESS_SECRET!;
  response.cookies.set(dashboardCookieName, tokenFor(secret), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
  return response;
}
