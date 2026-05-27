import "server-only";

import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { users } from "@/lib/db/schema";
import {
  getPersonalSession,
  isPersonalMode,
  PERSONAL_USER_ID,
} from "@/lib/personal-session";

export { getPersonalSession, isPersonalMode, PERSONAL_USER_ID };

export async function ensurePersonalUser(): Promise<void> {
  if (!isPersonalMode()) {
    return;
  }

  const session = getPersonalSession();
  await db
    .insert(users)
    .values({
      id: session.user.id,
      username: session.user.username,
      email: session.user.email,
      name: session.user.name,
      avatarUrl: session.user.avatar,
      emailVerified: true,
      isAdmin: true,
      updatedAt: new Date(),
      lastLoginAt: new Date(),
    })
    .onConflictDoUpdate({
      target: users.id,
      set: {
        username: session.user.username,
        email: session.user.email,
        name: session.user.name,
        avatarUrl: session.user.avatar,
        emailVerified: true,
        isAdmin: true,
        updatedAt: new Date(),
        lastLoginAt: new Date(),
      },
    });
}

export async function personalUserExists(userId: string): Promise<boolean> {
  if (!isPersonalMode() || userId !== PERSONAL_USER_ID) {
    return false;
  }

  await ensurePersonalUser();
  const result = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  return result.length > 0;
}
