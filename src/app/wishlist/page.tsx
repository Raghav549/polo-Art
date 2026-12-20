"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ProductCard } from "@/components/ProductCard";
import { useShop } from "@/components/Providers";
import { H } from "@/components/motion";
import type { ProductLite } from "@/lib/data";

export default function Wishlist() {
  const { wish } = useShop();
  const [items, setItems] = useState<ProductLite[] | null>(null);
  useEffect(() => {
    if (!wish.length) { setItems([]); return; }
    fetch(`/api/products?ids=${wish.join(",")}`).then((r) => r.json()).then((j) => setItems(j.items));
  }, [wish]);
  const shown = (items || []).filter((p) => wish.includes(p.id));
  return (
    <div className="page-top wrap pb-10"><H as="h1" text="Your *wishlist*" className="h-xl" />
      <p className="lead mt-3">Saved on this device{" "}— and synced to your account when you sign in.</p>
      {items && shown.length === 0 ? <div className="py-20 text-center"><p className="font-serif text-4xl">Nothing saved yet</p><p className="mt-2 text-muted">Tap the heart on any painting to keep it here.</p><Link href="/shop" className="btn btn-green mt-6">Explore the gallery</Link></div>
        : <ul className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">{shown.map((p) => <li key={p.id}><ProductCard p={p} /></li>)}</ul>}
    </div>
  );
}
