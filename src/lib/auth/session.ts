import { getIronSession, SessionOptions } from "iron-session";
import { cookies } from "next/headers";
import { config } from "@/lib/config";

export interface SessionData {
  userId?: string;
  guestId?: string;
  guestToken?: string;
  email?: string;
  role?: "user" | "master_admin";
  isLoggedIn: boolean;
}

export const sessionOptions: SessionOptions = {
  password: config.sessionSecret,
  cookieName: "hitmeup_session",
  cookieOptions: {
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30,
  },
};

export async function getSession() {
  const cookieStore = await cookies();
  return getIronSession<SessionData>(cookieStore, sessionOptions);
}

export async function requireUser() {
  const session = await getSession();
  if (!session.isLoggedIn || !session.userId) {
    return null;
  }
  return session;
}

export async function requireAdmin() {
  const session = await requireUser();
  if (!session || session.role !== "master_admin") {
    return null;
  }
  return session;
}
