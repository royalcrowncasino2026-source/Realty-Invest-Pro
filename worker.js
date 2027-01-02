// PART 12 / 12 : worker.js (SEPARATE FILE IN REPO ROOT — TELEGRAM APPROVAL WORKER)
const BOT_TOKEN = process.env.BOT_TOKEN || "9170229936:AAFpym9KL6ar9M5iFcj15IjNcYbGimoCYjg";
const ADMIN_CHAT_ID = String(process.env.ADMIN_CHAT_ID || "9251859190");
const RTDB_BASE = (process.env.RTDB_BASE || "https://realtyinvestpro-e237b-default-rtdb.firebaseio.com").replace(/\/+$/, "");
const RTDB_AUTH = process.env.RTDB_AUTH || "AIzaSyDKEk4x6JIJaYp3XaTMwVNBbPJG2Q-8Qy0";

const phoneKey = p => String(p || "").replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
const dbUrl = path => `${RTDB_BASE}/${path}.json?auth=${encodeURIComponent(RTDB_AUTH)}`;
const dbGet = async p => {
  try { const r = await fetch(dbUrl(p)); return r.ok ? await r.json() : null; } catch { return null; }
};
const dbPatch = async (p, d) => {
  try { return await fetch(dbUrl(p), { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d) }); } catch { return null; }
};
const tgApi = async (m, b) => {
  const r = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${m}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(b)
  });
  return r.json();
};

async function handleCallback(cq) {
  const [action, id] = String(cq.data || "").split(":");
  const msg = cq.message;
  if (!id || !msg) return;

  if (action === "approve_dep" || action === "reject_dep") {
    const dep = (await dbGet(`pendingDeposits/${id}`)) || (await dbGet(`deposits/${id}`));
    if (!dep || dep.processed) {
      return tgApi("answerCallbackQuery", { callback_query_id: cq.id, text: "Already processed!", show_alert: true });
    }
    const p10 = phoneKey(dep.phone);
    const amt = Number(dep.amount || 0);
    const ok = action === "approve_dep";
    const status = ok ? "APPROVED" : "REJECTED";

    await Promise.all([
      dbPatch(`pendingDeposits/${id}`, { status, processed: true }),
      dbPatch(`deposits/${id}`, { status, processed: true }),
      p10 ? dbPatch(`users/${p10}/deposits/${id}`, { status, processed: true }) : null
    ]);

    if (ok && p10) {
      const st = (await dbGet(`users/${p10}/state`)) || {};
      await dbPatch(`users/${p10}/state`, {
        rechargeBalance: Number(st.rechargeBalance || 0) + amt,
        totalDeposited: Number(st.totalDeposited || 0) + amt
      });
    }

    const text = `${msg.caption || msg.text || ""}\n\n${ok ? `✅ APPROVED & CREDITED (₹${amt.toFixed(2)})` : `❌ REJECTED (₹${amt.toFixed(2)})`}`;
    if (msg.caption) {
      await tgApi("editMessageCaption", { chat_id: msg.chat.id, message_id: msg.message_id, caption: text, parse_mode: "HTML" });
    } else {
      await tgApi("editMessageText", { chat_id: msg.chat.id, message_id: msg.message_id, text, parse_mode: "HTML" });
    }
    await tgApi("answerCallbackQuery", { callback_query_id: cq.id, text: status });
  }

  if (action === "approve_wd" || action === "reject_wd") {
    const wd = (await dbGet(`pendingWithdrawals/${id}`)) || (await dbGet(`withdrawals/${id}`));
    if (!wd || wd.processed) {
      return tgApi("answerCallbackQuery", { callback_query_id: cq.id, text: "Already processed!", show_alert: true });
    }
    const p10 = phoneKey(wd.phone);
    const amt = Number(wd.amount || 0);
    const ok = action === "approve_wd";
    const status = ok ? "APPROVED" : "REJECTED";

    await Promise.all([
      dbPatch(`pendingWithdrawals/${id}`, { status, processed: true }),
      dbPatch(`withdrawals/${id}`, { status, processed: true }),
      p10 ? dbPatch(`users/${p10}/withdrawals/${id}`, { status, processed: true }) : null
    ]);

    if (!ok && p10) {
      const st = (await dbGet(`users/${p10}/state`)) || {};
      await dbPatch(`users/${p10}/state`, {
        earningsBalance: Number(st.earningsBalance || 0) + amt,
        totalWithdrawn: Math.max(0, Number(st.totalWithdrawn || 0) - amt)
      });
    }

    const text = `${msg.text || ""}\n\n${ok ? `✅ WITHDRAWAL APPROVED (₹${amt.toFixed(2)})` : `❌ REJECTED & REFUNDED (₹${amt.toFixed(2)})`}`;
    await tgApi("editMessageText", { chat_id: msg.chat.id, message_id: msg.message_id, text, parse_mode: "HTML" });
    await tgApi("answerCallbackQuery", { callback_query_id: cq.id, text: status });
  }
}

let offset = 0;
(async function poll() {
  while (true) {
    try {
      const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/getUpdates?timeout=25&offset=${offset}`);
      const json = await res.json();
      for (const upd of (json.result || [])) {
        offset = upd.update_id + 1;
        const cq = upd.callback_query;
        if (cq && (String(cq.from?.id) === ADMIN_CHAT_ID || String(cq.message?.chat?.id) === ADMIN_CHAT_ID)) {
          await handleCallback(cq);
        }
      }
    } catch {
      await new Promise(r => setTimeout(r, 3000));
    }
  }
})();
