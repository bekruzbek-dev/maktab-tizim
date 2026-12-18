// 7-MAKTAB Telegram admin bot — Supabase Edge Function
// Secrets: TELEGRAM_BOT_TOKEN, TELEGRAM_ADMIN_CHAT_ID, TELEGRAM_WEBHOOK_SECRET.
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase Edge Functions.

type Field = { name: string; type?: "number" | "boolean" };
type TableConfig = { title: string; fields: Field[]; list: string[]; readOnly?: boolean; singleton?: boolean };

const TABLES: Record<string, TableConfig> = {
  news: { title: "Yangiliklar", fields: [{name:"title"},{name:"content"},{name:"image_url"}], list: ["id","title","created_at"] },
  school_events: { title: "Tadbirlar", fields: [{name:"title"},{name:"description"},{name:"event_date"},{name:"image_url"}], list: ["id","title","event_date"] },
  school_gallery: { title: "Galereya", fields: [{name:"title"},{name:"description"},{name:"image_url"}], list: ["id","title","created_at"] },
  school_leadership: { title: "Rahbariyat", fields: [{name:"full_name"},{name:"position"},{name:"phone"},{name:"description"},{name:"image_url"}], list: ["id","full_name","position"] },
  school_achievements: { title: "Yutuqlar", fields: [{name:"title"},{name:"description"},{name:"category"},{name:"achievement_date"},{name:"image_url"}], list: ["id","title","category"] },
  school_rooms: { title: "Maktab xonalari", fields: [{name:"name"},{name:"description"},{name:"image_url"},{name:"sort_order",type:"number"}], list: ["id","name","sort_order"] },
  school_pages: { title: "Sayt sahifalari", fields: [{name:"title"},{name:"slug"},{name:"description"},{name:"content"},{name:"image_url"},{name:"icon"},{name:"show_in_menu",type:"boolean"},{name:"is_active",type:"boolean"},{name:"sort_order",type:"number"}], list: ["id","title","slug"] },
  school_settings: {
    title: "Maktab sozlamalari", singleton: true,
    fields: [
      {name:"school_name"},{name:"slogan"},{name:"about_text"},
      {name:"students_count",type:"number"},{name:"teachers_count",type:"number"},
      {name:"classes_count",type:"number"},{name:"experience_years",type:"number"},
      {name:"school_image_url"},{name:"address"},{name:"legal_address"},{name:"location_type"},
      {name:"building_year",type:"number"},{name:"building_condition"},{name:"renovation_year",type:"number"},
      {name:"renovation_type"},{name:"capacity",type:"number"},{name:"education_language"},
      {name:"shifts_count",type:"number"},{name:"teachers_highest_category_count",type:"number"},
      {name:"special_classrooms"},{name:"assembly_hall_condition"},{name:"sports_hall_condition"},
      {name:"library_condition"},{name:"cafeteria_condition"},{name:"phone"},{name:"email"},{name:"working_hours"}
    ],
    list: ["id","school_name"]
  },
  contact_messages: { title: "Murojaatlar", fields: [], list: ["id","created_at"], readOnly: true }
};

const FIELD_LABELS: Record<string,string> = {
  title:"Sarlavha", content:"Matn", image_url:"Rasm havolasi", description:"Tavsif",
  event_date:"Tadbir sanasi", full_name:"To‘liq ism-familiya", position:"Lavozim",
  phone:"Telefon raqami", category:"Yo‘nalish", achievement_date:"Yutuq sanasi",
  name:"Xona nomi", sort_order:"Tartib raqami", slug:"Sahifa manzili",
  icon:"Belgi", show_in_menu:"Menyuda ko‘rsatilsinmi?", is_active:"Faolmi?",
  school_name:"Maktab nomi", slogan:"Shior", about_text:"Maktab haqida",
  students_count:"O‘quvchilar soni", teachers_count:"O‘qituvchilar soni",
  classes_count:"Sinflar soni", experience_years:"Faoliyat yillari",
  address:"Manzil", legal_address:"Rasmiy manzil", location_type:"Joylashuv turi",
  building_year:"Bino qurilgan yil", building_condition:"Bino holati",
  renovation_year:"Ta’mirlangan yil", renovation_type:"Ta’mirlash turi",
  capacity:"Sig‘imi", education_language:"Ta’lim tili", shifts_count:"Smenalar soni",
  teachers_highest_category_count:"Oliy toifali o‘qituvchilar soni",
  special_classrooms:"Maxsus xonalar", assembly_hall_condition:"Faollar zali holati",
  sports_hall_condition:"Sport zali holati", library_condition:"Kutubxona holati",
  cafeteria_condition:"Oshxona holati", email:"Elektron pochta", working_hours:"Ish vaqti"
};
const fieldLabel = (name:string) => FIELD_LABELS[name] ?? name.replaceAll("_"," ");
const env = (key: string) => Deno.env.get(key) ?? "";
const supabaseUrl = env("SUPABASE_URL").replace(/\/$/, "");
const serviceKey = env("SUPABASE_SERVICE_ROLE_KEY");
const botToken = env("TELEGRAM_BOT_TOKEN");
const adminChatId = env("TELEGRAM_ADMIN_CHAT_ID");
const webhookSecret = env("TELEGRAM_WEBHOOK_SECRET");

