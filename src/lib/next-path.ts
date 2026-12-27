export const HOME_PATH = "/squads";

/** Only same-site paths, so a crafted `?next=` can't send people to another website. */
export function safeNextPath(value: unknown): string {
  return typeof value === "string" && /^\/(?!\/)[\w\-./?=&%]*$/.test(value) ? value : HOME_PATH;
}

export function withNext(path: string, next: string): string {
  return next === HOME_PATH ? path : `${path}?next=${encodeURIComponent(next)}`;
}
