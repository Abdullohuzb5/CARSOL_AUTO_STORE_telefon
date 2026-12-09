CARSOL AUTO — React asosidagi mahalliy internet-do‘kon.

TEXNOLOGIYALAR:
- React va JavaScript (Vite orqali).
- Supabase sozlanmagan bo‘lsa, mahsulotlar, savatcha, profillar, buyurtmalar va
  sozlamalar demo rejimida browser localStorage xotirasida saqlanadi.
- Supabase sozlanganda mahsulotlar, buyurtmalar, sozlamalar va profillar umumiy
  PostgreSQL bazasida saqlanadi; kirish Supabase Auth email/parol orqali bo‘ladi.
- Supabase Edge Function namunasi `supabase/functions/whoami` ichida mavjud.

ISHGA TUSHIRISH:
1. Node.js o‘rnatilgan bo‘lsin.
2. Loyiha papkasida `npm install` buyrug‘ini bajaring.
3. `npm run dev` buyrug‘ini bajaring.
4. Terminal ko‘rsatgan lokal manzilni brauzerda oching.
5. Tekshiruv/prod build uchun `npm run build` bajaring.

SUPABASE EDGE FUNCTION:
- `whoami` funksiyasi Supabase JWT bilan autentifikatsiya qilingan foydalanuvchini
  aniqlaydi va uning ID hamda emailini qaytaradi.
- Edge Function uchun `@supabase/server` npm orqali o‘rnatilmaydi; funksiya
  `npm:@supabase/server@1` modulini bevosita import qiladi.
- Supabase Edge Functions uchun SDK’ni `npm install` qilish shart emas; `npm:`
  import ishlatiladi. Edge Function backend secretlarini o‘qiydi; maxfiy kalitni
  frontend kodiga, `.env.local` fayliga yoki repoga qo‘shmang.
- Lokal ishlatish uchun Supabase CLI va Docker kerak: `supabase start`, so‘ng
  boshqa terminalda `supabase functions serve whoami`.
- Loyihaga bog‘langan Supabase CLI bilan joylash: `supabase functions deploy whoami`.

SUPABASE MA’LUMOTLAR BAZASINI SOZLASH:
1. Supabase loyihasida `supabase/migrations` migratsiyasini qo‘llang:
   `npx supabase login`
   `npx supabase link --project-ref rslnxpjoahnpfqnduwup`
   `npx supabase db push --remote`
2. `.env.example` faylidan `.env.local` nusxa yarating. Supabase Dashboard >
   Project Settings > API’dan Project URL va publishable/anon keyni kiriting.
   `VITE_SUPABASE_PUBLISHABLE_KEY` maydoniga faqat publishable kalit yoziladi.
3. Birinchi admin uchun sayt orqali email bilan hisob yarating. Email tasdiqlanib,
   profili yaratilgach, Supabase SQL Editor’da quyidagini bajaring (emailni almashtiring):
   `update public.profiles set role = 'admin', is_primary = true where email = 'admin@example.com';`
4. Adminlarga email taklif yuborish Edge Function’ini deploy qiling:
   Avval Supabase Dashboard > Edge Functions > Secrets’da
   `SUPABASE_SECRET_KEY` nomli secret yarating.
   `supabase functions deploy invite-admin`
   Secret keyni frontend `.env` fayliga yoki GitHub’ga hech qachon qo‘ymang.
5. Supabase Auth URL Configuration’da sayt manzilingizni Site URL va Redirect URLs
   ro‘yxatiga qo‘shing. Email tasdiqlash sozlamalarini ham tekshiring.
6. `.env.local` saqlangach, `npm run dev` yoki `npm run build` bajaring.
- Mahsulotlar va do‘kon sozlamalarini hamma ko‘ra oladi; faqat adminlar o‘zgartiradi.
- Buyurtmalarni mijozlar yuboradi; ularni ko‘rish va boshqarish faqat adminlarga ochiq.
- Eski localStorage foydalanuvchilari, katalog va buyurtmalar avtomatik ko‘chmaydi.
  Foydalanuvchilar yangi email hisob ochishi kerak; avvalgi ma’lumotlarni alohida
  eksport/import qilish lozim.

SUPABASE MCP (IXTIYORIY):
- Copilot CLI o‘rnatilgach, Supabase MCP serverini read-only rejimda qo‘shish:
  `copilot mcp add --transport http supabase "https://mcp.supabase.com/mcp?project_ref=rslnxpjoahnpfqnduwup&read_only=true&features=docs%2Caccount%2Cdatabase%2Cdebugging%2Cdevelopment%2Cfunctions%2Cbranching%2Cfeedback%2Cnotebooks"`
- Keyin `copilot -i /mcp` buyrug‘ini bajarib, ko‘rsatilgan autentifikatsiya
  jarayonini yakunlang. Server sozlamalari shaxsiy Copilot konfiguratsiyasida
  saqlanadi; MCP’dan foydalanish uchun Supabase hisobiga ruxsat kerak.

MAHSULOTLAR:
- Demo rejimida birinchi ishga tushganda namunaviy katalog localStorage’ga yoziladi.
- Supabase rejimida migratsiya namunaviy mahsulotlarni bazaga qo‘shadi.
- Admin paneldagi “Mahsulot qo‘shish” mavjud birinchi mahsulotdan mustaqil nusxa
  yaratadi. ID va mahsulot kodi takrorlanmas tarzda avtomatik yaratiladi.
- Nusxa faqat “Saqlash” bosilganda katalogga yoziladi; “Bekor qilish” nusxani
  tashlab yuboradi.
- Mahsulot rasmi brauzerda Data URL ko‘rinishida saqlanadi; rasm fayli 1 MB’dan
  kichik bo‘lishi kerak.

ADMIN VA PROFIL:
- Supabase rejimida ro‘yxatdan o‘tgan barcha hisoblar oddiy foydalanuvchi bo‘ladi;
  birinchi adminni Supabase SQL Editor orqali admin qilib belgilang.
- Admin boshqa profillarga admin huquqini beradi yoki adminlikni olib tashlaydi.
- Supabase sozlanmagan holat faqat demo/localStorage rejimidir; brauzerdagi admin
  huquqi server tomonidan himoyalanmaydi.
- Savatcha va mavzu brauzerda qoladi. Buyurtmalar, mahsulotlar va sozlamalar Supabase
  sozlanganda umumiy bazada bo‘ladi.