async function telegram(method: string, body: unknown) {
  const response = await fetch(`https://api.telegram.org/bot${botToken}/${method}`, {
    method: "POST", headers: {"content-type":"application/json"}, body: JSON.stringify(body)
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
      "content-type":"application/json", prefer:"return=representation",
      ...(init.headers || {})
    }
  });
  const raw = await response.text();
  if (!response.ok) throw new Error(raw || "Database xatosi");
  return raw ? JSON.parse(raw) : [];
}
async function send(chatId: string, message: string, keyboard?: unknown[][]) {
  return telegram("sendMessage", {
    chat_id:chatId, text:message, parse_mode:"HTML",
    ...(keyboard ? {reply_markup:{inline_keyboard:keyboard}} : {})
  });
}
const esc = (v: unknown) => String(v ?? "—").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
const menu = () => [
  [{text:"📰 Yangiliklar",callback_data:"table:news"},{text:"📅 Tadbirlar",callback_data:"table:school_events"}],
  [{text:"🖼 Galereya",callback_data:"table:school_gallery"},{text:"👨‍🏫 Rahbariyat",callback_data:"table:school_leadership"}],
  [{text:"🏆 Yutuqlar",callback_data:"table:school_achievements"},{text:"🏫 Xonalar",callback_data:"table:school_rooms"}],
  [{text:"📄 Sahifalar",callback_data:"table:school_pages"},{text:"⚙️ Maktab sozlamalari",callback_data:"table:school_settings"}],
  [{text:"📩 Murojaatlar",callback_data:"table:contact_messages"}]
];
async function setSession(chatId:string,state:Record<string,unknown>) {
  await db("telegram_bot_sessions?on_conflict=chat_id",{
    method:"POST",headers:{prefer:"resolution=merge-duplicates,return=minimal"},
    body:JSON.stringify({chat_id:chatId,state,updated_at:new Date().toISOString()})
  });
}
async function getSession(chatId:string) {
  const rows = await db(`telegram_bot_sessions?chat_id=eq.${encodeURIComponent(chatId)}&select=state`);
  return rows[0]?.state ?? {};
}
function recordLabel(row:Record<string,unknown>) {
  return String(row.title ?? row.full_name ?? row.name ?? row.school_name ?? row.id ?? "Yozuv").slice(0,48);
}
async function showTable(chatId:string,table:string) {
  const c=TABLES[table]; if(!c) return send(chatId,"Kechirasiz, bu bo‘limni topa olmadim. Asosiy menyuga qaytib, qayta urinib ko‘ring.");
  const rows=await db(`${table}?select=*&order=id.desc&limit=8`);
  const formatDate = (value:unknown) => {
    if(!value) return "";
    const d=new Date(String(value));
    return Number.isNaN(d.getTime()) ? String(value) : new Intl.DateTimeFormat("uz-UZ",{day:"2-digit",month:"2-digit",year:"numeric"}).format(d);
  };
  const lines=rows.map((r:Record<string,unknown>,i:number) => {
    const heading=String(r.title ?? r.full_name ?? r.name ?? r.school_name ?? "Ma’lumot");
    const date=r.event_date ?? r.achievement_date ?? r.created_at;
    const extra=r.position ?? r.category ?? r.slug;
    return `<b>🔹 ${i+1}. ${esc(heading)}</b>${extra? `\n   🏷 ${esc(extra)}`:""}${date? `\n   🗓 ${esc(formatDate(date))}`:""}`;
  });
  const buttons:unknown[][]=[];
  if(!c.readOnly && !c.singleton) buttons.push([{text:"➕ Yangi qo‘shish",callback_data:`add:${table}`}]);
  for(const r of rows) buttons.push([{text:`✏️ ${recordLabel(r)}`,callback_data:`record:${table}:${r.id}`}]);
  buttons.push([{text:"⬅️ Asosiy menyu",callback_data:"home"}]);
  await send(chatId,`✨ <b>7-MAKTAB • ${c.title}</b>\n━━━━━━━━━━━━━━\n\n${lines.join("\n\n") || "📭 Bu bo‘limda hozircha ma’lumot yo‘q."}\n\n━━━━━━━━━━━━━━\n👇 <i>Davom etish uchun quyidagi tugmalardan birini tanlang.</i>`,buttons);
}
async function beginAdd(chatId:string,table:string) {
  const c=TABLES[table];
  if(!c || c.readOnly || c.singleton) return send(chatId,"Kechirasiz, bu bo‘limda yangi yozuv qo‘shish imkoniyati mavjud emas.");
  await setSession(chatId,{mode:"add",table,index:0,values:{}});
  await send(chatId,`➕ <b>${c.title}</b> bo‘limiga yangi ma’lumot qo‘shamiz.\n\nIltimos, ${fieldLabel(c.fields[0].name).toLowerCase()}ni kiriting.\n\nMaydonni o‘tkazib yuborish: /skip\nJarayonni bekor qilish: /cancel`);
}
async function beginEdit(chatId:string,table:string,id:string) {
  const c=TABLES[table]; if(!c || c.readOnly) return;
  const rows=await db(`${table}?id=eq.${encodeURIComponent(id)}&select=*`);
  const row=rows[0]; if(!row) return send(chatId,"Kechirasiz, tanlangan ma’lumot topilmadi. Iltimos, ro‘yxatdan qayta tanlang.");
  await setSession(chatId,{mode:"edit",table,id,index:0,values:{},original:row});
  const f=c.fields[0].name;
  await send(chatId,`✏️ <b>${c.title}</b> ma’lumotini tahrirlaymiz.\n\n<b>${fieldLabel(f)}:</b> ${esc(row[f])}\n\nIltimos, yangi qiymatni kiriting. O‘zgarishsiz qoldirish uchun /skip yuboring.\nBekor qilish: /cancel`);
}
function parseValue(field:Field,value:string):unknown {
  if(value==="/skip") return undefined;
  if(field.type==="number") {
    if(value.trim()==="") return null;
    const n=Number(value); if(!Number.isFinite(n)) throw new Error(`“${fieldLabel(field.name)}” maydoniga raqam kiriting.`);
    return n;
  }
  if(field.type==="boolean") {
    const v=value.trim().toLowerCase();
    if(["ha","true","1","yes"].includes(v)) return true;
    if(["yo‘q","yo'q","y oq","false","0","no"].includes(v)) return false;
    throw new Error(`“${fieldLabel(field.name)}” maydoni uchun “ha” yoki “yo‘q” deb javob bering.`);
  }
  return value.trim()==="" ? null : value;
}
async function uploadTelegramPhoto(chatId:string,photo:Record<string,unknown>) {
  const session=await getSession(chatId);
  const config=TABLES[String(session.table)];
  const field=config?.fields[Number(session.index??0)];
  if(!session.mode || field?.name!=="image_url") {
    await send(chatId,"📷 Rasm yuborganingiz uchun rahmat! Hozir rasm kerak bo‘lgan bosqichda emasmiz. Iltimos, bot so‘ragan maydonni to‘ldiring yoki /cancel yuboring.");
    return;
  }
  const sizes=Array.isArray(photo.photo)?photo.photo as Record<string,unknown>[]:[];
  const largest=sizes[sizes.length-1];
  if(!largest?.file_id) throw new Error("Telegram rasmini topa olmadim. Iltimos, rasmni qayta yuboring.");
  const fileResponse=await fetch(`https://api.telegram.org/bot${botToken}/getFile?file_id=${encodeURIComponent(String(largest.file_id))}`);
  const fileResult=await fileResponse.json();
  if(!fileResponse.ok || !fileResult.ok || !fileResult.result?.file_path) throw new Error("Rasmni Telegram'dan yuklab olib bo‘lmadi.");
  const filePath=String(fileResult.result.file_path);
  const download=await fetch(`https://api.telegram.org/file/bot${botToken}/${filePath}`);
  if(!download.ok) throw new Error("Rasm faylini yuklab olishda xatolik yuz berdi.");
  const bytes=await download.arrayBuffer();
  if(bytes.byteLength>8*1024*1024) throw new Error("Rasm hajmi 8 MB dan katta. Iltimos, kichikroq rasm yuboring.");
  const extension=filePath.split(".").pop()?.toLowerCase()==="png"?"png":"jpg";
  const fileName=`telegram/${Date.now()}-${crypto.randomUUID()}.${extension}`;
  const upload=await fetch(`${supabaseUrl}/storage/v1/object/news-images/${fileName}`,{
    method:"POST",
    headers:{apikey:serviceKey,authorization:`Bearer ${serviceKey}`,"content-type":extension==="png"?"image/png":"image/jpeg","x-upsert":"true"},
    body:bytes
  });
  if(!upload.ok) {
    const reason=await upload.text();
    console.error("Storage upload error:",reason);
    throw new Error("Rasmni maktab fayllariga saqlab bo‘lmadi. Storage bucket sozlamalarini tekshirish kerak.");
  }
  const publicUrl=`${supabaseUrl}/storage/v1/object/public/news-images/${fileName}`;
  await send(chatId,"📸 Rasm muvaffaqiyatli yuklandi! Endi uni ma’lumotga biriktiryapman. 😊");
  await handleText(chatId,publicUrl);
}
async function handleText(chatId:string,text:string) {
  if(text==="/cancel"){await setSession(chatId,{});return send(chatId,"Mayli, bu amal bekor qilindi. Hech qanday o‘zgarish kiritilmadi. 😊",menu());}
  const s=await getSession(chatId);
  if(!s.mode) return send(chatId,"Sizga yordam berishga tayyorman. Iltimos, /start buyrug‘ini yuborib, kerakli bo‘limni tanlang.");
  const c=TABLES[String(s.table)]; if(!c){await setSession(chatId,{});return send(chatId,"Kechirasiz, ushbu amal yakunlangan. Davom etish uchun /start buyrug‘ini yuboring.");}
  const fields=c.fields, index=Number(s.index??0), field=fields[index];
  if(!field) {await setSession(chatId,{});return send(chatId,"🌷 Barcha bosqichlar yakunlandi. Asosiy menyuga qaytish uchun /start yuboring.");}
  const values=(s.values??{}) as Record<string,unknown>;
  try {
    const parsed=parseValue(field,text);
    if(parsed!==undefined) values[field.name]=parsed;
    const next=index+1;
    if(next<fields.length){
      await setSession(chatId,{...s,index:next,values});
      const nf=fields[next], old=s.mode==="edit"?(s.original as Record<string,unknown>)?.[nf.name]:undefined;
      return send(chatId,`Iltimos, <b>${fieldLabel(nf.name).toLowerCase()}</b>ni kiriting.${s.mode==="edit"?`\nHozirgi qiymat: ${esc(old)}\nO‘zgarishsiz qoldirish uchun /skip yuboring.`:""}\n\nJarayonni bekor qilish: /cancel`);
    }
    if(s.mode==="edit") {
      const patch=Object.fromEntries(Object.entries(values));
      if(Object.keys(patch).length) await db(`${s.table}?id=eq.${encodeURIComponent(String(s.id))}`,{method:"PATCH",body:JSON.stringify(patch)});
    } else {
      await db(String(s.table),{method:"POST",body:JSON.stringify(values)});
    }
    await setSession(chatId,{});
    return send(chatId,"✅ Ajoyib! Ma’lumot muvaffaqiyatli saqlandi. Yordamingiz uchun rahmat!",[[{text:"⬅️ Bo‘limga qaytish",callback_data:`table:${s.table}`}],[{text:"🏠 Asosiy menyu",callback_data:"home"}]]);
  } catch(e) {
    return send(chatId,`⚠️ ${esc(e instanceof Error?e.message:"Kiritilgan ma’lumotni tekshirib ko‘ring.")}\nIltimos, qayta urinib ko‘ring. Jarayonni to‘xtatish uchun /cancel yuboring.`);
  }
}
Deno.serve(async(request:Request)=>{
  if(request.method!=="POST") return new Response("7-MAKTAB bot ishlayapti",{status:200});
  if(!botToken||!serviceKey||!adminChatId||!webhookSecret||!supabaseUrl) return new Response("Secrets missing",{status:500});
  if(request.headers.get("x-telegram-bot-api-secret-token")!==webhookSecret) return new Response("Forbidden",{status:403});
  try {
    const update=await request.json();
    const chatId=String(update.message?.chat?.id??update.callback_query?.message?.chat?.id??"");
    if(!chatId||chatId!==adminChatId){
      if(chatId && update.message?.chat?.type==="private") await send(chatId,"Assalomu alaykum! Ushbu boshqaruv boti faqat ruxsat berilgan administrator uchun mo‘ljallangan.");
      return new Response("ok");
    }
    if(update.message?.photo){
      await uploadTelegramPhoto(chatId,update.message);
    }
    if(update.message?.text){
      const t=String(update.message.text).trim();
      if(t==="/start"){await setSession(chatId,{});await send(chatId,"🌟 Assalomu alaykum!\n🏫 <b>7-MAKTAB boshqaruv markaziga xush kelibsiz!</b>\n━━━━━━━━━━━━━━\nSizga yordam berishga tayyorman. Marhamat, kerakli bo‘limni tanlang. 😊",menu());}
      else await handleText(chatId,t);
    }
    if(update.callback_query){
      const data=String(update.callback_query.data??"");
      await telegram("answerCallbackQuery",{callback_query_id:update.callback_query.id});
      if(data==="home"){await setSession(chatId,{});await send(chatId,"Yana xush kelibsiz! 😊\nQaysi bo‘lim bilan ishlashni xohlaysiz?",menu());}
      else if(data.startsWith("table:")) await showTable(chatId,data.slice(6));
      else if(data.startsWith("add:")) await beginAdd(chatId,data.slice(4));
      else if(data.startsWith("record:")){
        const [,table,id]=data.split(":");
        const c=TABLES[table]; if(c&&!c.readOnly) await send(chatId,"Marhamat, ushbu ma’lumot bo‘yicha kerakli amalni tanlang:",[[{text:"✏️ Tahrirlash",callback_data:`edit:${table}:${id}`},{text:"🗑 O‘chirish",callback_data:`delete:${table}:${id}`}],[{text:"⬅️ Orqaga",callback_data:`table:${table}`}]]);
      } else if(data.startsWith("edit:")){
        const [,table,id]=data.split(":"); await beginEdit(chatId,table,id);
      } else if(data.startsWith("delete:")){
        const [,table,id]=data.split(":");
        if(TABLES[table]&&!TABLES[table].readOnly) await send(chatId,"Ushbu ma’lumotni o‘chirishni xohlaysizmi? Amalni tasdiqlashdan oldin yaxshilab tekshirib oling.",[[{text:"Ha, o‘chirish",callback_data:`confirm-delete:${table}:${id}`},{text:"Bekor qilish",callback_data:`table:${table}`}]]);
      } else if(data.startsWith("confirm-delete:")){
        const [,table,id]=data.split(":");
        if(TABLES[table]&&!TABLES[table].readOnly){await db(`${table}?id=eq.${encodeURIComponent(id)}`,{method:"DELETE"});await send(chatId,"🗑 Ma’lumot muvaffaqiyatli o‘chirildi. E’tiboringiz uchun rahmat!",[[{text:"⬅️ Bo‘limga qaytish",callback_data:`table:${table}`}] ]);}
      }
    }
    return new Response("ok");
  } catch(error) {
    console.error("telegram-admin error:",error);
    return new Response("Internal error",{status:500});
  }
});
