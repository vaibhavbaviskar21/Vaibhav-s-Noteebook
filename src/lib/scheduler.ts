import { Post } from "../types";

/**
 * Shows scheduled posts as published once their time has passed.
 * Nothing is written: visitors can't write to the database, and the read policy already hides posts that aren't due.
 */
export function publishDue(posts: Post[], now = new Date()): Post[] {
  return posts.map((p) =>
    p.status === "scheduled" && p.scheduledAt && new Date(p.scheduledAt) <= now
      ? { ...p, status: "published", publishedAt: p.scheduledAt }
      : p
  );
}

/**
 * Generates a human-friendly countdown description till release.
 */
export function getCountdownString(scheduledDateInput: any): string {
  if (!scheduledDateInput) return "";
  const target = new Date(scheduledDateInput);
  const diffMs = target.getTime() - new Date().getTime();

  if (diffMs <= 0) return "Due now";

  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

  if (diffHours > 24) {
    const days = Math.floor(diffHours / 24);
    return `in ${days}d ${diffHours % 24}h`;
  }

  if (diffHours > 0) {
    return `in ${diffHours}h ${diffMins}m`;
  }

  return `in ${diffMins}m`;
}
