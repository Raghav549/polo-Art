import { sql } from "drizzle-orm";
import {
  boolean, check, index, integer, jsonb, pgTable, primaryKey, real, serial, text, timestamp, uniqueIndex,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull().default(""),
  phone: text("phone"),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("customer"), // customer | owner | admin | catalog | orders | support | artist
  emailVerified: boolean("email_verified").notNull().default(false),
  verifyToken: text("verify_token"),
  resetToken: text("reset_token"),
  resetExpires: timestamp("reset_expires"),
  marketingConsent: boolean("marketing_consent").notNull().default(false),
  trackingConsent: boolean("tracking_consent").notNull().default(false),
  notifyPrefs: jsonb("notify_prefs").$type<{ orders: boolean; offers: boolean; journal: boolean }>().notNull().default({ orders: true, offers: false, journal: false }),
  deletedAt: timestamp("deleted_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(), // sha256 of token
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  userAgent: text("user_agent"),
});

export const addresses = pgTable("addresses", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  line1: text("line1").notNull(),
  line2: text("line2"),
  city: text("city").notNull(),
  state: text("state").notNull(),
  pincode: text("pincode").notNull(),
  isDefault: boolean("is_default").notNull().default(false),
});

export const artists = pgTable("artists", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  bio: text("bio").notNull().default(""),
  region: text("region").notNull().default("Mithila, Bihar"),
  specialty: text("specialty").notNull().default(""),
  portraitUrl: text("portrait_url"),
  motif: text("motif").notNull().default("lotus"),
  palette: text("palette").notNull().default("vermilion"),
  active: boolean("active").notNull().default(true),
  userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
  isDemo: boolean("is_demo").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const collections = pgTable("collections", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  kind: text("kind").notNull().default("theme"), // style | theme
  tagline: text("tagline").notNull().default(""),
  description: text("description").notNull().default(""),
  motif: text("motif").notNull().default("lotus"),
  palette: text("palette").notNull().default("vermilion"),
  imageUrl: text("image_url"),
  sortOrder: integer("sort_order").notNull().default(0),
  featured: boolean("featured").notNull().default(false),
});

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  sku: text("sku").notNull().unique(),
  title: text("title").notNull(),
  artistId: integer("artist_id").references(() => artists.id, { onDelete: "set null" }),
  description: text("description").notNull().default(""),
  story: text("story").notNull().default(""),
  kind: text("kind").notNull().default("original"), // original | reproduction | print | made_to_order | giftcard | accessory
  style: text("style").notNull().default("Bharni"),
  theme: text("theme").notNull().default(""),
  motif: text("motif").notNull().default("lotus"),
  palette: text("palette").notNull().default("vermilion"),
  seed: integer("seed").notNull().default(1),
  imageUrl: text("image_url"),
  gallery: jsonb("gallery").$type<string[]>().notNull().default([]),
  priceInr: integer("price_inr").notNull(),
  compareAtInr: integer("compare_at_inr"),
  stock: integer("stock").notNull().default(1),
  widthIn: real("width_in").notNull().default(12),
  heightIn: real("height_in").notNull().default(16),
  orientation: text("orientation").notNull().default("portrait"),
  material: text("material").notNull().default("Natural pigments on handmade paper"),
  dominantColor: text("dominant_color").notNull().default("Red"),
  year: integer("year"),
  signed: boolean("signed").notNull().default(true),
  framingAvailable: boolean("framing_available").notNull().default(true),
  editionSize: integer("edition_size"),
  weightGrams: integer("weight_grams").notNull().default(600),
  rooms: text("rooms").notNull().default(""), // comma separated
  status: text("status").notNull().default("published"), // draft | published | archived
  publishAt: timestamp("publish_at"),
  featured: boolean("featured").notNull().default(false),
  collectors: boolean("collectors").notNull().default(false),
  seoTitle: text("seo_title"),
  seoDescription: text("seo_description"),
  certificateCode: text("certificate_code"),
  isDemo: boolean("is_demo").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [
  check("stock_nonneg", sql`${t.stock} >= 0`),
  check("price_pos", sql`${t.priceInr} >= 0`),
  index("products_status_idx").on(t.status),
  index("products_artist_idx").on(t.artistId),
]);

