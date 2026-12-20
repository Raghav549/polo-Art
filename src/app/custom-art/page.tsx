import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { collections } from "@/db/schema";
import { CommissionForm } from "@/components/CommissionForm";
import { PageHeader } from "@/components/PageHeader";
import { getUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Commission a Custom Madhubani Painting", description: "Commission a handpainted Madhubani painting: choose size, theme, technique, colours and budget, and receive a quotation from our studio.", alternates: { canonical: "/custom-art" } };

export default async function CustomArt() {
  const [u, themes] = await Promise.all([getUser(), db.select({ name: collections.name }).from(collections).where(eq(collections.kind, "theme"))]);
  return (
    <>
      <PageHeader eyebrow="Custom art" title="A painting made *for you.*" intro="Tell us the story, the wall and the colours. Our studio pairs you with an artist, sends a quotation for approval, and shares progress photographs while your painting comes to life." crumbs={[["Home", "/"], ["Custom art"]]} motif="krishna" palette="mustard" />
      <div className="wrap pb-10"><CommissionForm themes={themes.map((t) => t.name)} user={u ? { name: u.name, email: u.email } : null} /></div>
    </>
  );
}
