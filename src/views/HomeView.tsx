import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ART } from '../data/assets';
import {
  STORIES,
  type Story,
  type StoryCtaAction,
  getSeenStoryIds,
  markStorySeen,
} from '../data/stories';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  ChevronRight,
  ClipboardCheck,
  Clock,
  LayoutGrid,
  Loader2,
  MessageCircle,
  Minus,
  PackagePlus,
  Plus,
  Repeat,
  Truck,
} from 'lucide-react';
import { ProductVisual } from '../components/ProductVisual';
import { SavingsCard } from '../components/SavingsCard';
import { HomeSkeleton } from '../components/Skeletons';
import { ErrorState } from '../components/StateFeedback';
import { StoriesRow } from '../components/stories/StoriesRow';
import { StoryViewer } from '../components/stories/StoryViewer';
import {
  AnorThreeSeeds,
  PillButton,
  RollingNumber,
  TweenSom,
  VelvetNetBasketSvg,
} from '../components/V4Primitives';
import { useStore } from '../context/StoreContext';
import { getProductName, getStatusLabel } from '../i18n';
import type { Product } from '../types';
import {
  HOT_IDS,
  formatNumberThin,
  formatSom,
  getCutoffCountdown,
  getLastDeliveredOrder,
  getPromoBoxPrice,
  shortName,
} from '../utils/catalog';

