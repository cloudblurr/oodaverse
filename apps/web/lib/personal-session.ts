import type { Session } from "@/lib/session/types";

export const PERSONAL_USER_ID = "personal-user";

export function isPersonalMode(): boolean {
  return process.env.PERSONAL_MODE === "true";
}

export function getPersonalSession(): Session {
  return {
    created: 0,
    authProvider: "github",
    user: {
      id: PERSONAL_USER_ID,
      username: process.env.PERSONAL_USERNAME ?? "domo",
      email: process.env.PERSONAL_EMAIL ?? "personal@localhost",
      avatar: "",
      name: process.env.PERSONAL_NAME ?? "Personal User",
    },
  };
}
