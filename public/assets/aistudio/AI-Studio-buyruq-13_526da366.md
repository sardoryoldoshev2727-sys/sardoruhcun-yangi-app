Round 13 — MAKE IT FEEL LIKE THE REFERENCE APPS. I attached 8 screenshots. Study each image carefully before changing code and match their FEEL, not just their features.

ATTACHED IMAGES
1-oqtepa-bosh.jpg — Oqtepa Lavash home: tiny header, ONE promo banner, a row of category chips, then products straight away. Very little text, photos dominate.
2-oqtepa-katalog-toifalar.jpg — sticky chips; the active chip is filled yellow while scrolling (scroll-spy). Big product photos on plain white, price in a light pill under the name.
3-oqtepa-mahsulot-oynasi.jpg — product opens as a bottom sheet: big photo on top, name + price, options, sticky bottom bar "− 1 +" and a dark "Savat · 55 000" button.
4-korzinka-stories-1.jpg and 5-korzinka-stories-2.jpg — full-screen story: thin progress bars at the very top, close X, bold full-bleed creative, ONE white pill button at the bottom ("Xaridlarga o'tish"). This is what our stories must look like.
6-korzinka-aksiya-narx.jpg — promo grid: product photo, round yellow price sticker with old price struck above new price, small "-20%" tag, calm white card, one "Buyurtma" button.
7-korzinka-chegirma-karta.jpg — loyalty card: one soft coloured card, one big number, quiet stats below.
8-HOZIRGI-bosh-sahifa-XATO.jpg — OUR CURRENT HOME. This is the problem: too many blocks, the cart total appears twice (big red card AND green bar), too many red buttons ("Sanash", "Kuzatish", red card), product photos small and pale, three tooltip popups in a row on first open.

WHAT TO DO (UI only)
1. HOME = calm and short, in this order only:
   a) compact header (shop name 17/600, bell, profile);
   b) stories row (keep, covers 64 px);
   c) ONE promo banner carousel (like image 1);
   d) category chips → tapping opens Katalog at that section;
   e) "Tez buyurtma": 2-column big-photo product cards (same card as catalog, max 6);
   f) ONLY if there is an active order: one slim row "Buyurtma #2481 · Yo'lda · ertaga 9–13 ›" (neutral, no red button).
   REMOVE from Home: the big red velvet cart card, the separate "Javonni sanang" task card with countdown (move to Javonim tab badge), the "Mening chegirmam" card (move to Profile and Cart only).
2. ONE CART ENTRY ONLY: the floating green cart bar is the single place showing the cart total on every tab. Never show the cart total twice on one screen.
3. COLOUR DISCIPLINE: anor red ONLY for the active tab, the active chip and story rings. Green ONLY for "+", steppers, cart bar, "Buyurtma berish". Yellow ONLY for price/discount stickers (image 6). All other buttons are neutral (white with hairline border or light grey). Count: at most ONE coloured button visible per screen besides the cart bar.
4. PRODUCT PHOTOS FIRST (images 1, 2, 6): card photo tile is square, pure white, product fills 85–90% of the tile height, crisp (no opacity, no grey overlay, no tinted background). Name 14/500 two lines, volume muted 12, price 16/600. The card is the photo — minimal chrome.
5. CATALOG: keep the current scroll-spy structure; make the active chip a solid fill (anor) like image 2; promo cards like image 6 (round yellow sticker with struck old price, small -% tag).
6. PRODUCT SHEET: match image 3 — photo on top filling the width, name and price, quantity chips (1/3/5/10 quti), sticky bottom bar with stepper on the left and a dark/green "Savatga · 360 000 so'm" on the right.
7. STORIES VIEWER: match images 4–5 exactly — progress bars at the very top edge, close X top right, full-bleed media, one white pill CTA at the bottom, nothing else on the screen.
8. FIRST-OPEN HINTS: show at most ONE hint per session, only on Catalog ("+ bilan qo'shing"), auto-dismiss after 4 s. Remove the other tooltips and the 4-step onboarding modal on Home (keep onboarding code but do not show it automatically).
9. Spacing: 16 px screen padding, 12 px grid gap, 24 px between sections, nothing cramped. Check 360 / 390 / 430 px and dark mode.

STRICT — DO NOT CHANGE: src/api.ts, StoreContext data/persistence logic, discount tier values, whole-box rules, chat polling, navigation stack, sheet init effect. No emojis. Uzbek Latin copy.

Finish: npx tsc --noEmit passes; list changed files; one line confirming the strict items are unchanged.
