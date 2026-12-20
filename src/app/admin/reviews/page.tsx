import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { products, reviews, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { dateLabel } from "@/lib/format";
import { reviewAction } from "../actions";

export default async function AdminReviews() {
  await requireAdmin("reviews");
  const rows = await db.select({ r: reviews, name: users.name, product: products.title }).from(reviews).innerJoin(users, eq(users.id, reviews.userId)).innerJoin(products, eq(products.id, reviews.productId)).orderBy(desc(reviews.createdAt)).limit(100);
  return (
    <div className="space-y-6"><h1 className="font-serif text-4xl">Review moderation</h1>
      {rows.map(({ r, name, product }) => (
        <article key={r.id} className="bg-white p-5 shadow-sm"><div className="flex flex-wrap items-center justify-between gap-2"><p><b>{product}</b> · <span className="text-gold">{"★".repeat(r.rating)}</span> · {name} · <span className="text-muted">{dateLabel(r.createdAt)}</span></p><span className="badge">{r.status}</span></div>
          <p className="mt-2">{r.title && <b>{r.title}. </b>}{r.body}</p>{r.photoUrl && /* eslint-disable-next-line @next/next/no-img-element */ <img src={r.photoUrl} alt="" className="mt-2 h-24" />}
          <div className="mt-3 flex flex-wrap items-center gap-2">{["approve", "reject"].map((op) => <form key={op} action={reviewAction}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="op" value={op} /><button className={`btn !py-1.5 ${op === "approve" ? "btn-green" : "btn-ghost"}`}>{op}</button></form>)}
            <form action={reviewAction} className="flex flex-1 gap-2"><input type="hidden" name="id" value={r.id} /><input type="hidden" name="op" value="reply" /><input name="reply" defaultValue={r.adminReply || ""} placeholder="Public reply as Polo Art" className="box-field !py-1.5" /><button className="btn btn-ghost !py-1.5">Reply</button></form></div></article>
      ))}
      {!rows.length && <p className="text-muted">No reviews yet. Reviews can only be written by customers whose order was delivered.</p>}
    </div>
  );
}
