import { ART, PHOTOS } from './assets';
import { tiersLine } from '../utils/catalog';

export type StoryCtaAction = 'catalog' | 'promo' | 'orders' | `product:${number}`;

export interface StorySlide {
  id: string;
  type: 'image' | 'video';
  src: string;
  durationMs?: number;
  caption?: string;
  cta?: {
    label: string;
    action: StoryCtaAction;
  };
}

export interface Story {
  id: string;
  title: string;
  meta?: string;
  cover: string;
  slides: StorySlide[];
}

export const STORIES_SEEN_KEY = 'lal-v4-stories-seen';

export const STORIES: Story[] = [
  {
    id: 'mango-bombacha',
    title: 'Yangi: Mango bombacha',
    meta: 'Bugun',
    cover: PHOTOS[6] || ART.promoNew,
    slides: [
      {
        id: 'mango-1',
        type: 'image',
        src: ART.promoNew,
        durationMs: 5000,
        caption: "Yangi partiya keldi: Asia Fruit Mango bombacha 0,25 L — do'kon javonida tez sotiladi.",
        cta: {
          label: "Mahsulotni ko'rish",
          action: 'product:18',
        },
      },
      {
        id: 'mango-2',
        type: 'image',
        src: PHOTOS[6] || ART.promoNew,
        durationMs: 5000,
        caption: '1 qutida 10 dona · bolalar uchun qulay hajm va yuqori ustama.',
        cta: {
          label: "Mahsulotni ko'rish",
          action: 'product:18',
        },
      },
    ],
  },
  {
    id: 'discount-ladder',
    title: "Chegirma pog'onalari",
    meta: '5% · 7% · 10%',
    cover: ART.discount,
    slides: [
      {
        id: 'ladder-1',
        type: 'image',
        src: ART.discount,
        durationMs: 5000,
        get caption() { return `Har bir buyurtma summasiga avtomatik chegirma: ${tiersLine('uz')}.`; },
        cta: {
          label: "Aksiyani ko'rish",
          action: 'promo',
        },
      },
    ],
  },
  {
    id: 'how-to-order',
    title: 'Qanday buyurtma beriladi',
    meta: '3 qadam',
    cover: ART.basket,
    slides: [
      {
        id: 'how-1',
        type: 'image',
        src: ART.shelf,
        durationMs: 5000,
        caption: "1-qadam: Katalog yoki Qoldiq bo‘limidan kerakli ichimlik qutilarini bir bosishda tanlang.",
      },
      {
        id: 'how-2',
        type: 'image',
        src: ART.basket,
        durationMs: 5000,
        caption: "2-qadam: Savatda chegirma bosqichini ko'ring va yetkazib berish vaqtini belgilang.",
      },
      {
        id: 'how-3',
        type: 'image',
        src: ART.delivery,
        durationMs: 5000,
        caption: "3-qadam: 20:00 gacha tasdiqlang — ertaga 9–13 da bepul yetkazib beramiz.",
        cta: {
          label: "Katalogga o'tish",
          action: 'catalog',
        },
      },
    ],
  },
  {
    id: 'weekly-offer',
    title: 'Haftaning taklifi',
    meta: '2 soat oldin',
    cover: PHOTOS[1] || ART.promoPct,
    slides: [
      {
        id: 'weekly-1',
        type: 'image',
        src: ART.promoPct,
        durationMs: 5000,
        caption: "Anor sharbati 1 L da −5% chegirma va 10 qutiga +1 quti sovg'a.",
        cta: {
          label: "Mahsulotni ko'rish",
          action: 'product:1',
        },
      },
      {
        id: 'weekly-2',
        type: 'image',
        src: PHOTOS[1] || ART.promoPct,
        durationMs: 5000,
        caption: 'Termizda eng tez ketadigan 1 L shisha qadoq — doimiy foyda.',
        cta: {
          label: "Mahsulotni ko'rish",
          action: 'product:1',
        },
      },
    ],
  },
  {
    id: 'lal-production',
    title: 'Lal Anaar ishlab chiqarish',
    meta: '2015 yildan',
    cover: ART.heroAnor,
    slides: [
      {
        id: 'prod-1',
        type: 'image',
        src: ART.heroAnor,
        durationMs: 5000,
        caption: 'Surxondaryo anor bog‘laridan tabiiy sharbatlar — 2015 yildan beri ulgurji hamkorlik.',
      },
      {
        id: 'prod-2',
        type: 'image',
        src: ART.heroOlxori,
        durationMs: 5000,
        caption: "To'g'ridan-to'g'ri zavod narxida, ertangi kun bepul yetkazish bilan.",
        cta: {
          label: "Katalogga o'tish",
          action: 'catalog',
        },
      },
    ],
  },
];

export function getSeenStoryIds(): string[] {
  try {
    const raw = window.localStorage.getItem(STORIES_SEEN_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function markStorySeen(id: string): string[] {
  const existing = getSeenStoryIds();
  if (existing.includes(id)) return existing;
  const next = [...existing, id];
  try {
    window.localStorage.setItem(STORIES_SEEN_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage write failure
  }
  return next;
}
