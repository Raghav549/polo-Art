"use server";
import { randomBytes } from "crypto";
import { and, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { artists, collections, commissions, coupons, gallery, giftCards, messages, newsletter, orderEvents, orderItems, orders, posts, productCollections, products, reviews, users } from "@/db/schema";
import { audit, requireAdmin } from "@/lib/auth";
import { button, sendEmail } from "@/lib/email";
import { slugify, SITE_URL } from "@/lib/format";
import { refundOrder, setOrderStatus } from "@/lib/orders";
import { saveSettings, getSettings, type HeroSlide } from "@/lib/settings";
import { removeDemo } from "@/db/seed";

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const n = (f: FormData, k: string, d = 0) => { const v = parseFloat(s(f, k)); return Number.isFinite(v) ? v : d; };
const b = (f: FormData, k: string) => f.get(k) === "on" || f.get(k) === "true";
const done = (path: string) => { revalidatePath(path); revalidatePath("/", "layout"); };

/* ---------- catalogue ---------- */
export async function saveProduct(f: FormData) {
  const me = await requireAdmin("catalog");
  const id = n(f, "id");
  const title = s(f, "title");
  if (!title) throw new Error("Title is required");
  const w = n(f, "widthIn", 12), h = n(f, "heightIn", 16);
  const kind = s(f, "kind") || "original";
  const values = {
    title, description: s(f, "description"), story: s(f, "story"), kind, style: s(f, "style") || "Bharni", theme: s(f, "theme"), motif: s(f, "motif") || "lotus", palette: s(f, "palette") || "vermilion",
    seed: Math.max(1, Math.round(n(f, "seed", 1))), imageUrl: s(f, "imageUrl") || null, gallery: (() => { try { return JSON.parse(s(f, "gallery") || "[]") as string[]; } catch { return []; } })(),
    priceInr: Math.max(0, Math.round(n(f, "priceInr"))), compareAtInr: n(f, "compareAtInr") > 0 ? Math.round(n(f, "compareAtInr")) : null,
    stock: kind === "original" ? Math.min(1, Math.max(0, Math.round(n(f, "stock", 1)))) : Math.max(0, Math.round(n(f, "stock"))), widthIn: w, heightIn: h, orientation: w === h ? "square" : w > h ? "landscape" : "portrait",
    material: s(f, "material") || "Natural pigments on handmade paper", dominantColor: s(f, "dominantColor") || "Red", year: n(f, "year") || null, signed: b(f, "signed"), framingAvailable: b(f, "framingAvailable"),
    editionSize: n(f, "editionSize") > 0 ? Math.round(n(f, "editionSize")) : null, weightGrams: Math.round(n(f, "weightGrams", 600)), rooms: s(f, "rooms"), status: s(f, "status") || "draft",
    publishAt: s(f, "publishAt") ? new Date(s(f, "publishAt")) : null, featured: b(f, "featured"), collectors: b(f, "collectors"), seoTitle: s(f, "seoTitle") || null, seoDescription: s(f, "seoDescription") || null,
    artistId: n(f, "artistId") || null,
  };
  let pid = id;
  if (id) {
    await db.update(products).set(values).where(eq(products.id, id));
    await audit(me.id, "product.update", "product", id);
  } else {
    const base = slugify(title); let slug = base; let i = 1;
    while ((await db.select({ id: products.id }).from(products).where(eq(products.slug, slug))).length) slug = `${base}-${++i}`;
    const sku = s(f, "sku") || `PA-${kind.slice(0, 2).toUpperCase()}-${randomBytes(2).toString("hex").toUpperCase()}`;
    const [row] = await db.insert(products).values({ ...values, slug, sku }).returning();
    pid = row.id;
    await audit(me.id, "product.create", "product", pid);
  }
  const cols = f.getAll("collections").map(Number).filter(Boolean);
  await db.delete(productCollections).where(eq(productCollections.productId, pid));
  if (cols.length) await db.insert(productCollections).values(cols.map((collectionId) => ({ productId: pid, collectionId })));
  done("/admin/products");
  redirect("/admin/products");
}

export async function productAction(f: FormData) {
  const me = await requireAdmin("catalog");
  const id = n(f, "id"), op = s(f, "op");
  const [p] = await db.select().from(products).where(eq(products.id, id));
  if (!p) return;
  if (op === "archive") await db.update(products).set({ status: p.status === "archived" ? "draft" : "archived" }).where(eq(products.id, id));
  if (op === "publish") await db.update(products).set({ status: "published" }).where(eq(products.id, id));
  if (op === "delete") {
    const used = await db.select({ id: orderItems.id }).from(orderItems).where(eq(orderItems.productId, id)).limit(1);
    if (used.length) await db.update(products).set({ status: "archived" }).where(eq(products.id, id));
    else await db.delete(products).where(eq(products.id, id));
  }
  if (op === "duplicate") {
    const { id: _id, slug, sku, createdAt: _c, certificateCode: _cc, ...rest } = p; void _id; void _c; void _cc;
    await db.insert(products).values({ ...rest, slug: `${slug}-copy-${randomBytes(2).toString("hex")}`, sku: `${sku}-C${randomBytes(1).toString("hex").toUpperCase()}`, title: `${p.title} (copy)`, status: "draft" });
  }
  await audit(me.id, `product.${op}`, "product", id);
  done("/admin/products");
}

export async function importProducts(f: FormData) {
  const me = await requireAdmin("catalog");
  const text = s(f, "csv");
  const lines = text.split(/\r?\n/).filter(Boolean);
  const head = lines.shift()?.split(",").map((x) => x.trim()) || [];
  let created = 0;
  for (const line of lines) {
    const cells = line.match(/("([^"]|"")*"|[^,]*)(,|$)/g)?.map((c) => c.replace(/,$/, "").replace(/^"|"$/g, "").replace(/""/g, '"')) || [];
    const row: Record<string, string> = {}; head.forEach((h, i) => (row[h] = cells[i] ?? ""));
    if (!row.title || !row.priceInr) continue;
    const base = slugify(row.title); const slug = `${base}-${randomBytes(2).toString("hex")}`;
    const w = parseFloat(row.widthIn) || 12, h = parseFloat(row.heightIn) || 16;
    await db.insert(products).values({ slug, sku: row.sku || `PA-IM-${randomBytes(2).toString("hex").toUpperCase()}`, title: row.title, description: row.description || "", kind: row.kind || "original", style: row.style || "Bharni", theme: row.theme || "", motif: row.motif || "lotus", palette: row.palette || "vermilion", priceInr: parseInt(row.priceInr, 10) || 0, stock: row.kind === "original" || !row.kind ? 1 : parseInt(row.stock, 10) || 0, widthIn: w, heightIn: h, orientation: w === h ? "square" : w > h ? "landscape" : "portrait", imageUrl: row.imageUrl || null, status: "draft" }).onConflictDoNothing();
    created++;
  }
  await audit(me.id, "product.import", "product", "", { created });
  done("/admin/products");
}

export async function saveCollection(f: FormData) {
  const me = await requireAdmin("catalog");
  const id = n(f, "id"); const name = s(f, "name");
  const v = { name, kind: s(f, "kind") || "theme", tagline: s(f, "tagline"), description: s(f, "description"), motif: s(f, "motif") || "lotus", palette: s(f, "palette") || "vermilion", sortOrder: n(f, "sortOrder"), featured: b(f, "featured") };
  if (id) await db.update(collections).set(v).where(eq(collections.id, id));
  else if (name) await db.insert(collections).values({ ...v, slug: slugify(name) }).onConflictDoNothing();
  await audit(me.id, "collection.save", "collection", id || name);
  done("/admin/catalog");
}
export async function deleteCollection(f: FormData) { const me = await requireAdmin("catalog"); await db.delete(collections).where(eq(collections.id, n(f, "id"))); await audit(me.id, "collection.delete", "collection", s(f, "id")); done("/admin/catalog"); }

export async function saveArtist(f: FormData) {
  const me = await requireAdmin("catalog");
  const id = n(f, "id"); const name = s(f, "name");
  const email = s(f, "userEmail").toLowerCase();
  const [u] = email ? await db.select().from(users).where(eq(users.email, email)) : [];
  const v = { name, bio: s(f, "bio"), region: s(f, "region") || "Mithila, Bihar", specialty: s(f, "specialty"), motif: s(f, "motif") || "lotus", palette: s(f, "palette") || "vermilion", active: b(f, "active"), userId: u?.id ?? null, portraitUrl: s(f, "portraitUrl") || null };
  if (u && u.role === "customer") await db.update(users).set({ role: "artist" }).where(eq(users.id, u.id));
  if (id) await db.update(artists).set(v).where(eq(artists.id, id));
  else if (name) await db.insert(artists).values({ ...v, slug: slugify(name) }).onConflictDoNothing();
  await audit(me.id, "artist.save", "artist", id || name);
  done("/admin/catalog");
}

export async function savePost(f: FormData) {
  const me = await requireAdmin("content");
  const id = n(f, "id"); const title = s(f, "title");
  const v = { title, excerpt: s(f, "excerpt"), body: s(f, "body"), category: s(f, "category") || "Heritage", motif: s(f, "motif") || "lotus", palette: s(f, "palette") || "vermilion", status: s(f, "status") || "published" };
  if (id) await db.update(posts).set(v).where(eq(posts.id, id));
  else if (title) await db.insert(posts).values({ ...v, slug: slugify(title) }).onConflictDoNothing();
  await audit(me.id, "post.save", "post", id || title);
  done("/admin/journal");
}
export async function deletePost(f: FormData) { const me = await requireAdmin("content"); await db.delete(posts).where(eq(posts.id, n(f, "id"))); await audit(me.id, "post.delete", "post", s(f, "id")); done("/admin/journal"); }

/* ---------- orders ---------- */
export async function orderAction(f: FormData) {
  const me = await requireAdmin("orders");
  const id = n(f, "id"), op = s(f, "op");
  if (op === "status") await setOrderStatus(id, s(f, "status"), s(f, "note"));
  if (op === "ship") {
    await db.update(orders).set({ carrier: s(f, "carrier"), trackingNumber: s(f, "tracking"), trackingUrl: s(f, "url") || null }).where(eq(orders.id, id));
    await setOrderStatus(id, "shipped", `Shipped via ${s(f, "carrier")} · ${s(f, "tracking")}`);
  }
  if (op === "refund") { try { await refundOrder(id); } catch (e) { await db.insert(orderEvents).values({ orderId: id, status: "refund_error", note: String(e).slice(0, 200) }); } }
  if (op === "approve-cancel") { await setOrderStatus(id, "cancelled", "Cancellation approved"); await db.update(orders).set({ cancelRequested: false }).where(eq(orders.id, id)); }
  if (op === "mark-paid") { await db.update(orders).set({ paymentStatus: "paid", paidAt: new Date() }).where(eq(orders.id, id)); await db.insert(orderEvents).values({ orderId: id, status: "payment_recorded", note: "Payment recorded manually by admin" }); }
  if (op === "note") await db.update(orders).set({ adminNote: s(f, "note") }).where(eq(orders.id, id));
  await audit(me.id, `order.${op}`, "order", id, { status: s(f, "status") });
  done(`/admin/orders/${id}`);
}

/* ---------- reviews, messages, commissions ---------- */
export async function reviewAction(f: FormData) {
  const me = await requireAdmin("reviews");
  const id = n(f, "id"), op = s(f, "op");
  if (op === "reply") await db.update(reviews).set({ adminReply: s(f, "reply") || null }).where(eq(reviews.id, id));
  else await db.update(reviews).set({ status: op === "approve" ? "approved" : "rejected" }).where(eq(reviews.id, id));
  await audit(me.id, `review.${op}`, "review", id);
  done("/admin/reviews");
}

export async function replyMessage(f: FormData) {
  const me = await requireAdmin("support");
  const id = n(f, "id");
  const [m] = await db.select().from(messages).where(eq(messages.id, id));
  if (!m) return;
  const reply = s(f, "reply");
  await db.update(messages).set({ reply, status: "answered" }).where(eq(messages.id, id));
  await sendEmail(m.email, `Re: ${m.subject || "Your message to Polo Art"}`, "A reply from Polo Art", `<p>${reply.replace(/</g, "&lt;").replace(/\n/g, "<br>")}</p>`);
  await audit(me.id, "message.reply", "message", id);
  done("/admin/messages");
}

export async function commissionAction(f: FormData) {
  const me = await requireAdmin("support");
  const id = n(f, "id"), op = s(f, "op");
  const [c] = await db.select().from(commissions).where(eq(commissions.id, id));
  if (!c) return;
  const link = `${SITE_URL}/account/commissions/${c.ref}?email=${encodeURIComponent(c.email)}`;
  if (op === "quote") {
    await db.update(commissions).set({ quoteInr: Math.round(n(f, "quote")), quoteNote: s(f, "note"), status: "quoted" }).where(eq(commissions.id, id));
    await sendEmail(c.email, `Quotation for commission ${c.ref}`, "Your quotation is ready", `<p>Our studio has prepared a quotation of <b>₹${Math.round(n(f, "quote")).toLocaleString("en-IN")}</b> for your ${c.theme} painting.</p><p>${s(f, "note").replace(/</g, "&lt;")}</p>${button(link, "Review & approve")}`);
  } else if (op === "progress") {
    const status = s(f, "status") || c.status;
    await db.update(commissions).set({ status, progress: [...c.progress, { at: new Date().toISOString(), note: s(f, "note"), photo: s(f, "photo") || undefined }] }).where(eq(commissions.id, id));
    await sendEmail(c.email, `Update on commission ${c.ref}`, "Progress on your painting", `<p>${s(f, "note").replace(/</g, "&lt;")}</p>${button(link, "See progress")}`);
  }
  await audit(me.id, `commission.${op}`, "commission", id);
  done(`/admin/commissions/${id}`);
}

/* ---------- marketing ---------- */
export async function createCoupon(f: FormData) {
  const me = await requireAdmin("orders");
  const code = s(f, "code").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!code) return;
  await db.insert(coupons).values({ code, type: s(f, "type") === "fixed" ? "fixed" : "percent", value: Math.round(n(f, "value")), minSubtotal: Math.round(n(f, "min")), maxUses: n(f, "maxUses") > 0 ? Math.round(n(f, "maxUses")) : null, expiresAt: s(f, "expires") ? new Date(s(f, "expires")) : null }).onConflictDoNothing();
  await audit(me.id, "coupon.create", "coupon", code); done("/admin/marketing");
}
export async function toggleCoupon(f: FormData) { await requireAdmin("orders"); await db.update(coupons).set({ active: !b(f, "active") }).where(eq(coupons.id, n(f, "id"))); done("/admin/marketing"); }
export async function issueGiftCard(f: FormData) {
  const me = await requireAdmin("orders");
  const amt = Math.round(n(f, "amount")); if (amt < 100) return;
  const code = `GC-${randomBytes(4).toString("hex").toUpperCase()}`;
  await db.insert(giftCards).values({ code, initial: amt, balance: amt, purchaserEmail: s(f, "email") || null });
  if (s(f, "email")) await sendEmail(s(f, "email"), "Your Polo Art gift card", "A gift card for you", `<p>Value ₹${amt.toLocaleString("en-IN")}</p><p>Code: <b>${code}</b></p>`);
  await audit(me.id, "giftcard.issue", "giftcard", code); done("/admin/marketing");
}
export async function broadcast(f: FormData) {
  const me = await requireAdmin("orders");
  const subject = s(f, "subject"), body = s(f, "body");
  if (!subject || !body) return;
  const subs = await db.select().from(newsletter).where(eq(newsletter.status, "subscribed"));
  for (const sub of subs) await sendEmail(sub.email, subject, subject, `${body.replace(/</g, "&lt;").replace(/\n/g, "<br>")}<p style="font-size:12px;color:#6b5f52;margin-top:28px">You receive this because you subscribed to Letters from Mithila. <a href="${SITE_URL}/newsletter?unsubscribe=${sub.token}">Unsubscribe</a></p>`);
  await audit(me.id, "newsletter.broadcast", "newsletter", "", { recipients: subs.length }); done("/admin/marketing");
}

