import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { ADMIN_ROLES, getUser } from "./auth";

/** Returns the order only if the viewer owns it, is staff, or supplies the matching order email (guest tracking). */
export async function loadOrder(number: string, email?: string) {
  const [o] = await db.select().from(orders).where(eq(orders.number, number));
  if (!o) return null;
  const me = await getUser();
  const allowed = (me && (me.id === o.userId || ADMIN_ROLES.includes(me.role))) || (email && email.toLowerCase() === o.email.toLowerCase());
  return allowed ? o : null;
}
