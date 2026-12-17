// 7-MAKTAB Telegram Admin Bot
// Deploy as Supabase Edge Function: telegram-admin
// Required secrets: TELEGRAM_BOT_TOKEN, TELEGRAM_ADMIN_CHAT_ID,
// TELEGRAM_WEBHOOK_SECRET, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.

const TABLES: Record<string, { title: string; fields: string[]; list: string[]; readOnly?: boolean }> = {
  news: { title: "Yangiliklar", fields: ["title", "content", "image_url"], list: ["id", "title", "created_at"] },
  school_events: { title: "Tadbirlar", fields: ["title", "description", "event_date", "image_url"], list: ["id", "title", "event_date"] },
  school_gallery: { title: "Galereya", fields: ["title", "description", "image_url"], list: ["id", "title", "created_at"] },
  school_leadership: { title: "Rahbariyat", fields: ["full_name", "position", "phone", "description", "image_url"], list: ["id", "full_name", "position"] },
  school_achievements: { title: "Yutuqlar", fields: ["title", "description", "category", "achievement_date", "image_url"], list: ["id", "title", "category"] },
  school_rooms: { title: "Maktab xonalari", fields: ["name", "description", "image_url", "sort_order"], list: ["id", "name", "sort_order"] },
  school_pages: { title: "Sayt sahifalari", fields: ["title", "slug", "description", "content", "image_url", "icon", "show_in_menu", "is_active", "sort_order"], list: ["id", "title", "slug"] },
  school_settings: { title: "Maktab sozlamalari", fields: ["school_name", "slogan", "about_text", "students_count", "teachers_count", "classes_count", "experience_years", "school_image_url", "address", "legal_address", "phone", "email", "working_hours"], list: ["id", "school_name"] },
  contact_messages: { title: "Murojaatlar", fields: [], list: ["id", "name", "phone", "message", "created_at"], readOnly: true },
};

const env = (key: string) => Deno.env.get(key) ?? "";
const supabaseUrl = env("SUPABASE_URL").replace(/\/$/, "");
const serviceKey = env("SUPABASE_SERVICE_ROLE_KEY");
const botToken = env("TELEGRAM_BOT_TOKEN");
const adminChatId = env("TELEGRAM_ADMIN_CHAT_ID");
const webhookSecret = env("TELEGRAM_WEBHOOK_SECRET");

