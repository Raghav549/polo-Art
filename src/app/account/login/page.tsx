import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForms } from "@/components/account/AuthForms";
import { Artwork } from "@/components/Artwork";
import { Wordmark } from "@/components/Wordmark";
import { getUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function Login({ searchParams }: { searchParams: Promise<{ mode?: string; token?: string; next?: string }> }) {
  const sp = await searchParams;
  const u = await getUser();
  if (u && sp.mode !== "reset") redirect(sp.next?.startsWith("/") ? sp.next : "/account");
  return (
    <div className="page-top grid min-h-[80svh] lg:grid-cols-2">
      <div className="wrap flex items-center py-12"><AuthForms mode={sp.mode || "login"} token={sp.token} next={sp.next} /></div>
      <div className="dark-surface relative hidden overflow-hidden bg-burgundy lg:block">
        <div className="absolute inset-0 bg-cover bg-center opacity-80" style={{ backgroundImage: "url(/images/hero-silk.jpg)" }} />
        <div className="absolute inset-0 grid place-items-center"><div className="w-[min(22rem,60%)] rotate-[3deg]" style={{ filter: "drop-shadow(0 30px 30px rgba(20,3,3,.55))" }}><div className="bg-[#efe2c8] p-[3%]" style={{ clipPath: "url(#m-scallop)" }}><Artwork motif="peacock" palette="vermilion" seed={3} title="Demonstration artwork" /></div></div></div>
        <div className="absolute bottom-8 left-8 text-ivory"><Wordmark tone="light" size="md" /></div>
      </div>
    </div>
  );
}
