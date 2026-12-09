import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowRight } from "lucide-react";
import { getCandidateSession } from "@/features/candidate/session";
import { MarkAllRead } from "@/features/notifications/components/mark-all-read";
import { NotificationRow } from "@/features/notifications/components/notification-row";
import { countUnread } from "@/features/notifications/inbox";
import { listMyNotifications } from "@/features/notifications/queries";

export const metadata: Metadata = {
  title: "Notifications — TalentOS",
  description: "Updates about your applications, newest first.",
};

// The inbox is the caller's own rows, so there is nothing to prerender.
export const instant = false;

export default async function NotificationsPage() {
  await connection();

  const context = await getCandidateSession();
  if (!context) redirect("/login?next=%2Fnotifications");

  const inbox = await listMyNotifications();
  const unread = countUnread(inbox.rows);

  return (
    <div className="mx-auto w-full max-w-3xl px-8 py-12">
      <header className="mb-8 flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">Notifications</h1>
        <p className="text-base text-ink-secondary">
          Updates about your applications, newest first.
        </p>
      </header>

      {inbox.failed ? (
        <div className="rounded-lg border border-line bg-surface p-6 shadow-raised">
          <p className="text-base font-semibold text-ink">
            Your notifications could not be loaded.
          </p>
          <p className="mt-1 text-sm text-ink-secondary">
            The database did not answer. Reload the page to try again.
          </p>
        </div>
      ) : inbox.rows.length === 0 ? (
        <div className="rounded-lg border border-line bg-surface p-6 text-center shadow-raised">
          <p className="text-base text-ink">No notifications yet.</p>
          <p className="mt-1 text-sm text-ink-secondary">
            Application updates will appear here.
          </p>
          <Link
            href="/applications"
            className="mt-4 inline-flex h-10 items-center gap-2 rounded-md bg-brand px-4 text-sm font-semibold text-white transition-colors duration-150 ease-standard hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            See your applications
            <ArrowRight aria-hidden className="size-4" />
          </Link>
        </div>
      ) : (
        <section aria-label="Notification inbox" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink-secondary">
              {unread === 0 ? "Everything here is read." : `${unread} unread`}
            </p>
            {unread > 0 ? <MarkAllRead /> : null}
          </div>

          <ul className="flex flex-col gap-3">
            {inbox.rows.map((notification) => (
              <NotificationRow key={notification.id} notification={notification} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
