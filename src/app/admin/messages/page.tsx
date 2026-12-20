import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { messages, products } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { dateLabel } from "@/lib/format";
import { replyMessage } from "../actions";

export default async function AdminMessages() {
  await requireAdmin("support");
  const rows = await db.select({ m: messages, product: products.title }).from(messages).leftJoin(products, eq(products.id, messages.productId)).orderBy(desc(messages.createdAt)).limit(100);
  return (
    <div className="space-y-5"><h1 className="font-serif text-4xl">Messages &amp; support</h1>
      {rows.map(({ m, product }) => <article key={m.id} className="bg-white p-5 shadow-sm"><p className="flex flex-wrap items-center justify-between gap-2"><span><b>{m.name}</b> &lt;{m.email}&gt; · <span className="badge">{m.kind}</span> {product && <>· re: {product}</>} · <span className="text-muted">{dateLabel(m.createdAt)}</span></span><span className="badge">{m.status}</span></p><p className="mt-2 font-medium">{m.subject}</p><p className="mt-1 whitespace-pre-wrap">{m.body}</p>
        {m.reply ? <p className="mt-3 border-l-2 border-gold bg-cream/60 p-3"><b>Reply:</b> {m.reply}</p> : <form action={replyMessage} className="mt-3 space-y-2"><input type="hidden" name="id" value={m.id} /><textarea name="reply" required rows={3} placeholder="Write a reply (emailed to the customer)" className="box-field" /><button className="btn btn-green !py-2">Send reply</button></form>}</article>)}
      {!rows.length && <p className="text-muted">No messages yet.</p>}</div>
  );
}
