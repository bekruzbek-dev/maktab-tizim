# 7-MAKTAB Telegram Admin Bot

Bot username: @maktab_admin_7_bot

## Xavfsizlik
- Bot tokenini hech qachon GitHub fayllariga yozmang.
- Faqat TELEGRAM_ADMIN_CHAT_ID ga teng Telegram chat ID boshqaruvga kira oladi.
- Telegram webhook maxfiy header bilan tekshiriladi.
- Service-role kalit faqat Supabase Edge Function secrets ichida turadi.

## Supabase tayyorlash
1. Supabase Dashboard → SQL Editor → New query.
2. `supabase/migrations/20261217_telegram_bot_sessions.sql` faylidagi SQL ni Run qiling.
3. Edge Function `telegram-admin` ni deploy qiling (Supabase CLI yoki Dashboard).
4. Edge Function secrets:
   - `TELEGRAM_BOT_TOKEN` = BotFather bergan token
   - `TELEGRAM_ADMIN_CHAT_ID` = administrator Telegram chat ID (raqam)
   - `TELEGRAM_WEBHOOK_SECRET` = uzun tasodifiy maxfiy matn
   - `SUPABASE_URL` va `SUPABASE_SERVICE_ROLE_KEY` = Supabase project qiymatlari

## Webhook ulash
Function deploy qilingandan keyin quyidagi URL ni brauzerda oching yoki terminaldan yuboring. TOKEN va SECRET qiymatlarini o'zingiz almashtiring:

```text
https://api.telegram.org/bot<TOKEN>/setWebhook?url=https://<PROJECT_REF>.supabase.co/functions/v1/telegram-admin&secret_token=<SECRET>
```

Chat ID ni aniqlash uchun vaqtincha botga /start yuborib getUpdates ishlatish mumkin, ammo webhook avval ulanmagan bo‘lishi kerak. Tokenni URL yoki skrinshotda boshqalarga ko‘rsatmang.

## Hozirgi bot funksiyalari
- Yangiliklar, tadbirlar, galereya, rahbariyat, yutuqlar, xonalar, sahifalar va maktab sozlamalarini ko‘rish.
- Ushbu bo‘limlarga yozuv qo‘shish, tahrirlash va o‘chirish.
- Murojaatlarni ko‘rish (o‘chirish/tahrirlash o‘chiq).
- Rasm maydonlariga hozircha ommaviy rasm URL manzilini yuborish kerak.

Eslatma: `school_settings` jadvalida bitta qator mavjud bo‘lishi va jadval ustunlari loyiha CMS dagi ustunlar bilan mos bo‘lishi kerak. Botni real ishlatishdan oldin Supabase jadval nomlari/ustunlari tekshirilsin.
