import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { RoomPreview } from "@/components/RoomPreview";
import { listProducts } from "@/lib/data";

export const metadata: Metadata = { title: "Room Preview — See Madhubani Art on Your Wall", description: "Upload a photo of your room and preview any Madhubani painting at approximately true size, with frame and perspective controls.", alternates: { canonical: "/room-preview" } };

export default async function RoomPreviewPage({ searchParams }: { searchParams: Promise<{ art?: string }> }) {
  const { art } = await searchParams;
  const { items } = await listProducts({ pageSize: 40, sort: "popular" });
  const ordered = art ? [...items.filter((i) => i.slug === art), ...items.filter((i) => i.slug !== art)] : items;
  return (
    <>
      <PageHeader eyebrow="Room preview" title="Try it on *your wall.*" intro="Upload a photo, place a painting, set the real wall width for approximate true-to-scale sizing, and adjust perspective and frame. Everything stays in your browser." crumbs={[["Home", "/"], ["Room preview"]]} motif="peacock" palette="vermilion" />
      <div className="wrap pb-10"><RoomPreview items={ordered} /></div>
    </>
  );
}
