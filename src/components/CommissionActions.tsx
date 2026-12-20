"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function CommissionActions({ refId, status, email }: { refId: string; status: string; email?: string }) {
  const router = useRouter(); const [note, setNote] = useState(""); const [msg, setMsg] = useState("");
  async function act(action: string) {
    const r = await fetch(`/api/commissions/${refId}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, note, email }) });
    const j = await r.json(); setMsg(r.ok ? "Done." : j.error); if (r.ok) router.refresh();
  }
  if (!["quoted", "in_progress"].includes(status)) return null;
  return (
    <div className="mt-5 space-y-3"><textarea className="box-field" placeholder="Revision notes (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
      <div className="flex flex-wrap gap-3">{status === "quoted" && <button className="btn btn-green" onClick={() => act("accept")}>Approve quotation</button>}<button className="btn btn-ghost" onClick={() => act("revise")}>Request revision</button>{status === "quoted" && <button className="text-[13px] underline" onClick={() => act("decline")}>Decline</button>}</div><p role="status" className="text-[13px] text-forest">{msg}</p></div>
  );
}
