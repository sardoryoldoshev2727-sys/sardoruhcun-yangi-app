import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookmarkCheck,
  ChevronRight,
  Heart,
  LayoutGrid,
  List,
  Mic,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { ProductVisual } from '../components/ProductVisual';
import { CatalogSkeleton } from '../components/Skeletons';
import { EmptyState, ErrorState } from '../components/StateFeedback';
import { CatalogProductCard } from '../components/catalog/CatalogProductCard';
import { useStore } from '../context/StoreContext';
import { getCategoryLabel, getProductName } from '../i18n';
import type { Product } from '../types';
import {
  formatSom,
  getBrandName,
  getPackType,
  getPromoBoxPrice,
  matchesCatalogChip,
  shortName,
} from '../utils/catalog';

const QUICK_FILTER_CHIPS = new Set(['Javonim', 'Aksiya', 'Yoqqanlar', 'Faqat bor', '0.33 L']);

export const CatalogView: React.FC = () => {
  const {
    cat,
    setCat,
    resetCatalogFilters,
    searchQuery,
    setSearchQuery,
    viewMode,
    setViewMode,
    products,
    productsLoading,
    loadError,
    retryLoad,
    lang,
    t,
    inShelf,
    isFavorite,
    openPage,
    setSheet,
    showToast,
  } = useStore();

  const [activeSpyCat, setActiveSpyCat] = useState<string>('Hammasi');
  const [listeningVoice, setListeningVoice] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const chipsRowRef = useRef<HTMLDivElement>(null);
  const chipBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const programmaticScrollUntilRef = useRef<number>(0);

  const q = searchQuery.trim().toLowerCase();
  const isQuickFilter = QUICK_FILTER_CHIPS.has(cat);
  const isFilteredView = isQuickFilter || q !== '';

  // Category sections derived from live products list in catalog order
  const categorySections = useMemo(() => {
    const order: string[] = [];
    const grouped = new Map<string, Product[]>();
    for (const p of products) {
      const key = p.cat || 'Boshqa';
      if (!grouped.has(key)) {
        grouped.set(key, []);
        order.push(key);
      }
      grouped.get(key)!.push(p);
    }
    return order.map((key) => ({
      key,
      label: getCategoryLabel(key, lang),
      items: [...grouped.get(key)!].sort((a, b) => Number(a.out) - Number(b.out)),
    }));
  }, [products, lang]);

  // Chips displayed in the sticky header: Hammasi + category sections + quick filters
  const stickyChips = useMemo(() => {
    const sectionKeys = categorySections.map((s) => s.key);
    return ['Hammasi', ...sectionKeys, 'Javonim', 'Aksiya', 'Yoqqanlar'];
  }, [categorySections]);

  const promoStripItems = useMemo(
    () =>
      products
        .filter((p) => !p.out && ((p.promoPct && p.promoPct > 0) || (p.giftBuyBoxes && p.giftFreeBoxes)))
        .slice(0, 3),
    [products],
  );

  const filteredList = useMemo(() => {
    const list = products.filter((p) => {
      const matchChip = matchesCatalogChip(p, cat, inShelf, isFavorite);
      if (!matchChip) return false;
      if (!q) return true;
      const brand = getBrandName(p);
      const pack = getPackType(p);
      return `${p.name} ${p.nameRu || ''} ${p.vol} ${brand} ${pack}`.toLowerCase().includes(q);
    });
    return [...list].sort((a, b) => Number(a.out) - Number(b.out));
  }, [products, cat, inShelf, isFavorite, q]);

  // If external state sets `cat` to one of the section keys (e.g. '1 L'), scroll to it cleanly
  useEffect(() => {
    if (isFilteredView || productsLoading) return;
    if (cat === 'Hammasi') {
      setActiveSpyCat(categorySections[0]?.key || 'Hammasi');
      return;
    }
    const targetSection = sectionRefs.current[cat];
    if (targetSection) {
      programmaticScrollUntilRef.current = performance.now() + 650;
      setActiveSpyCat(cat);
      targetSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [cat, isFilteredView, productsLoading, categorySections]);

  // Oqtepa-style IntersectionObserver scroll-spy (zero per-frame scroll handlers)
  useEffect(() => {
    if (isFilteredView || productsLoading || categorySections.length === 0) return;

    const mainEl = rootRef.current?.closest('main') ?? null;
    const observer = new IntersectionObserver(
      (entries) => {
        if (performance.now() < programmaticScrollUntilRef.current) return;
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          const sectionKey = (visible[0].target as HTMLElement).dataset.catSection;
          if (sectionKey) {
            setActiveSpyCat(sectionKey);
          }
        }
      },
      {
        root: mainEl,
        rootMargin: '-128px 0px -58% 0px',
        threshold: 0,
      },
    );

    for (const sec of categorySections) {
      const el = sectionRefs.current[sec.key];
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [isFilteredView, productsLoading, categorySections]);

  // Keep active chip centered horizontally in the sticky chip bar
  const currentActiveChip = isQuickFilter ? cat : q ? '' : activeSpyCat;

  useEffect(() => {
    if (!currentActiveChip) return;
    const chipEl = chipBtnRefs.current[currentActiveChip];
    if (chipEl) {
      chipEl.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [currentActiveChip]);

  const handleChipTap = (chipKey: string) => {
    if (QUICK_FILTER_CHIPS.has(chipKey)) {
      setCat(chipKey);
      rootRef.current?.closest('main')?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (chipKey === 'Hammasi') {
      if (cat !== 'Hammasi' || q !== '') {
        resetCatalogFilters();
      }
      setActiveSpyCat('Hammasi');
      programmaticScrollUntilRef.current = performance.now() + 500;
      rootRef.current?.closest('main')?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    // Section category chip: reset quick filter/search if needed, then smooth-scroll to section
    if (isQuickFilter) {
      setCat(chipKey);
    }
    setActiveSpyCat(chipKey);
    programmaticScrollUntilRef.current = performance.now() + 700;
    window.requestAnimationFrame(() => {
      const secEl = sectionRefs.current[chipKey];
      if (secEl) {
        secEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  };

  const handleVoiceSearch = () => {
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
    };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      searchInputRef.current?.focus();
      showToast({
        icon: 'info',
        title: t.voiceSearchLabel,
        text: t.voiceUnsupportedSnack,
        tone: 'warn',
      });
      return;
    }
    try {
      const rec = new SR();
      rec.lang = lang === 'ru' ? 'ru-RU' : 'uz-UZ';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      setListeningVoice(true);
      rec.onresult = (ev) => {
        const text = ev.results?.[0]?.[0]?.transcript?.trim();
        if (text) setSearchQuery(text);
      };
      rec.onerror = () => setListeningVoice(false);
      rec.onend = () => setListeningVoice(false);
      rec.start();
    } catch {
      setListeningVoice(false);
      searchInputRef.current?.focus();
    }
  };

  if (loadError) {
    return (
      <div className="pt-4">
        <ErrorState
          title={t.loadErrorTitle}
          retryLabel={t.retryBtn}
          onRetry={() => void retryLoad()}
        />
      </div>
    );
  }

  return (
    <div ref={rootRef} className="space-y-6 pb-2">
      {/* Oqtepa-style Sticky Header: Search field + category chips row */}
      <div className="sticky top-0 z-20 -mx-4 md:-mx-6 px-4 md:px-6 pt-3 pb-2.5 bg-[var(--bg-app)] border-b border-[var(--border-hairline)] space-y-2.5">
        <div className="flex items-center gap-2">
          <div className="flex-1 flex items-center gap-2 min-h-[44px] px-3.5 rounded-[12px] bg-[var(--bg-card)] border border-[var(--border-hairline)] focus-within:border-[var(--anor)]">
            <Search className="w-[18px] h-[18px] text-[var(--text-muted)] flex-none" strokeWidth={1.75} />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="flex-1 min-w-0 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label={t.clearLabel}
                onClick={() => setSearchQuery('')}
                className="w-11 h-11 flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="w-[18px] h-[18px]" strokeWidth={1.75} />
              </button>
            )}
            <button
              type="button"
              aria-label={listeningVoice ? t.voiceListeningLabel : t.voiceSearchLabel}
              onClick={handleVoiceSearch}
              className={`w-11 h-11 -mr-2.5 rounded-[12px] flex items-center justify-center transition-colors ${
                listeningVoice
                  ? 'bg-[var(--anor-soft)] text-[var(--anor-text)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Mic className="w-[18px] h-[18px]" strokeWidth={1.75} />
            </button>
          </div>

          <button
            type="button"
            aria-label={viewMode === 'grid' ? t.listMode : t.gridMode}
            onClick={() => setViewMode(viewMode === 'grid' ? 'row' : 'grid')}
            className="w-11 h-11 rounded-[12px] bg-[var(--bg-card)] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center flex-none"
          >
            {viewMode === 'grid' ? (
              <List className="w-[18px] h-[18px]" strokeWidth={1.75} />
            ) : (
              <LayoutGrid className="w-[18px] h-[18px]" strokeWidth={1.75} />
            )}
          </button>
        </div>

        {/* Category chips row (active = filled anor, white text; auto-centers via scrollIntoView) */}
        <div
          ref={chipsRowRef}
          className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 md:mx-0 md:px-0"
        >
          {stickyChips.map((chipKey) => {
            const active = currentActiveChip === chipKey;
            return (
              <button
                key={chipKey}
                ref={(el) => {
                  chipBtnRefs.current[chipKey] = el;
                }}
                type="button"
                onClick={() => handleChipTap(chipKey)}
                className={`flex-none min-h-[44px] min-w-[60px] px-4 rounded-full text-[14px] font-semibold whitespace-nowrap border inline-flex items-center justify-center gap-1.5 transition-colors duration-150 ${
                  active
                    ? 'bg-[var(--anor)] text-white border-[var(--anor)]'
                    : 'bg-[var(--bg-card)] text-[var(--text-primary)] border-[var(--border-hairline)]'
                }`}
              >
                {chipKey === 'Javonim' && (
                  <BookmarkCheck className="w-3.5 h-3.5 flex-none" strokeWidth={1.75} />
                )}
                {chipKey === 'Yoqqanlar' && (
                  <Heart className="w-3.5 h-3.5 flex-none" strokeWidth={1.75} />
                )}
                <span>{getCategoryLabel(chipKey, lang)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Promo Strip above sections when browsing full catalog */}
      {!productsLoading && !isFilteredView && promoStripItems.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[17px] font-semibold text-[var(--text-primary)]">
              {t.catalogPromoStripTitle}
            </h2>
            <button
              type="button"
              onClick={() => openPage('promo')}
              className="min-h-[44px] -my-2 px-1 inline-flex items-center gap-0.5 text-[13px] font-medium text-[var(--text-secondary)]"
            >
              <span>{t.allPromosLink}</span>
              <ChevronRight className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>

          <div className="-mx-4 px-4 md:mx-0 md:px-0 overflow-x-auto no-scrollbar">
            <div className="flex gap-3 w-max pb-0.5">
              {promoStripItems.map((p) => {
                const eff = getPromoBoxPrice(p);
                const badgeText =
                  p.promoPct && p.promoPct > 0
                    ? `−${p.promoPct}%`
                    : p.giftBuyBoxes && p.giftFreeBoxes
                      ? `${p.giftBuyBoxes}+${p.giftFreeBoxes}`
                      : '';
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSheet({ type: 'prod', id: p.id })}
                    className="v4-card v4-press w-[216px] rounded-[16px] p-3 flex items-center gap-3 text-left"
                  >
                    <ProductVisual product={p} size="mini" />
                    <div className="min-w-0 flex-1">
                      {badgeText && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#FACC15] text-[#171717] text-[11px] font-semibold tabular-nums">
                          {badgeText}
                        </span>
                      )}
                      <div className="mt-1 text-[13px] font-medium text-[var(--text-primary)] truncate">
                        {shortName(getProductName(p, lang))} {p.vol}
                      </div>
                      <div className="mt-1 num-tall text-[21px] text-[var(--text-primary)] whitespace-nowrap">
                        {formatSom(eff)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Content */}
      {productsLoading ? (
        <CatalogSkeleton viewMode={viewMode} />
      ) : isFilteredView ? (
        <section className="space-y-3">
          <div className="flex items-center justify-between text-[13px] font-medium text-[var(--text-muted)] tabular-nums">
            <span>{t.shownCount(filteredList.length)}</span>
            <button
              type="button"
              onClick={resetCatalogFilters}
              className="min-h-[44px] -my-2 px-2 inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--text-secondary)]"
            >
              <RotateCcw className="w-4 h-4" strokeWidth={1.75} />
              <span>{t.clearFilters}</span>
            </button>
          </div>

          {filteredList.length === 0 ? (
            <EmptyState
              variant="search"
              title={t.emptySearchTitle}
              subtitle={t.emptySearchHint}
              actionLabel={t.clearFilters}
              onAction={resetCatalogFilters}
            />
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 items-stretch">
              {filteredList.map((p, idx) => (
                <CatalogProductCard key={p.id} product={p} coachAdd={idx === 0} />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-stretch">
              {filteredList.map((p, idx) => (
                <ProductCard key={p.id} product={p} mode="row" coachAdd={idx === 0} />
              ))}
            </div>
          )}
        </section>
      ) : (
        <div className="space-y-6">
          {categorySections.map((section, secIdx) => (
            <section
              key={section.key}
              data-cat-section={section.key}
              ref={(el) => {
                sectionRefs.current[section.key] = el;
              }}
              className="scroll-mt-[126px] space-y-3"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-[17px] font-semibold text-[var(--text-primary)]">
                  {section.label}
                </h2>
                <span className="text-[12px] font-normal text-[var(--text-muted)] tabular-nums">
                  {section.items.length}
                </span>
              </div>

              {viewMode === 'grid' ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 items-stretch">
                  {section.items.map((p, idx) => (
                    <CatalogProductCard
                      key={p.id}
                      product={p}
                      coachAdd={secIdx === 0 && idx === 0}
                    />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-stretch">
                  {section.items.map((p, idx) => (
                    <ProductCard
                      key={p.id}
                      product={p}
                      mode="row"
                      coachAdd={secIdx === 0 && idx === 0}
                    />
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
