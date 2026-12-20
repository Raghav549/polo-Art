import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { newsletter } from "@/db/schema";
import { NewsletterForm } from "@/components/NewsletterForm";
import { PageHeader } from "@/components/PageHeader";

export const metadata: Metadata = { title: "Newsletter preferences", robots: { index: false } };

export default async function NewsletterPage({ searchParams }: { searchParams: Promise<{ confirm?: string; unsubscribe?: string }> }) {
  const { confirm, unsubscribe } = await searchParams;
  let status = "";
  if (confirm) { const r = await db.update(newsletter).set({ status: "subscribed" }).where(eq(newsletter.token, confirm)).returning(); status = r.length ? "confirmed" : "invalid"; }
  if (unsubscribe) { const r = await db.update(newsletter).set({ status: "unsubscribed" }).where(eq(newsletter.token, unsubscribe)).returning(); status = r.length ? "unsubscribed" : "invalid"; }
  const msg = { confirmed: "Thank you — you are subscribed to Letters from Mithila.", unsubscribed: "You have been unsubscribed. We are sorry to see you go; you can rejoin any time below.", invalid: "This link is invalid or has already been used." }[status];
  return (
    <>
      <PageHeader eyebrow="Newsletter" title="Letters from *Mithila*" intro={msg || "Manage your subscription. Every letter we send contains a one-click unsubscribe link."} crumbs={[["Home", "/"], ["Newsletter"]]} motif="fish" palette="mustard" />
      <div className="wrap pb-10"><NewsletterForm /></div>
    </>
  );
}