/* ---------- content & settings ---------- */
export async function saveSite(f: FormData) {
  const me = await requireAdmin("content");
  const cur = await getSettings();
  const hero: HeroSlide[] = [0, 1, 2].map((i) => ({
    eyebrow: s(f, `h${i}eyebrow`), headlineA: s(f, `h${i}a`), headlineEm: s(f, `h${i}em`), headlineB: s(f, `h${i}b`), body: s(f, `h${i}body`), ctaLabel: s(f, `h${i}cta`), ctaHref: s(f, `h${i}href`) || "/shop",
    motif: s(f, `h${i}motif`) || "lotus", palette: s(f, `h${i}palette`) || "vermilion", tone: (s(f, `h${i}tone`) || "vermilion") as HeroSlide["tone"],
  })).filter((h) => h.headlineA || h.headlineEm);
  const sections = cur.sections.map((x) => ({ id: x.id, visible: b(f, `vis_${x.id}`), order: n(f, `ord_${x.id}`, 99) })).sort((a, c) => a.order - c.order).map(({ id, visible }) => ({ id, visible }));
  await saveSettings({
    announcement: s(f, "announcement"), socialHandle: s(f, "socialHandle"), instagramUrl: s(f, "instagramUrl"), contactEmail: s(f, "contactEmail"), contactPhone: s(f, "contactPhone"), address: s(f, "address"),
    freeShippingThreshold: Math.round(n(f, "freeShippingThreshold", 5000)), flatShipping: Math.round(n(f, "flatShipping", 250)), framePrice: Math.round(n(f, "framePrice", 1800)), giftWrapPrice: Math.round(n(f, "giftWrapPrice", 300)),
    gstPercent: n(f, "gstPercent", 5), codEnabled: b(f, "codEnabled"), codMax: Math.round(n(f, "codMax", 20000)), maintenance: b(f, "maintenance"), artistPortal: b(f, "artistPortal"),
    newsletterHeadline: s(f, "newsletterHeadline") || "Letters from Mithila", heritageHeadline: s(f, "heritageHeadline") || "A Tradition, Painted by Hand.", hero: hero.length ? hero : cur.hero, sections,
  });
  await audit(me.id, "settings.save", "settings", "site");
  done("/admin/content");
}