export const HomeView: React.FC = () => {
  const {
    shelf,
    countStreakDates,
    hasCountedToday,
    setSheet,
    getShelfNeed,
    isShelfLow,
    fillShelfNeedsToCart,
    repeatLastOrder,
    products,
    productsById,
    productsLoading,
    loadError,
    retryLoad,
    refreshOrders,
    refreshingOrders,
    bumpKey,
    cart,
    cartCount,
    cartSubtotal,
    checkoutQuote,
    discountNudge,
    unreadChat,
    orders,
    shop,
    t,
    lang,
    goTab,
    openPage,
    openOrderTrack,
    updateQty,
  } = useStore();

  const [slideIdx, setSlideIdx] = useState(0);
  const [carouselPaused, setCarouselPaused] = useState(false);
  const [countdown, setCountdown] = useState(() => getCutoffCountdown());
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

  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdown(getCutoffCountdown());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const slides = t.heroSlides;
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

  // "Tez buyurtma" row: recently ordered available products, falling back to HOT_IDS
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
      }
    }
    for (const id of HOT_IDS) {
      if (list.length >= 8) break;
      if (seen.has(id)) continue;
      const p = productsById[id];
      if (p && !p.out) {
        seen.add(p.id);
        list.push(p);
      }
    }
    return list.slice(0, 8);
  }, [orders, productsById]);

  const lowShelfItems = shelf.filter((s) => isShelfLow(s[0]) && getShelfNeed(s[0]) > 0);
  const totalNeedAll = shelf.reduce((sum, s) => sum + getShelfNeed(s[0]), 0);

  const activeOrder = orders.find(
    (o) => o.status === "Yo'lda" || o.status === 'Tasdiqlandi' || o.status === 'Yuborildi',
  );
  const lastDeliveredOrder = getLastDeliveredOrder(orders);

  const currentSum = checkoutQuote.subtotal || cartSubtotal;
  const velvetHint = discountNudge.nextTier
    ? t.velvetUnlockHint(formatSom(discountNudge.amountNeeded), discountNudge.nextTier.pct)
    : discountNudge.currentPct >= 10
      ? t.velvetMaxUnlocked
      : t.velvetTierUnlocked(discountNudge.currentPct);

  const streakCount = countStreakDates.length;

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
      {/* Pull-to-refresh subtle spinner indicator */}
      {(pullDist > 12 || isRefreshing) && (
        <div className="flex items-center justify-center gap-2 py-1 text-xs font-medium text-[var(--text-muted)]">
          <Loader2
            className={`w-4 h-4 text-[var(--anor-text)] ${isRefreshing ? 'animate-spin' : ''}`}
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

      {/* 1) STORIES ROW (Instagram / Korzinka style) */}
      <StoriesRow
        stories={STORIES}
        seenIds={seenStoryIds}
        onOpenStory={(story: Story, rect: DOMRect) => {
          setStoryOriginRect(rect);
          setActiveStoryId(story.id);
        }}
      />

      {/* 2) COMPACT "Mening chegirmam" SAVINGS CARD */}
      <SavingsCard variant="compact" />

      {/* 3) PROMO BANNER CAROUSEL (16:7, rounded 16, auto-advance 5s, swipe, dots) */}
      <section aria-label={t.promoTitle} className="space-y-1.5">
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
          className="v4-card relative aspect-[16/7] min-h-[148px] rounded-[16px] overflow-hidden flex items-stretch"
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
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[var(--anor-soft)] text-[var(--anor-text)] text-[11px] font-medium">
                    {currentSlide.eyebrow}
                  </span>
                  <h3 className="mt-1.5 text-[16px] sm:text-[17px] font-semibold leading-snug text-[var(--text-primary)] line-clamp-2 break-words">
                    {currentSlide.title}
                  </h3>
                  <p className="mt-0.5 text-[12px] text-[var(--text-secondary)] line-clamp-1">
                    {currentSlide.subtitle}
                  </p>
                </div>

                <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--anor-text)] pt-1">
                  <span>{currentSlide.cta}</span>
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={2} />
                </span>
              </div>

              {heroProduct && (
                <div
                  onClick={(e) => {
                    e.stopPropagation();
                    setSheet({ type: 'prod', id: heroProduct.id });
                  }}
                  className="flex-none h-full max-h-[124px] aspect-square rounded-[14px] overflow-hidden v4-press"
                >
                  <img
                    src={[ART.heroAnor, ART.heroOlxori, ART.discount][slideIdx % 3]}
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

        <div className="flex items-center justify-between px-1">
          <div className="flex items-center -ml-2">
            {slides.map((s, idx) => {
              const active = idx === slideIdx;
              return (
                <button
                  key={s.title}
                  type="button"
                  aria-label={`${idx + 1} / ${slides.length}`}
                  onClick={() => setSlideIdx(idx)}
                  className="w-11 h-9 flex items-center justify-center"
                >
                  <span
                    className={`h-1.5 rounded-full transition-all duration-200 ${
                      active ? 'w-5 bg-[var(--anor)]' : 'w-1.5 bg-[var(--border-strong)]'
                    }`}
                  />
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => openPage('promo')}
            className="min-h-[44px] -my-2 px-1 inline-flex items-center gap-0.5 text-[13px] font-medium text-[var(--anor-text)] whitespace-nowrap"
          >
            <span>{t.allPromosLink}</span>
            <ChevronRight className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>
      </section>

      {/* 4) "Tez buyurtma" HORIZONTAL QUICK-ORDER ROW */}
      {quickOrderProducts.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[17px] font-semibold text-[var(--text-primary)]">
              {t.qaFastOrder}
            </h2>
            <button
              type="button"
              onClick={() => goTab('cat')}
              className="min-h-[44px] -my-2 px-1 inline-flex items-center gap-0.5 text-[13px] font-medium text-[var(--anor-text)]"
            >
              <span>{t.viewAll}</span>
              <ChevronRight className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>

          <div className="-mx-4 md:mx-0 overflow-x-auto no-scrollbar snap-x snap-mandatory scroll-pl-4">
            <div className="flex gap-3 px-4 md:px-0 py-0.5 w-max">
              {quickOrderProducts.map((p) => {
                const qty = cart[p.id] || 0;
                const effPrice = getPromoBoxPrice(p);
                const name = shortName(getProductName(p, lang));

                return (
                  <article
                    key={p.id}
                    onClick={() => setSheet({ type: 'prod', id: p.id })}
                    className="v4-card v4-press snap-start w-[148px] flex-none rounded-[16px] p-2.5 flex flex-col cursor-pointer hover:border-[var(--border-strong)]"
                  >
                    <div className="relative">
                      <ProductVisual product={p} size="grid" />
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="absolute bottom-1 right-1 z-10"
                      >
                        {qty === 0 ? (
                          <button
                            type="button"
                            aria-label={t.addToCart}
                            onClick={() => updateQty(p.id, 1)}
                            className="w-11 h-11 flex items-center justify-center"
                          >
                            <span className="w-9 h-9 rounded-full buy-green-btn text-white flex items-center justify-center">
                              <Plus className="w-4 h-4" strokeWidth={2.25} />
                            </span>
                          </button>
                        ) : (
                          <div className="h-9 rounded-full buy-green-btn text-white inline-flex items-center px-0.5">
                            <button
                              type="button"
                              aria-label={t.removeFromCart}
                              onClick={() => updateQty(p.id, -1)}
                              className="w-8 h-9 rounded-l-full flex items-center justify-center"
                            >
                              <Minus className="w-3.5 h-3.5" strokeWidth={2.25} />
                            </button>
                            <button
                              type="button"
                              aria-label={`${qty} ${t.boxUnit}`}
                              onClick={() => setSheet({ type: 'quickQty', id: p.id })}
                              className="min-w-[20px] h-9 px-0.5 text-xs font-semibold tabular-nums flex items-center justify-center"
                            >
                              <RollingNumber value={qty} />
                            </button>
                            <button
                              type="button"
                              aria-label={t.addToCart}
                              onClick={() => updateQty(p.id, 1)}
                              className="w-8 h-9 rounded-r-full flex items-center justify-center"
                            >
                              <Plus className="w-3.5 h-3.5" strokeWidth={2.25} />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mt-2 text-[13px] font-medium text-[var(--text-primary)] leading-snug line-clamp-2 min-h-[2.25rem] break-words">
                      {name} {p.vol}
                    </div>
                    <div className="mt-auto pt-1 text-[14px] font-semibold text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                      {formatNumberThin(effPrice)}{' '}
                      <span className="text-[11px] font-normal text-[var(--text-muted)]">so&apos;m</span>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 5) Existing Sections: Velvet Cart Card */}
      <div className="relative pb-4">
        <div
          aria-hidden="true"
          className="absolute inset-x-5 bottom-0 h-10 rounded-[22px] bg-[#9B111E]/20 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-2.5 bottom-2 h-10 rounded-[22px] bg-[#9B111E]/35 pointer-events-none"
        />

        <section className="relative z-10 velvet-moment-card text-white p-5 overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute inset-0 velvet-grain-layer pointer-events-none"
          />

          <div className="relative z-10 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-white/85 tabular-nums">
                {t.velvetCartTitle(cartCount)}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 border border-white/15 text-[11px] font-medium text-white whitespace-nowrap">
                <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>{t.nextDeliveryChip}</span>
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="text-[30px] sm:text-[32px] font-medium leading-none tracking-tight text-white whitespace-nowrap">
                  <TweenSom value={checkoutQuote.total} />
                </div>
                <div className="mt-2.5 flex items-center gap-2.5 flex-wrap">
                  <span className="text-xs font-normal text-white/85 tabular-nums">
                    {velvetHint}
                  </span>
                  <AnorThreeSeeds currentSum={currentSum} variant="velvet" />
                </div>
              </div>

              <VelvetNetBasketSvg boxesCount={cartCount} fxKey={bumpKey} />
            </div>

            <div className="flex items-center gap-2 pt-0.5">
              {totalNeedAll > 0 ? (
                <button
                  type="button"
                  onClick={() => fillShelfNeedsToCart(false)}
                  className="v4-btn flex-1 min-w-0 h-11 px-3 bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <PackagePlus className="w-4 h-4 flex-none" strokeWidth={1.5} />
                  <span className="truncate">{t.velvetFillShelfBtn}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => goTab('cat')}
                  className="v4-btn flex-1 min-w-0 h-11 px-3 bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <LayoutGrid className="w-4 h-4 flex-none" strokeWidth={1.5} />
                  <span className="truncate">{t.velvetCatalogBtn}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => goTab('cart')}
                className="v4-btn flex-1 min-w-0 h-11 px-3 bg-white/95 hover:bg-white text-[#9B111E] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <span className="truncate">{t.velvetGoCart}</span>
                <ArrowRight className="w-4 h-4 flex-none" strokeWidth={1.5} />
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* 6) One Smart Action Card (only when uncounted OR shelf has a need) */}
      {!hasCountedToday ? (
        <section className="v4-card rounded-[16px] p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1 flex items-start gap-2.5">
              <span className="w-9 h-9 rounded-[10px] bg-[var(--anor-soft)] text-[var(--anor-text)] flex items-center justify-center flex-none">
                <ClipboardCheck className="w-[18px] h-[18px]" strokeWidth={1.5} />
              </span>
              <div className="min-w-0 flex-1 pt-0.5">
                <div className="text-[15px] font-medium text-[var(--text-primary)] leading-snug line-clamp-2 break-words">
                  {t.shelfReminderShort}
                </div>
              </div>
            </div>

            <button
              type="button"
              data-coach="home"
              onClick={() => setSheet({ type: 'shelfCheck' })}
              className="v4-btn v4-press min-h-[44px] px-4 bg-[var(--anor)] text-white hover:bg-[var(--anor-pressed)] text-xs font-medium whitespace-nowrap flex-none inline-flex items-center gap-1.5 transition-colors"
            >
              <span>{t.shelfCountBtn}</span>
            </button>
          </div>

          {streakCount > 0 && (
            <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[var(--border-hairline)]">
              <span className="text-[13px] font-medium text-[var(--text-secondary)] tabular-nums">
                {t.shelfStreakLabel(streakCount)}
              </span>
              <div className="flex items-center gap-1.5" aria-hidden="true">
                {[0, 1, 2, 3, 4, 5, 6].map((dayIdx) => {
                  const done = dayIdx < Math.min(7, streakCount);
                  const isTodayDot = dayIdx === Math.min(6, streakCount);
                  return (
                    <span
                      key={dayIdx}
                      className={`w-2.5 h-2.5 rounded-full ${
                        done
                          ? 'bg-[var(--anor)]'
                          : isTodayDot
                            ? 'border-[1.5px] border-[var(--anor)] bg-transparent'
                            : 'bg-[var(--border-strong)]/45'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[var(--border-hairline)] flex-wrap">
            <div className="text-[13px] text-[var(--text-secondary)] leading-snug flex items-center gap-1.5 min-w-0">
              <Clock className="w-3.5 h-3.5 text-[var(--anor-text)] flex-none" strokeWidth={1.5} />
              <span>
                {countdown.isBeforeCutoff ? t.cutoffShortPrefix : t.cutoffTomorrowShortPrefix}
              </span>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[var(--anor-soft)] text-[var(--anor-text)] text-xs font-semibold tabular-nums whitespace-nowrap flex-none">
              {countdown.hh}:{countdown.mm}:{countdown.ss}
            </span>
          </div>
        </section>
      ) : totalNeedAll > 0 ? (
        <section className="v4-card rounded-[16px] p-4 space-y-3" data-coach="home">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1 flex items-start gap-2.5">
              <span className="w-9 h-9 rounded-[10px] bg-[var(--success-soft)] text-[var(--success)] flex items-center justify-center flex-none">
                <PackagePlus className="w-[18px] h-[18px]" strokeWidth={1.75} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[15px] font-medium text-[var(--text-primary)] leading-snug">
                  {t.smartActionFillTitle(totalNeedAll)}
                </div>
                <div className="text-[13px] text-[var(--text-secondary)] mt-0.5 tabular-nums">
                  {t.smartActionFillSub(lowShelfItems.length)}
                </div>
              </div>
            </div>
          </div>

          <PillButton
            level="buy"
            fullWidth
            onClick={() => fillShelfNeedsToCart(false)}
          >
            <PackagePlus className="w-[18px] h-[18px] flex-none" strokeWidth={1.5} />
            <span className="truncate">{t.smartActionFillBtn(totalNeedAll)}</span>
          </PillButton>
        </section>
      ) : null}

      {/* 7) Active Order Strip OR Last Delivered Order Repeat */}
      {activeOrder ? (
        <section className="v4-card rounded-[16px] p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-[10px] bg-[var(--anor-soft)] text-[var(--anor-text)] flex items-center justify-center flex-none">
              <Truck className="w-[18px] h-[18px]" strokeWidth={1.5} />
            </span>
            <div className="min-w-0">
              <div className="text-[15px] font-medium text-[var(--text-primary)] truncate tabular-nums">
                {t.orderNumberPrefix}{activeOrder.id} · {getStatusLabel(activeOrder.status, lang)}
              </div>
              <div className="text-[13px] text-[var(--text-muted)] truncate tabular-nums">
                {activeOrder.boxCount} {t.boxUnit} · {formatSom(activeOrder.totalSum)}
              </div>
            </div>
          </div>
          <PillButton
            level="primary"
            size="sm"
            onClick={() => openOrderTrack(activeOrder.id)}
          >
            <span>{t.trackBtnShort}</span>
          </PillButton>
        </section>
      ) : lastDeliveredOrder ? (
        <section className="v4-card rounded-[16px] p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-[10px] bg-[var(--bg-raised)] border border-[var(--border-hairline)] text-[var(--anor-text)] flex items-center justify-center flex-none">
              <Repeat className="w-[18px] h-[18px]" strokeWidth={1.5} />
            </span>
            <div className="min-w-0">
              <div className="text-[15px] font-medium text-[var(--text-primary)] truncate tabular-nums">
                {t.lastDeliveredRepeatTitle(lastDeliveredOrder.id)}
              </div>
              <div className="text-[13px] text-[var(--text-muted)] truncate tabular-nums">
                {lastDeliveredOrder.boxCount} {t.boxUnit} · {formatSom(lastDeliveredOrder.totalSum)}
              </div>
            </div>
          </div>
          <PillButton level="outline" size="sm" onClick={repeatLastOrder}>
            <span>{t.repeatOrderBtn}</span>
          </PillButton>
        </section>
      ) : null}

      {/* 8) Dedicated OsonChat Entry Row */}
      <button
        type="button"
        onClick={() => openPage('chat')}
        className="v4-card v4-press w-full min-h-[60px] rounded-[16px] p-4 flex items-center gap-3 text-left hover:border-[var(--border-strong)] transition-colors"
      >
        <span className="w-10 h-10 rounded-[10px] bg-[var(--anor-soft)] text-[var(--anor-text)] flex items-center justify-center flex-none">
          <MessageCircle className="w-[18px] h-[18px]" strokeWidth={1.5} />
        </span>
        <div className="flex-1 min-w-0">
          <div className="text-[15px] font-medium text-[var(--text-primary)] truncate">
            {t.osonChat}
          </div>
          <div className="text-[13px] text-[var(--text-muted)] truncate">
            {t.operatorOnline(shop?.operatorName || 'Madina')}
          </div>
        </div>
        {unreadChat > 0 ? (
          <span className="min-w-[22px] h-5 px-2 rounded-full bg-[var(--anor)] text-white text-xs font-semibold flex items-center justify-center tabular-nums flex-none">
            {unreadChat}
          </span>
        ) : (
          <ChevronRight className="w-[18px] h-[18px] text-[var(--text-muted)] flex-none" strokeWidth={1.5} />
        )}
      </button>

      {/* Full-Screen Story Viewer */}
      <StoryViewer
        stories={STORIES}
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