async function telegram(method: string, body: unknown) {
  const response = await fetch(`https://api.telegram.org/bot${botToken}/${method}`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok || !result.ok) throw new Error(result.description || "Telegram API xatosi");
  return result;
}
async function db(path: string, init: RequestInit = {}) {
  const response = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: serviceKey, authorization: `Bearer ${serviceKey}`,
      "content-type": "application/json", prefer: "return=representation",
      ...(init.headers || {}),
    },
  });
  const raw = await response.text();
  if (!response.ok) throw new Error(raw || "Database xatosi");
  return raw ? JSON.parse(raw) : [];
}
async function send(chatId: string, text: string, keyboard?: unknown[][]) {
  return telegram("sendMessage", {
    chat_id: chatId, text, parse_mode: "HTML",
    ...(keyboard ? { reply_markup: { inline_keyboard: keyboard } } : {}),
  });
}
const esc = (value: unknown) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const menu = () => [
  [{ text: "📰 Yangiliklar", callback_data: "table:news" }, { text: "📅 Tadbirlar", callback_data: "table:school_events" }],
  [{ text: "🖼 Galereya", callback_data: "table:school_gallery" }, { text: "👨‍🏫 Rahbariyat", callback_data: "table:school_leadership" }],
  [{ text: "🏆 Yutuqlar", callback_data: "table:school_achievements" }, { text: "🏫 Xonalar", callback_data: "table:school_rooms" }],
  [{ text: "📄 Sahifalar", callback_data: "table:school_pages" }, { text: "⚙️ Maktab sozlamalari", callback_data: "table:school_settings" }],
  [{ text: "📩 Murojaatlar", callback_data: "table:contact_messages" }],
];
async function setSession(chatId: string, state: Record<string, unknown>) {
  await db("telegram_bot_sessions?on_conflict=chat_id", {
    method: "POST", headers: { prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ chat_id: chatId, state, updated_at: new Date().toISOString() }),
  });
}
async function getSession(chatId: string) {
  const rows = await db(`telegram_bot_sessions?chat_id=eq.${encodeURIComponent(chatId)}&select=state`);
  return rows[0]?.state ?? {};
}
async function showTable(chatId: string, table: string) {
  const config = TABLES[table];
  if (!config) return send(chatId, "Bo‘lim topilmadi.");
  const rows = await db(`${table}?select=${config.list.join(",")}&order=id.desc&limit=8`);
  const lines = rows.map((row: Record<string, unknown>) => config.list.map((key) => `${key}: ${esc(row[key])}`).join("\n"));
  const actions: unknown[][] = [];
  if (!config.readOnly) actions.push([{ text: "➕ Yangi qo‘shish", callback_data: `add:${table}` }]);
  rows.slice(0, 8).forEach((row: Record<string, unknown>) => {
    actions.push([{ text: `✏️ ${String(row.title ?? row.full_name ?? row.name ?? row.school_name ?? row.id).slice(0, 48)}`, callback_data: `record:${table}:${row.id}` }]);
  });
  actions.push([{ text: "⬅️ Asosiy menyu", callback_data: "home" }]);
  await send(chatId, `<b>${config.title}</b>\n\n${lines.join("\n\n") || "Hozircha ma’lumot yo‘q."}`, actions);
}
async function beginAdd(chatId: string, table: string) {
  const config = TABLES[table];
  if (!config || config.readOnly) return send(chatId, "Bu bo‘limga ma’lumot qo‘shib bo‘lmaydi.");
  await setSession(chatId, { mode: "add", table, index: 0, values: {} });
  await send(chatId, `➕ <b>${config.title}</b>\n\n${config.fields[0]} maydonini yuboring. Bekor qilish: /cancel`);
}
async function beginEdit(chatId: string, table: string, id: string) {
  const config = TABLES[table];
  if (!config || config.readOnly) return;
  const rows = await db(`${table}?id=eq.${encodeURIComponent(id)}&select=*`);
  const row = rows[0];
  if (!row) return send(chatId, "Yozuv topilmadi.");
  await setSession(chatId, { mode: "edit", table, id, index: 0, values: {}, original: row });
  await send(chatId, `✏️ <b>${config.title} #${esc(id)}</b>\n\nMaydon: <b>${config.fields[0]}</b>\nHozirgi qiymat: ${esc(row[config.fields[0]])}\n\nYangi qiymatni yuboring. O‘zgartirmaslik uchun /skip. Bekor qilish: /cancel`);
}
async function handleText(chatId: string, text: string) {
  if (text === "/cancel") { await setSession(chatId, {}); return send(chatId, "Amal bekor qilindi.", menu()); }
  const state = await getSession(chatId);
  if (!state.mode) return send(chatId, "Menyudan bo‘lim tanlang: /start");
  const config = TABLES[state.table as string];
  if (!config) { await setSession(chatId, {}); return send(chatId, "Sessiya tugadi. /start"); }
  const fields = config.fields;
  const index = Number(state.index ?? 0);
  const values = (state.values ?? {}) as Record<string, unknown>;
  if (state.mode === "add" || state.mode === "edit") {
    if (text !== "/skip") values[fields[index]] = text;
    const next = index + 1;
    if (next < fields.length) {
      await setSession(chatId, { ...state, index: next, values });
      const label = fields[next];
      const current = state.mode === "edit" ? (state.original as Record<string, unknown>)[label] : "";
      return send(chatId, `Maydon: <b>${label}</b>${current ? `\nHozirgi: ${esc(current)}` : ""}\nQiymatni yuboring.${state.mode === "edit" ? " O‘zgartirmaslik: /skip" : ""}\nBekor qilish: /cancel`);
    }
    if (state.mode === "edit") {
      const patch = Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined));
      if (Object.keys(patch).length) await db(`${state.table}?id=eq.${encodeURIComponent(String(state.id))}`, { method: "PATCH", body: JSON.stringify(patch) });
    } else {
      await db(String(state.table), { method: "POST", body: JSON.stringify(values) });
    }
    await setSession(chatId, {});
    return send(chatId, "✅ Ma’lumot saqlandi!", [[{ text: "⬅️ Bo‘limga qaytish", callback_data: `table:${state.table}` }], [{ text: "🏠 Asosiy menyu", callback_data: "home" }]]);
  }
}
Deno.serve(async (request) => {
  if (request.method !== "POST") return new Response("7-MAKTAB bot ishlayapti", { status: 200 });
  if (!botToken || !serviceKey || !adminChatId || !webhookSecret) return new Response("Secrets missing", { status: 500 });
  if (request.headers.get("x-telegram-bot-api-secret-token") !== webhookSecret) return new Response("Forbidden", { status: 403 });
  try {
    const update = await request.json();
    const chatId = String(update.message?.chat?.id ?? update.callback_query?.message?.chat?.id ?? "");
    if (!chatId || chatId !== adminChatId) {
      if (update.message?.chat?.id) await send(chatId, "⛔ Bu bot faqat administrator uchun.");
      return new Response("ok");
    }
    if (update.message?.text) {
      const text = update.message.text.trim();
      if (text === "/start") { await setSession(chatId, {}); await send(chatId, "🏫 <b>7-MAKTAB ADMIN</b>\nBoshqaruv bo‘limini tanlang:", menu()); }
      else await handleText(chatId, text);
    }
    if (update.callback_query) {
      const data = String(update.callback_query.data ?? "");
      await telegram("answerCallbackQuery", { callback_query_id: update.callback_query.id });
      if (data === "home") { await setSession(chatId, {}); await send(chatId, "🏫 <b>7-MAKTAB ADMIN</b>\nBo‘limni tanlang:", menu()); }
      else if (data.startsWith("table:")) await showTable(chatId, data.slice(6));
      else if (data.startsWith("add:")) await beginAdd(chatId, data.slice(4));
      else if (data.startsWith("record:")) {
        const [, table, id] = data.split(":");
        const config = TABLES[table];
        if (config && !config.readOnly) await send(chatId, `Yozuv #${esc(id)}`, [[{ text: "✏️ Tahrirlash", callback_data: `edit:${table}:${id}` }, { text: "🗑 O‘chirish", callback_data: `delete:${table}:${id}` }], [{ text: "⬅️ Orqaga", callback_data: `table:${table}` }]]);
      } else if (data.startsWith("edit:")) {
        const [, table, id] = data.split(":"); await beginEdit(chatId, table, id);
      } else if (data.startsWith("delete:")) {
        const [, table, id] = data.split(":");
        if (TABLES[table] && !TABLES[table].readOnly) {
          await setSession(chatId, { mode: "delete-confirm", table, id });
          await send(chatId, `#${esc(id)} yozuvini o‘chirishni tasdiqlaysizmi?`, [[{ text: "Ha, o‘chirish", callback_data: `confirm-delete:${table}:${id}` }, { text: "Bekor qilish", callback_data: `table:${table}` }]]);
        }
      } else if (data.startsWith("confirm-delete:")) {
        const [, table, id] = data.split(":");
        if (TABLES[table] && !TABLES[table].readOnly) {
          await db(`${table}?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" });
          await send(chatId, "🗑 Yozuv o‘chirildi.", [[{ text: "⬅️ Bo‘limga qaytish", callback_data: `table:${table}` }]]);
        }
      }
    }
    return new Response("ok");
  } catch (error) {
    console.error(error);
    return new Response("Internal error", { status: 500 });
  }
});
