import { NextResponse } from "next/server";
import { ADMIN_COOKIE, passwordMatches, sessionToken } from "../../../../src/lib/admin-auth";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  // shortcut: no attempt rate limit, so ADMIN_PASSWORD must be long and random; add one if the panel goes public
  if (typeof body.password !== "string" || !(await passwordMatches(body.password)))
    return NextResponse.json({ error: process.env.ADMIN_PASSWORD ? "Wrong password" : "Admin is closed: ADMIN_PASSWORD is not set" }, { status: 401 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, (await sessionToken())!, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
