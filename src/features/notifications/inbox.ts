/**
 * The notification inbox (task 5.7) as pure data work.
 *
 * Rows come from `notifications`, which the database writes and the recipient
 * only reads and marks read. Keeping the view model out of the page means the
 * link rule and the unread count can be tested without a server.
 */

export type NotificationRecord = {
  id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  read_at: string | null;
  created_at: string;
};

export type NotificationView = {
  id: string;
  type: string;
  title: string;
  body: string | null;
  href: string | null;
  createdAt: string;
  unread: boolean;
};

/** One page of the inbox, newest first. Older rows stay in the database. */
export const INBOX_LIMIT = 40;

/**
 * A stored link is data, never a redirect: only an in-app path is followed.
 * An absolute URL would leave the platform and a scheme such as `javascript:`
 * would run, so anything that is not a plain `/path` renders as text instead.
 */
export function safeHref(link: string | null | undefined): string | null {
  if (!link) return null;
  const value = link.trim();
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  if (value.includes("\\") || /\s/.test(value)) return null;
  return value;
}

export function toNotificationView(record: NotificationRecord): NotificationView {
  return {
    id: record.id,
    type: record.type,
    title: record.title,
    body: record.body,
    href: safeHref(record.link),
    createdAt: record.created_at,
    unread: record.read_at === null,
  };
}

export function toNotificationViews(
  records: readonly NotificationRecord[],
): NotificationView[] {
  return records.map(toNotificationView);
}

export function countUnread(views: readonly NotificationView[]): number {
  return views.filter((view) => view.unread).length;
}
