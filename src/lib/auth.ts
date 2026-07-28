import { NextRequest, NextResponse } from "next/server";

export function requireActionAuth(req: NextRequest): NextResponse | null {
  const secret = process.env.GPT_ACTION_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "Server misconfigured: GPT_ACTION_SECRET missing" },
      { status: 500 },
    );
  }
  const header = req.headers.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token || token !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}

export function jsonOk<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data, init);
}

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}
