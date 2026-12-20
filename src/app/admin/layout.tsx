import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Wordmark } from "@/components/Wordmark";
import { can, requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Polo Art Admin" }, robots: { index: false, follow: false } };

const NAV: [string, string, string][] = [["Dashboard", "/admin", "dashboard"], ["Orders", "/admin/orders", "orders"], ["Products", "/admin/products", "catalog"], ["Catalogue setup", "/admin/catalog", "catalog"], ["Reviews", "/admin/reviews", "reviews"], ["Messages", "/admin/messages", "support"], ["Commissions", "/admin/commissions", "support"], ["Customers", "/admin/customers", "customers"], ["Marketing", "/admin/marketing", "orders"], ["Journal", "/admin/journal", "content"], ["Site content", "/admin/content", "content"]];

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const me = await requireAdmin();
  return (
    <div className="min-h-svh bg-[#f4efe4] text-[14px] lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="border-r border-ink/10 bg-burgundy p-5 text-ivory lg:min-h-svh dark-surface">
        <Link href="/admin" aria-label="Polo Art admin"><Wordmark tone="light" size="md" /></Link>
        <p className="mt-1 text-[11px] uppercase tracking-[.2em] text-ivory/60">Admin · {me.role}</p>
        <nav className="mt-6 flex gap-1 overflow-x-auto lg:flex-col" aria-label="Admin">{NAV.filter(([, , p]) => p === "dashboard" || can(me.role, p)).map(([l, h]) => <Link key={h} href={h} className="whitespace-nowrap rounded px-3 py-2 text-ivory/85 hover:bg-white/10 hover:text-white">{l}</Link>)}</nav>
        <div className="mt-6 hidden space-y-1 border-t border-white/15 pt-4 text-[12px] text-ivory/70 lg:block"><Link href="/" className="block hover:text-white">← View storefront</Link><Link href="/account" className="block hover:text-white">My account</Link></div>
      </aside>
      <div className="min-w-0 p-5 sm:p-8">{children}</div>
    </div>
  );
}
