Round 12 — PREMIUM REDESIGN PASS: Stories, catalog, product sheet, savings card. Goal: the shop-owner app must feel as smooth and "tasty" as the best food and grocery apps in Uzbekistan (Oqtepa Lavash, Korzinka, Yandex Lavka, Uzum Market), but calmer and more premium. Users are small shop owners in Surxondaryo ordering juice by the box several times a day from cheap Android phones inside Telegram — speed, big touch targets and clarity beat decoration.

STRICT — DO NOT CHANGE: src/api.ts (bridge, error handling), StoreContext data/persistence logic, discount tier values, whole-box ordering rules, 8 s chat polling, the navigation stack, the sheet init effect, existing routes and screen order. Put new UI into NEW files (components/stories/*, components/catalog/*, data/stories.ts) and only mount them in existing screens. No emojis anywhere. Uzbek (Latin) copy only.

DESIGN DIRECTION
- Character: fresh, generous, confident. World: pomegranate orchards, cold juice bottles, a busy village shop counter.
- Colour: one brand colour (anor red, existing token) used rarely — primary actions, active chip, active tab, story rings. Green only for the buy path ("Savatga", "Buyurtma berish"). Promo yellow ONLY for discount badges. Everything else warm neutrals (existing light bg, white cards, hairline borders). Dark theme must work for every new part.
- The richness lives in PRODUCT PHOTOS: large, on clean white tiles, consistent size and centring. The UI around them stays quiet.
- Type: one family, weights 400/500/600, sentence case, tabular numbers, one money format "1 248 000 so'm". Titles 22/600, section titles 17/600, body 15, labels 13 muted.
- Spacing on a 4 px grid: screen padding 16, card padding 12–16, gaps 12, 24 between sections. Radius: cards 16, buttons 12, chips full pill, sheets 24 top.
- No gradients on surfaces, no glows, no coloured shadows. Depth = white cards on warm bg + hairline; soft shadow only on floating bars and sheets.

1. STORIES (Home, very top — like Instagram / Korzinka)
   - Horizontal row of round covers: 68 px image inside a 2.5 px ring (anor ring when unseen, hairline grey when seen), 12 px label under each (2 lines max), 12 px gap, row scrolls with momentum and snaps softly.
   - Data in NEW src/data/stories.ts: Story = { id, title, cover, slides: { type: 'image' | 'video', src, durationMs?, caption?, cta?: { label, action: 'catalog' | 'product:<id>' | 'promo' | 'orders' } }[] }. Seed 5 stories with existing ART/product images: "Yangi: Mango bombacha", "Chegirma pog'onalari", "Qanday buyurtma beriladi" (3 slides), "Haftaning taklifi", "Lal Anaar ishlab chiqarish".
   - Seen state per id in localStorage "lal-v4-stories-seen" (try/catch). Unseen first.
2. STORY VIEWER (full-screen overlay, StoryViewer.tsx)
   - Black background, media fills the screen (object-fit cover), safe areas respected.
   - Top: segmented progress bars (one per slide, 2 px, white 35% track, white fill animating linearly), below them small cover + title + "2 soat oldin" style meta, close X on the right, mute toggle for video.
   - Image slide 5 s; video slide muted autoplay playsInline, duration = video length.
   - Gestures: tap right 2/3 = next, tap left 1/3 = previous, press-and-hold = pause (bars freeze, UI fades), swipe down = close with the card shrinking back to its cover circle, swipe left/right = next/previous story with a cube or slide transition. After the last slide go to the next unseen story, then close.
   - Bottom: caption on a soft black-to-transparent scrim; optional CTA as a full-width white pill (dark text) "Katalogga o'tish" / "Aksiyani ko'rish" / "Mahsulotni ko'rish" — closes the viewer and navigates via existing navigation functions.
   - Preload next slide. Light haptic on slide change (Telegram HapticFeedback if available). Open animation: scale from the tapped circle, 280 ms. prefers-reduced-motion: no transitions, still auto-advance.
3. HOME LAYOUT (top to bottom)
   Stories row → compact "Mening chegirmam" card → promo banner carousel (auto-advance 5 s, dots, swipe, 16:7, rounded 16) → "Tez buyurtma" row (last ordered products as horizontal cards with one-tap "+") → existing sections. Pull-to-refresh with a subtle spinner.
4. CATALOG — Oqtepa-style scroll-spy
   - Sticky header: search field + category chips row under it.
   - While scrolling, the chip of the section in view becomes active (filled anor, white text) and the chip row auto-scrolls to keep it centred; tapping a chip smooth-scrolls to its section (offset for the sticky header). IntersectionObserver, no per-frame scroll handlers.
   - 2-column grid. Card: square white photo tile (product centred, 86% height), name (2 lines, 14/500), volume + box size muted 12, price bold 16, and a round 40 px "+" button bottom-right; after first tap it morphs into an inline "− n +" stepper (whole boxes) without opening anything — Yandex Lavka style.
   - Promo product: new price bold, old price struck small muted above it, a round yellow "-7%" badge on the photo corner. "TOP" / "YANGI" as small neutral tags top-left. Only when data provides it — never fake.
   - Out of stock: photo desaturated, "Tugagan" tag, button disabled.
5. PRODUCT SHEET (bottom sheet, 90% height, drag handle, swipe down to close)
   - Big photo with soft bg, name 20/600, volume and "1 qutida 12 dona", price per box and per unit, profit hint small muted ("Sotsangiz foyda: ~24 000 so'm").
   - Stepper large (48 px), quick chips "1 / 3 / 5 / 10 quti".
   - Sticky bottom bar: green "Savatga · 360 000 so'm" full width; after adding — success tick morph + light haptic, sheet stays open with "Savatda: 3 quti".
6. CART BAR & CART
   - Floating cart bar above the tab bar whenever cart is not empty: item count, total, next-tier hint "Yana 140 000 so'm — 7%", button "Savat". Slides up 240 ms.
   - Cart: rows with photo, name, stepper, line total; tier progress bar at top; summary card (subtotal, chegirma in green, jami 28/600); sticky "Buyurtma berish".
7. SAVINGS CARD "Mening chegirmam" (Home compact + Profile full) — loyalty-card style like Korzinka
   - Current tier % big, this month's total, progress bar to next tier with "Yana 320 000 so'm — 7% chegirma", "Shu oy tejadingiz: 84 000 so'm". Read-only values from existing tiers and order data in the store.
   - Profile full version: tier ladder (5% / 7% / ... from data) with the current step highlighted.
8. ORDERS: active order as a hero card with horizontal status timeline (Qabul qilindi → Tasdiqlandi → Yo'lda → Yetkazildi), driver name/phone when present, ETA; history below in a calm list; "Yana buyurtma qilish" as a compact row.
9. EMPTY STATES (friendly, one action, ART illustration): cart "Savatingiz bo'sh" + "Katalogga o'tish"; orders "Hali buyurtma yo'q" + "Birinchi buyurtma"; search "Hech narsa topilmadi" + "Filtrni tozalash".
10. LOADING: skeletons shaped exactly like real cards (stories circles, banner, product grid); images fade in 200 ms; never a blank screen or full-screen spinner.
11. MOTION (subtle, fast): tab switch fade 180 ms, sheet spring 380 ms, press scale 0.97, stepper number roll, cart badge bump on add. Haptics: light on +/−, success on order, error on rejection. No infinite or looping decorative animations. Respect prefers-reduced-motion.
12. BOTTOM TAB BAR: 4–5 tabs, 24 px line icons (one icon set, 1.75 stroke), label 11, active = anor icon + label, inactive muted; cart badge with count.
13. QA: check 360 / 390 / 430 px widths and dark mode for every screen; no truncation or overlap; tap targets ≥ 44 px; text contrast ≥ 4.5:1; works smoothly on a low-end Android (avoid heavy blur filters and large box-shadows on lists; lazy-load images).

Finish: npx tsc --noEmit passes; list every changed and new file; one line confirming api.ts, StoreContext logic, discount rules, chat polling and navigation stack are unchanged.
