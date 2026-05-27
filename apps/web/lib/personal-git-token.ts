import "server-only";

export function getPersonalGitHubToken(): string | null {
  return (
    process.env.PERSONAL_GITHUB_TOKEN ??
    process.env.GITHUB_TOKEN ??
    process.env.GH_TOKEN ??
    null
  );
}