export async function galleryAction(f: FormData) {
  const me = await requireAdmin("content");
  if (s(f, "op") === "delete") await db.delete(gallery).where(eq(gallery.id, n(f, "id")));
  else await db.insert(gallery).values({ imageUrl: s(f, "imageUrl") || null, motif: s(f, "motif") || "lotus", palette: s(f, "palette") || "vermilion", caption: s(f, "caption"), productId: n(f, "productId") || null, sortOrder: n(f, "sortOrder"), crop: s(f, "crop") || "50% 50%" });
  await audit(me.id, "gallery.edit", "gallery", ""); done("/admin/content");
}

export async function removeDemoContent() {
  const me = await requireAdmin("*");
  await removeDemo();
  await audit(me.id, "demo.remove", "system", ""); done("/admin/content");
}

export async function setRole(f: FormData) {
  const me = await requireAdmin("*");
  if (me.role !== "owner") return;
  const id = n(f, "id"); const role = s(f, "role");
  if (!["customer", "admin", "catalog", "orders", "support", "artist"].includes(role) || id === me.id) return;
  await db.update(users).set({ role }).where(and(eq(users.id, id), sql`${users.role} <> 'owner'`));
  await audit(me.id, "user.role", "user", id, { role }); done("/admin/customers");
}

export async function bulkOrders(f: FormData) {
  const me = await requireAdmin("orders");
  const ids = f.getAll("ids").map(Number).filter(Boolean);
  const status = s(f, "status");
  if (ids.length && status) { for (const id of ids) await setOrderStatus(id, status, "Bulk update"); await audit(me.id, "order.bulk", "order", ids.join(","), { status }); }
  void inArray;
  done("/admin/orders");
}
