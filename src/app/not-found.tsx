import Link from "next/link";
import { Artwork } from "@/components/Artwork";

export default function NotFound() {
  return (
    <div className="page-top wrap grid min-h-[80svh] items-center gap-10 pb-16 lg:grid-cols-2">
      <div><span className="eyebrow plain">Error 404</span><h1 className="h-display h-xl mt-4">This page has <em>wandered</em> off.</h1><p className="lead mt-5">The painting you are looking for may have found a home, or the link may have changed. Let us guide you back.</p>
        <div className="mt-8 flex flex-wrap gap-3"><Link href="/shop" className="btn btn-green">Explore the gallery</Link><Link href="/collections" className="btn btn-ghost">Browse collections</Link><Link href="/" className="link-u self-center text-[13px]">Home</Link></div></div>
      <div className="mx-auto w-[min(26rem,80%)]"><div className="sway"><Artwork motif="fish" palette="vermilion" bare /></div></div>
    </div>
  );
}