export const productCollections = pgTable("product_collections", {
  productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  collectionId: integer("collection_id").notNull().references(() => collections.id, { onDelete: "cascade" }),
}, (t) => [primaryKey({ columns: [t.productId, t.collectionId] })]);

export const userState = pgTable("user_state", {
  userId: integer("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  cart: jsonb("cart").$type<{ id: number; qty: number; framing: string }[]>().notNull().default([]),
  wishlist: jsonb("wishlist").$type<number[]>().notNull().default([]),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type AddressJson = { name: string; phone: string; line1: string; line2?: string; city: string; state: string; pincode: string };

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  number: text("number").notNull().unique(),
  userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  status: text("status").notNull().default("pending_payment"),
  // pending_payment | confirmed | paid | processing | shipped | delivered | cancelled | expired | refunded | payment_failed | needs_refund
  paymentMethod: text("payment_method").notNull(), // razorpay | cod
  paymentStatus: text("payment_status").notNull().default("unpaid"), // unpaid | paid | failed | refunded | cod_pending
  subtotal: integer("subtotal").notNull(),
  discount: integer("discount").notNull().default(0),
  giftCardAmount: integer("gift_card_amount").notNull().default(0),
  shipping: integer("shipping").notNull().default(0),
  gstIncluded: integer("gst_included").notNull().default(0),
  total: integer("total").notNull(),
  couponCode: text("coupon_code"),
  giftCardCode: text("gift_card_code"),
  shippingAddress: jsonb("shipping_address").$type<AddressJson>().notNull(),
  billingAddress: jsonb("billing_address").$type<AddressJson>().notNull(),
  giftWrap: boolean("gift_wrap").notNull().default(false),
  giftMessage: text("gift_message"),
  reservedUntil: timestamp("reserved_until"),
  razorpayOrderId: text("razorpay_order_id"),
  razorpayPaymentId: text("razorpay_payment_id"),
  carrier: text("carrier"),
  trackingNumber: text("tracking_number"),
  trackingUrl: text("tracking_url"),
  idempotencyKey: text("idempotency_key").notNull(),
  customerNote: text("customer_note"),
  adminNote: text("admin_note"),
  cancelRequested: boolean("cancel_requested").notNull().default(false),
  returnRequest: text("return_request"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  paidAt: timestamp("paid_at"),
}, (t) => [
  uniqueIndex("orders_idem_idx").on(t.idempotencyKey),
  index("orders_user_idx").on(t.userId),
  index("orders_status_idx").on(t.status),
  check("total_nonneg", sql`${t.total} >= 0`),
]);

export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  sku: text("sku").notNull(),
  artistName: text("artist_name").notNull().default(""),
  kind: text("kind").notNull(),
  unitPrice: integer("unit_price").notNull(),
  framing: text("framing").notNull().default("none"),
  framingPrice: integer("framing_price").notNull().default(0),
  qty: integer("qty").notNull(),
  snapshot: jsonb("snapshot").$type<Record<string, unknown>>().notNull().default({}),
  certificateCode: text("certificate_code"),
}, (t) => [check("qty_pos", sql`${t.qty} > 0`)]);

