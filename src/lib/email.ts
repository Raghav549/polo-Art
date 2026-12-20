import "server-only";
import { db } from "@/db";
import { emailLog } from "@/db/schema";
import { SITE_URL } from "./format";

export function emailShell(title: string, bodyHtml: string) {
  return `<!doctype html><html><body style="margin:0;background:#F2E8D6;font-family:Helvetica,Arial,sans-serif;color:#211D19">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 12px">
<table width="560" cellpadding="0" cellspacing="0" style="background:#F7F1E5;border:1px solid #d9c9a8">
<tr><td style="background:#681B20;padding:28px;text-align:center"><span style="font-family:Georgia,'Times New Roman',serif;font-size:34px;color:#F7F1E5;letter-spacing:.5px">Polo <i>Art</i></span><div style="height:1px;background:#C49336;width:120px;margin:12px auto 0"></div></td></tr>
<tr><td style="padding:36px 40px"><h1 style="font-family:Georgia,serif;font-weight:400;font-size:26px;margin:0 0 16px">${title}</h1><div style="font-size:15px;line-height:1.7">${bodyHtml}</div></td></tr>
<tr><td style="padding:20px 40px;border-top:1px solid #d9c9a8;font-size:12px;color:#6b5f52">Polo Art · Authentic Madhubani &amp; Mithila art · <a href="${SITE_URL}" style="color:#A52A24">${SITE_URL.replace(/^https?:\/\//, "")}</a></td></tr>
</table></td></tr></table></body></html>`;
}

export const button = (href: string, label: string) =>
  `<p style="margin:24px 0"><a href="${href}" style="background:#124F42;color:#fff;text-decoration:none;padding:12px 26px;border-radius:999px;font-size:14px">${label}</a></p>`;

/** Sends through Resend when RESEND_API_KEY is configured; otherwise records the message in email_log. */
export async function sendEmail(to: string, subject: string, title: string, bodyHtml: string) {
  const html = emailShell(title, bodyHtml);
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    await db.insert(emailLog).values({ to, subject, html, status: "logged" });
    return { ok: true, logged: true };
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM || "Polo Art <onboarding@resend.dev>", to, subject, html }),
    });
    if (!res.ok) throw new Error(await res.text());
    await db.insert(emailLog).values({ to, subject, html, status: "sent" });
    return { ok: true, logged: false };
  } catch (e) {
    await db.insert(emailLog).values({ to, subject, html, status: "failed", error: String(e).slice(0, 500) });
    return { ok: false, logged: false };
  }
}
