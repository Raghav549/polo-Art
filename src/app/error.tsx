"use client";
import Link from "next/link";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="page-top wrap min-h-[70svh] pb-16 text-center"><span className="eyebrow plain">Something went wrong</span><h1 className="h-display h-xl mt-4">The brush <em>slipped.</em></h1><p className="lead mx-auto mt-4">We hit an unexpected problem. Your bag and wishlist are safe. Please try again.</p>
      <div className="mt-8 flex justify-center gap-3"><button onClick={reset} className="btn btn-green">Try again</button><Link href="/" className="btn btn-ghost">Back home</Link></div></div>
  );
}