export const orderEvents = pgTable("order_events", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  status: text("status").notNull(),
  note: text("note").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const paymentEvents = pgTable("payment_events", {
  id: serial("id").primaryKey(),
  eventId: text("event_id").notNull().unique(),
  provider: text("provider").notNull().default("razorpay"),
  type: text("type").notNull(),
  orderId: integer("order_id").references(() => orders.id, { onDelete: "set null" }),
  payload: jsonb("payload").$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const reviews = pgTable("reviews", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  orderId: integer("order_id").references(() => orders.id, { onDelete: "set null" }),
  rating: integer("rating").notNull(),
  title: text("title").notNull().default(""),
  body: text("body").notNull(),
  photoUrl: text("photo_url"),
  status: text("status").notNull().default("pending"), // pending | approved | rejected
  helpful: integer("helpful").notNull().default(0),
  adminReply: text("admin_reply"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [uniqueIndex("reviews_user_product").on(t.userId, t.productId), check("rating_rng", sql`${t.rating} between 1 and 5`)]);

export const reviewVotes = pgTable("review_votes", {
  reviewId: integer("review_id").notNull().references(() => reviews.id, { onDelete: "cascade" }),
  voter: text("voter").notNull(),
}, (t) => [primaryKey({ columns: [t.reviewId, t.voter] })]);

export const coupons = pgTable("coupons", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  type: text("type").notNull().default("percent"), // percent | fixed
  value: integer("value").notNull(),
  minSubtotal: integer("min_subtotal").notNull().default(0),
  maxUses: integer("max_uses"),
  used: integer("used").notNull().default(0),
  expiresAt: timestamp("expires_at"),
  active: boolean("active").notNull().default(true),
});

export const giftCards = pgTable("gift_cards", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  initial: integer("initial").notNull(),
  balance: integer("balance").notNull(),
  purchaserEmail: text("purchaser_email"),
  orderId: integer("order_id").references(() => orders.id, { onDelete: "set null" }),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [check("gc_bal", sql`${t.balance} >= 0`)]);

export const commissions = pgTable("commissions", {
  id: serial("id").primaryKey(),
  ref: text("ref").notNull().unique(),
  userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  widthIn: real("width_in").notNull(),
  heightIn: real("height_in").notNull(),
  theme: text("theme").notNull(),
  technique: text("technique").notNull(),
  colors: text("colors").notNull().default(""),
  artistPref: text("artist_pref").notNull().default("No preference"),
  framing: text("framing").notNull().default("Unframed"),
  budgetInr: integer("budget_inr").notNull().default(0),
  deadline: text("deadline"),
  notes: text("notes").notNull().default(""),
  referenceUrls: jsonb("reference_urls").$type<string[]>().notNull().default([]),
  status: text("status").notNull().default("requested"), // requested | quoted | accepted | in_progress | completed | declined
  quoteInr: integer("quote_inr"),
  quoteNote: text("quote_note"),
  progress: jsonb("progress").$type<{ at: string; note: string; photo?: string }[]>().notNull().default([]),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  kind: text("kind").notNull().default("contact"), // contact | inquiry | support
  productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
  userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  email: text("email").notNull(),
  subject: text("subject").notNull().default(""),
  body: text("body").notNull(),
  status: text("status").notNull().default("open"),
  reply: text("reply"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const newsletter = pgTable("newsletter", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  token: text("token").notNull(),
  status: text("status").notNull().default("pending"), // pending | subscribed | unsubscribed
  consentAt: timestamp("consent_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<unknown>().notNull(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const posts = pgTable("posts", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  excerpt: text("excerpt").notNull().default(""),
  body: text("body").notNull().default(""),
  category: text("category").notNull().default("Heritage"),
  motif: text("motif").notNull().default("lotus"),
  palette: text("palette").notNull().default("vermilion"),
  status: text("status").notNull().default("published"),
  publishedAt: timestamp("published_at").notNull().defaultNow(),
});

export const gallery = pgTable("gallery", {
  id: serial("id").primaryKey(),
  imageUrl: text("image_url"),
  motif: text("motif").notNull().default("lotus"),
  palette: text("palette").notNull().default("vermilion"),
  crop: text("crop").notNull().default("50% 50%"),
  caption: text("caption").notNull().default(""),
  productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  body: text("body").notNull().default(""),
  href: text("href"),
  read: boolean("read").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const searches = pgTable("searches", {
  id: serial("id").primaryKey(),
  term: text("term").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const emailLog = pgTable("email_log", {
  id: serial("id").primaryKey(),
  to: text("to").notNull(),
  subject: text("subject").notNull(),
  html: text("html").notNull(),
  status: text("status").notNull(), // sent | logged | failed
  error: text("error"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const auditLogs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
  action: text("action").notNull(),
  entity: text("entity").notNull().default(""),
  entityId: text("entity_id").notNull().default(""),
  meta: jsonb("meta").$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
