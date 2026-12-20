import type { Metadata } from "next";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { addresses, users } from "@/db/schema";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { Wordmark } from "@/components/Wordmark";
import { getUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Checkout", robots: { index: false, follow: false } };

export default async function Checkout() {
  const me = await getUser();
  const saved = me ? await db.select().from(addresses).where(eq(addresses.userId, me.id)) : [];
  const [u] = me ? await db.select().from(users).where(eq(users.id, me.id)) : [];
  return (
    <div className="min-h-svh bg-ivory">
      <header className="border-b border-ink/10 py-5"><div className="wrap flex items-center justify-between"><Link href="/" aria-label="Polo Art home"><Wordmark size="md" /></Link><p className="text-[12px] text-muted">🔒 Secure checkout · <Link href="/cart" className="underline">Back to bag</Link></p></div></header>
      <div className="wrap py-10 lg:py-14">
        <CheckoutForm user={me ? { email: me.email, name: me.name, phone: u?.phone || "" } : null} saved={saved.map((a) => ({ id: a.id, name: a.name, phone: a.phone, line1: a.line1, line2: a.line2 || "", city: a.city, state: a.state, pincode: a.pincode, isDefault: a.isDefault }))} />
      </div>
    </div>
  );
}
