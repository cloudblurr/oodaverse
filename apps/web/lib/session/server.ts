import type { NextRequest } from "next/server";
import type { Session } from "./types";
import { auth } from "@/lib/auth/config";
import {
  ensurePersonalUser,
  getPersonalSession,
  isPersonalMode,
} from "@/lib/personal-mode";

function extractUsername(user: {
  name?: string | null;
  [key: string]: unknown;
}): string {
  if (typeof user.username === "string" && user.username) {
    return user.username;
  }
  return user.name ?? "";
}

export async function getSessionFromReq(
  req: NextRequest,
): Promise<Session | undefined> {
  if (isPersonalMode()) {
    await ensurePersonalUser();
    return getPersonalSession();
  }

  const baSession = await auth.api.getSession({
    headers: req.headers,
  });

  if (!baSession?.user) {
    return undefined;
  }

  return {
    created: baSession.session.createdAt.getTime(),
    authProvider: "vercel",
    user: {
      id: baSession.user.id,
      username: extractUsername(baSession.user),
      email: baSession.user.email ?? undefined,
      avatar: baSession.user.image ?? "",
      name: baSession.user.name ?? undefined,
    },
  };
}
