import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isRealMode } from '../api';
import { ART } from '../data/assets';
import {
  STORIES,
  type Story,
  type StoryCtaAction,
  getSeenStoryIds,
  markStorySeen,
} from '../data/stories';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronRight, Loader2, Truck } from 'lucide-react';
import { CatalogProductCard } from '../components/catalog/CatalogProductCard';
import { HomeSkeleton } from '../components/Skeletons';
import { ErrorState } from '../components/StateFeedback';
import { StoriesRow } from '../components/stories/StoriesRow';
import { StoryViewer } from '../components/stories/StoryViewer';
import { useStore } from '../context/StoreContext';
import { getCategoryLabel, getDayLabel, getStatusLabel } from '../i18n';
import type { Product } from '../types';
import { HOT_IDS } from '../utils/catalog';

export const HomeView: React.FC = () => {
  const {
    setSheet,
    products,
    productsById,
    productsLoading,
    loadError,
    retryLoad,
    refreshOrders,
    refreshingOrders,
    orders,
    t,
    lang,
    setCat,
    goTab,
    openPage,
    openOrderTrack,
  } = useStore();

  const [slideIdx, setSlideIdx] = useState(0);
  const [carouselPaused, setCarouselPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  // Stories state
  const [seenStoryIds, setSeenStoryIds] = useState<string[]>(() => getSeenStoryIds());
  const [activeStoryId, setActiveStoryId] = useState<string | null>(null);
  const [storyOriginRect, setStoryOriginRect] = useState<DOMRect | null>(null);

  // Pull-to-refresh state
  const [pullDist, setPullDist] = useState(0);
  const [manualRefreshing, setManualRefreshing] = useState(false);
  const pullStartY = useRef<number | null>(null);

  const handleMarkStorySeen = useCallback((id: string) => {
    setSeenStoryIds((prev) => {
      if (prev.includes(id)) return prev;
      return markStorySeen(id);
    });
  }, []);

  const handleStoryCta = useCallback(
    (action: StoryCtaAction) => {
      if (action === 'catalog') {
        goTab('cat');
      } else if (action === 'promo') {
        openPage('promo');
      } else if (action === 'orders') {
        goTab('ord');
      } else if (action.startsWith('product:')) {
        const id = Number(action.split(':')[1]);
        if (Number.isFinite(id)) {
          setSheet({ type: 'prod', id });
        }
      }
    },
    [goTab, openPage, setSheet],
  );

  // Haqiqiy rejimda soxta aksiya slaydlari ko'rsatilmaydi: faqat haqiqiy chegirma pog'onalari + botdagi aksiyali tovar
  const slides = useMemo(() => {
    if (!isRealMode()) return t.heroSlides;
    const tierSlide = t.heroSlides[t.heroSlides.length - 1];
    const promo = products.find((p) => p.promoPct && !p.out);
    const out = [] as typeof t.heroSlides;
    if (promo) {
      out.push({
        ...tierSlide,
        eyebrow: lang === 'ru' ? 'Акция' : 'Aksiya',
        title: `${promo.name} ${promo.vol} — ${promo.promoPct}% ${lang === 'ru' ? 'скидка' : 'chegirma'}`,
        subtitle: lang === 'ru' ? 'Цена уже со скидкой' : 'Narx chegirma bilan ko‘rsatilgan',
        cta: lang === 'ru' ? 'Смотреть' : 'Ko‘rish',
        productId: promo.id,
        targetTab: 'cat',
      });
    }
    out.push({ ...tierSlide, productId: products[0]?.id ?? 0 });
    return out;
  }, [t, products, lang]);
  const stories = useMemo(
    () => (isRealMode() ? STORIES.filter((st) => st.id !== 'weekly-offer' && st.id !== 'mango-bombacha') : STORIES),
    [],
  );
  const currentSlide = slides[slideIdx % slides.length] || slides[0];
  const heroProduct = productsById[currentSlide.productId] || productsById[1] || productsById[0];

  useEffect(() => {
    if (carouselPaused || slides.length <= 1) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [carouselPaused, slides.length]);

  // Category chips derived from live products (tapping opens Katalog at that section)
  const categoryChips = useMemo(() => {
    const keys: string[] = [];
    const seen = new Set<string>();
    for (const p of products) {
      const k = p.cat || 'Boshqa';
      if (!seen.has(k)) {
        seen.add(k);
        keys.push(k);
      }
    }
    return [...keys, 'Aksiya', 'Javonim'];
  }, [products]);

  // "Tez buyurtma": 2-column grid of big-photo product cards (max 6)
  const quickOrderProducts = useMemo(() => {
    const seen = new Set<number>();
    const list: Product[] = [];
    for (const o of orders) {
      if (o.status === 'Bekor qilindi') continue;
      for (const it of o.items) {
        if (seen.has(it.productId)) continue;
        const p = productsById[it.productId];
        if (p && !p.out) {
          seen.add(p.id);
          list.push(p);
        }
        if (list.length >= 6) return list;
      }
    }
    for (const id of HOT_IDS) {
      if (list.length >= 6) break;
      if (seen.has(id)) continue;
      const p = productsById[id];
      if (p && !p.out) {
        seen.add(p.id);
        list.push(p);
      }
    }
    return list.slice(0, 6);
  }, [orders, productsById]);

  const activeOrder = orders.find(
    (o) => o.status === "Yo'lda" || o.status === 'Tasdiqlandi' || o.status === 'Yuborildi',
  );

  const triggerPullRefresh = async () => {
    setManualRefreshing(true);
    try {
      await Promise.all([refreshOrders(), retryLoad()]);
    } finally {
      setManualRefreshing(false);
    }
  };

  if (loadError) {
    return (
      <ErrorState
        title={t.loadErrorTitle}
        retryLabel={t.retryBtn}
        onRetry={() => void retryLoad()}
      />
    );
  }

  if (productsLoading && products.length === 0) {
    return <HomeSkeleton />;
  }

  const isRefreshing = manualRefreshing || refreshingOrders;

  return (
    <div
      onTouchStart={(e) => {
        const mainEl = e.currentTarget.closest('main');
        if (mainEl && mainEl.scrollTop <= 2) {
          pullStartY.current = e.touches[0]?.clientY ?? null;
        } else {
          pullStartY.current = null;
        }
      }}
      onTouchMove={(e) => {
        if (pullStartY.current === null || isRefreshing) return;
        const dy = (e.touches[0]?.clientY ?? 0) - pullStartY.current;
        if (dy > 8) {
          setPullDist(Math.min(68, Math.round(dy * 0.5)));
        }
      }}
      onTouchEnd={() => {
        if (pullDist >= 48 && !isRefreshing) {
          void triggerPullRefresh();
        }
        pullStartY.current = null;
        setPullDist(0);
      }}
      className="space-y-6"
    >
      {/* Pull-to-refresh subtle spinner */}
      {(pullDist > 12 || isRefreshing) && (
        <div className="flex items-center justify-center gap-2 py-1 text-xs font-medium text-[var(--text-muted)]">
          <Loader2
            className={`w-4 h-4 text-[var(--text-secondary)] ${isRefreshing ? 'animate-spin' : ''}`}
            style={
              !isRefreshing
                ? { transform: `rotate(${Math.min(270, pullDist * 4)}deg)` }
                : undefined
            }
          />
          <span>
            {isRefreshing
              ? t.refreshingLabel
              : pullDist >= 48
                ? t.pullToRefreshRelease
                : t.pullToRefreshHint}
          </span>
        </div>
      )}

      {/* b) Stories Row (64 px covers) */}
      <StoriesRow
        stories={stories}
        seenIds={seenStoryIds}
        onOpenStory={(story: Story, rect: DOMRect) => {
          setStoryOriginRect(rect);
          setActiveStoryId(story.id);
        }}
      />

      {/* c) ONE Promo Banner Carousel */}
      <section aria-label={t.promoTitle} className="space-y-2">
        <div
          onMouseEnter={() => setCarouselPaused(true)}
          onMouseLeave={() => setCarouselPaused(false)}
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0]?.clientX ?? null;
            setCarouselPaused(true);
          }}
          onTouchEnd={(e) => {
            const startX = touchStartX.current;
            const endX = e.changedTouches[0]?.clientX;
            touchStartX.current = null;
            if (startX !== null && endX !== undefined) {
              const dx = endX - startX;
              if (Math.abs(dx) > 36) {
                setSlideIdx((prev) =>
                  dx < 0 ? (prev + 1) % slides.length : (prev - 1 + slides.length) % slides.length,
                );
              }
            }
            setCarouselPaused(false);
          }}
          className="v4-card relative aspect-[16/7] min-h-[144px] rounded-[16px] overflow-hidden flex items-stretch"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={slideIdx}
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
              onClick={() => {
                if (currentSlide.targetTab === 'promo') {
                  openPage('promo');
                } else {
                  goTab(currentSlide.targetTab);
                }
              }}
              className="w-full p-4 flex items-center justify-between gap-3 cursor-pointer"
            >
              <div className="flex-1 min-w-0 flex flex-col justify-between h-full py-0.5">
                <div>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[var(--bg-raised)] text-[var(--text-secondary)] text-[11px] font-medium">
                    {currentSlide.eyebrow}
                  </span>
                  <h2 className="mt-1.5 text-[16px] sm:text-[17px] font-semibold leading-snug text-[var(--text-primary)] line-clamp-2 break-words">
                    {currentSlide.title}
                  </h2>
                  <p className="mt-0.5 text-[12px] text-[var(--text-secondary)] line-clamp-1">
                    {currentSlide.subtitle}
                  </p>
                </div>

                <span className="inline-flex items-center gap-0.5 text-[12px] font-medium text-[var(--text-secondary)] pt-1">
                  <span>{currentSlide.cta}</span>
                  <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                </span>
              </div>

              {heroProduct && (
                <div
                  onClick={(e) => {
                    e.stopPropagation();
                    setSheet({ type: 'prod', id: heroProduct.id });
                  }}
                  className="flex-none h-full max-h-[120px] aspect-square rounded-[12px] overflow-hidden v4-press"
                >
                  <img
                    src={isRealMode() ? (slideIdx % slides.length === slides.length - 1 ? ART.discount : heroProduct.photo || ART.discount) : [ART.heroAnor, ART.heroOlxori, ART.discount][slideIdx % 3]}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="flex items-center justify-center">
          {slides.map((s, idx) => {
            const active = idx === slideIdx;
            return (
              <button
                key={s.title}
                type="button"
                aria-label={`${idx + 1} / ${slides.length}`}
                onClick={() => setSlideIdx(idx)}
                className="w-8 h-6 flex items-center justify-center"
              >
                <span
                  className={`h-1.5 rounded-full transition-[width,background-color] duration-200 ${
                    active ? 'w-5 bg-[var(--text-primary)]' : 'w-1.5 bg-[var(--border-strong)]'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </section>

      {/* d) Category chips -> tapping opens Katalog at that section */}
      {categoryChips.length > 0 && (
        <div className="-mx-4 md:mx-0 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-2 px-4 md:px-0 w-max">
            {categoryChips.map((chipKey) => (
              <button
                key={chipKey}
                type="button"
                onClick={() => {
                  setCat(chipKey);
                  goTab('cat');
                }}
                className="v4-press flex-none min-h-[44px] min-w-[60px] px-4 rounded-full bg-[var(--bg-card)] border border-[var(--border-hairline)] text-[14px] font-semibold text-[var(--text-primary)] whitespace-nowrap hover:border-[var(--border-strong)] transition-colors"
              >
                {getCategoryLabel(chipKey, lang)}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* e) "Tez buyurtma": 2-column big-photo product cards (max 6) */}
      {quickOrderProducts.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[17px] font-semibold text-[var(--text-primary)]">
              {t.qaFastOrder}
            </h2>
            <button
              type="button"
              onClick={() => goTab('cat')}
              className="min-h-[44px] -my-2 px-1 inline-flex items-center gap-0.5 text-[13px] font-medium text-[var(--text-secondary)]"
            >
              <span>{t.viewAll}</span>
              <ChevronRight className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 items-stretch">
            {quickOrderProducts.map((p) => (
              <CatalogProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* f) ONLY if active order exists: one slim neutral row */}
      {activeOrder && (
        <button
          type="button"
          onClick={() => openOrderTrack(activeOrder.id)}
          className="v4-card v4-press w-full min-h-[52px] rounded-[16px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:border-[var(--border-strong)] transition-colors"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Truck className="w-[18px] h-[18px] text-[var(--text-secondary)] flex-none" strokeWidth={1.5} />
            <span className="text-[14px] font-medium text-[var(--text-primary)] truncate tabular-nums">
              {t.orderNumberPrefix}{activeOrder.id} · {getStatusLabel(activeOrder.status, lang)} ·{' '}
              {getDayLabel(activeOrder.deliveryDay, lang).toLowerCase()}{' '}
              {activeOrder.deliverySlot === 0 ? '9–13' : '13–18'}
            </span>
          </div>
          <ChevronRight className="w-[18px] h-[18px] text-[var(--text-muted)] flex-none" strokeWidth={1.5} />
        </button>
      )}

      {/* Full-Screen Story Viewer */}
      <StoryViewer
        stories={stories}
        seenIds={seenStoryIds}
        initialStoryId={activeStoryId}
        originRect={storyOriginRect}
        onMarkSeen={handleMarkStorySeen}
        onClose={() => setActiveStoryId(null)}
        onCtaAction={handleStoryCta}
      />
    </div>
  );
};
