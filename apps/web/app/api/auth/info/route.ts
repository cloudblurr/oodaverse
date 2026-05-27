import type { NextRequest } from "next/server";
import { hasGitHubAccount as checkGitHubLinked } from "@/lib/github/users";
import { getInstallationsByUserId } from "@/lib/db/installations";
import { isUserAdmin, userExists } from "@/lib/db/users";
import { isManagedTemplateTrialUser } from "@/lib/managed-template-trial";
import { getPersonalGitHubToken } from "@/lib/personal-git-token";
import { isPersonalMode } from "@/lib/personal-session";
import { getSessionFromReq } from "@/lib/session/server";
import type { SessionUserInfo } from "@/lib/session/types";

const UNAUTHENTICATED: SessionUserInfo = { user: undefined };

export async function GET(req: NextRequest) {
  const session = await getSessionFromReq(req);

  if (!session?.user?.id) {
    return Response.json(UNAUTHENTICATED);
  }

  if (isPersonalMode()) {
    const hasPersonalGit = Boolean(getPersonalGitHubToken());
    return Response.json({
      user: session.user,
      authProvider: session.authProvider,
      isAdmin: true,
      isManagedTemplateTrialUser: false,
      hasGitHub: hasPersonalGit,
      hasGitHubAccount: hasPersonalGit,
      hasGitHubInstallations: hasPersonalGit,
    } satisfies SessionUserInfo);
  }

  // run the user-existence check in parallel with the github queries
  // so there is zero added latency on the happy path.
  const [exists, hasGitHubAccount, installations, isAdmin] = await Promise.all([
    userExists(session.user.id),
    checkGitHubLinked(session.user.id),
    getInstallationsByUserId(session.user.id),
    isUserAdmin(session.user.id),
  ]);

  if (!exists) {
    return Response.json(UNAUTHENTICATED);
  }
  const hasGitHubInstallations = installations.length > 0;
  const hasGitHub = hasGitHubAccount || hasGitHubInstallations;

  const data: SessionUserInfo = {
    user: session.user,
    authProvider: session.authProvider,
    isAdmin,
    isManagedTemplateTrialUser: isManagedTemplateTrialUser(session, req.url),
    hasGitHub,
    hasGitHubAccount,
    hasGitHubInstallations,
  };

  return Response.json(data);
}
