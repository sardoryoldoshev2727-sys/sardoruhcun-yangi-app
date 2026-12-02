import React from 'react';
import { Calendar, Clock, Pencil, Plus, Tag, Trash2 } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { CartSkeleton } from '../components/Skeletons';
import { EmptyState, ErrorState } from '../components/StateFeedback';
import { PillButton, TweenSom } from '../components/V4Primitives';
import { useStore } from '../context/StoreContext';
import { getDayLabel, getSlotLabel } from '../i18n';
import { DAYS, SLOTS, TIERS, computeCartEstimatedProfit, computeCartPromoBreakdown, formatSom, getLastDeliveredOrder } from '../utils/catalog';
import { isRealMode } from '../api';

export const CartView: React.FC = () => {
  const {
    cart,
    cartSubtotal,
    orders,
    shelf,
    getShelfNeed,
    productsById,
    productsLoading,
    loadError,
    retryLoad,
    checkoutQuote,
    discountNudge,
    markupPct,
    day,
    slot,
    note,
    lang,
    t,
    setDay,
    setSlot,
    setNote,
    setSheet,
    fillShelfNeedsToCart,
    repeatLastOrder,
    goTab,
  } = useStore();

  const ids = Object.keys(cart).map(Number);

  if (loadError) {
    return (
      <ErrorState
        title={t.loadErrorTitle}
        retryLabel={t.retryBtn}
        onRetry={() => void retryLoad()}
      />
    );
  }

  if (productsLoading && ids.length > 0) {
    return <CartSkeleton />;
  }

  if (ids.length === 0) {
    const totalShelfNeed = shelf.reduce((sum, s) => sum + getShelfNeed(s[0]), 0);
    const lastDelivered = getLastDeliveredOrder(orders);
    const secondaryLabel =
      totalShelfNeed > 0
        ? t.shelfNeedAddBtn(totalShelfNeed)
        : lastDelivered
          ? t.repeatLastOrder
          : undefined;
    const handleSecondary =
      totalShelfNeed > 0
        ? () => fillShelfNeedsToCart(false)
        : lastDelivered
          ? () => repeatLastOrder()
          : undefined;

    return (
      <div className="max-w-sm mx-auto pt-2">
        <EmptyState
          variant="cart"
          title={t.emptyCartTitle}
          subtitle={t.emptyCartSub}
          actionLabel={t.goToCatalog}
          onAction={() => goTab('cat')}
          secondaryActionLabel={secondaryLabel}
          onSecondaryAction={handleSecondary}
        />
      </div>
    );
  }

  const { boxCount, discountPct, discountAmount, total } = checkoutQuote;
  const { grossSubtotal, promoSavings } = computeCartPromoBreakdown(cart, productsById);
  const totalSavings = promoSavings + discountAmount;
  const currentSum = checkoutQuote.subtotal || cartSubtotal;
  const estimatedProfit = computeCartEstimatedProfit(cart, productsById, markupPct, discountAmount);

  const nudgeLineText = discountNudge.nextTier
    ? t.discountNudgeLine(
        discountNudge.boxesNeeded,
        discountNudge.nextTier.pct,
        formatSom(discountNudge.estimatedNextSavings),
        formatSom(discountNudge.amountNeeded),
      )
    : t.discountNudgeMax(discountNudge.currentPct);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] gap-6 items-start">
        {/* Left Column: Top bar + Savings + Ladder + Cart items + Add more */}
        <div className="space-y-4">
          {/* Clean top row: count + secondary Clear button */}
          <div className="flex items-center justify-end gap-2 px-0.5">
            <PillButton
              level="outline"
              size="sm"
              onClick={() => setSheet({ type: 'confirmClear' })}
            >
              <Trash2 className="w-4 h-4 text-[var(--text-muted)]" strokeWidth={1.5} />
              <span>{t.clearCartBtn}</span>
            </PillButton>
          </div>

          {/* One discount card: progress to the next tier + what this order saves */}
          <div className="v4-card rounded-[16px] p-4 space-y-3">
            <div className="flex items-start gap-2.5">
              <span className="w-9 h-9 rounded-[10px] bg-[var(--bg-raised)] text-[var(--anor-text)] flex items-center justify-center flex-none">
                <Tag className="w-[18px] h-[18px]" strokeWidth={1.75} />
              </span>
              <div className="min-w-0">
                <div className="text-[14px] font-semibold text-[var(--text-primary)] leading-snug break-words">
                  {nudgeLineText}
                </div>
                {totalSavings > 0 && (
                  <div className="text-[13px] font-semibold text-[var(--success)] tabular-nums mt-0.5">
                    {t.savingsRibbon(formatSom(totalSavings))}
                  </div>
                )}
              </div>
            </div>

            <div className="h-2 w-full rounded-full bg-[var(--bg-raised)] overflow-hidden">
              <div
                className={`h-full rounded-full transition-[width] duration-200 ease-out ${
                  discountNudge.nextTier ? 'bg-[var(--anor)]' : 'bg-[var(--success)]'
                }`}
                style={{ width: `${discountNudge.progressPct}%` }}
              />
            </div>

            <div className="flex justify-between text-[12px] font-medium text-[var(--text-secondary)] tabular-nums">
              {TIERS.map(([minSum, pct]) => (
                <span key={minSum}>
                  {minSum >= 1_000_000
                    ? `${+(minSum / 1_000_000).toFixed(1)} ${lang === 'ru' ? 'млн' : 'mln'}`
                    : `${Math.round(minSum / 1000)} ${lang === 'ru' ? 'тыс.' : 'ming'}`}{' '}
                  · {pct}%
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {ids.map((id) => {
              const p = productsById[id];
              return p ? <ProductCard key={id} product={p} mode="cart" /> : null;
            })}
          </div>

          <div className="pt-1">
            <PillButton level="outline" fullWidth onClick={() => goTab('cat')}>
              <Plus className="w-[18px] h-[18px]" strokeWidth={1.5} />
              <span>{t.moreProductsLink}</span>
            </PillButton>
          </div>
        </div>

        {/* Right Column: Mening chegirmam + Schedule + Bill Breakdown */}
        <div className="space-y-6">


          <section className="v4-card rounded-[16px] p-4 space-y-3">
            <h2 className="text-[17px] font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <Calendar className="w-[18px] h-[18px] text-[var(--anor-text)]" strokeWidth={1.5} />
              <span>{t.whenDeliverTitle}</span>
            </h2>

            {isRealMode() && (
              <p className="text-[14px] text-[var(--text-secondary)] leading-snug">
                {lang === 'ru'
                  ? 'Точное время доставки оператор согласует по телефону. Ниже — ваше пожелание.'
                  : "Aniq yetkazish vaqtini operator qo'ng'iroq qilib kelishadi. Pastda — sizning istagingiz."}
              </p>
            )}
            <div className="grid grid-cols-3 bg-[var(--bg-raised)] rounded-[12px] p-1 gap-1">
              {DAYS.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setDay(i)}
                  className={`min-h-[44px] rounded-[10px] text-sm transition-colors duration-150 ${
                    i === day
                      ? 'bg-[var(--bg-card)] text-[var(--anor-text)] font-semibold border border-[var(--border-hairline)]'
                      : 'text-[var(--text-secondary)] font-medium'
                  }`}
                >
                  {getDayLabel(i, lang)}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              {SLOTS.map((_, i) => {
                const caption = i === 0 ? t.slotCaptionMorning : t.slotCaptionAfternoon;
                const range = i === 0 ? '9–13' : '13–18';
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSlot(i)}
                    className={`v4-press min-h-[56px] px-3 py-2 rounded-[12px] border flex items-center justify-center gap-2 transition-colors duration-150 ${
                      i === slot
                        ? 'bg-[var(--anor-soft)] border-[var(--anor)] text-[var(--anor-text)]'
                        : 'bg-[var(--bg-raised)] border-[var(--border-hairline)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <Clock className="w-[18px] h-[18px] flex-none" strokeWidth={1.5} />
                    <div className="text-left leading-tight">
                      <span className="block text-[11px] font-normal opacity-80 whitespace-nowrap">
                        {caption}
                      </span>
                      <span className="block text-[15px] font-semibold tabular-nums whitespace-nowrap">
                        {range}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 min-h-[44px] bg-[var(--bg-raised)] border border-[var(--border-hairline)] rounded-[12px] px-3 focus-within:border-[var(--anor)]">
              <Pencil className="w-[18px] h-[18px] text-[var(--text-muted)] flex-none" strokeWidth={1.5} />
              <input
                type="text"
                placeholder={t.commentPlaceholder}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="flex-1 min-w-0 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
              />
            </div>
          </section>

          <section className="v4-card rounded-[16px] p-4 space-y-3 text-[13px]">
            <h2 className="text-[17px] font-semibold text-[var(--text-primary)]">
              {t.orderSummaryTitle}
            </h2>

            <div className="flex justify-between items-center text-[var(--text-secondary)]">
              <span>{t.billProductsGross(boxCount)}</span>
              <span className="text-[15px] font-medium tabular-nums whitespace-nowrap text-[var(--text-primary)]">
                {formatSom(grossSubtotal)}
              </span>
            </div>

            {promoSavings > 0 && (
              <div className="flex justify-between items-center text-[var(--text-secondary)]">
                <span>{t.billPromoDiscount}</span>
                <span className="text-[15px] font-semibold text-[var(--success)] tabular-nums whitespace-nowrap">
                  −{formatSom(promoSavings)}
                </span>
              </div>
            )}

            <div className="flex justify-between items-center text-[var(--text-secondary)]">
              <span>{t.billOrderDiscount(discountPct)}</span>
              <span
                className={`text-[15px] font-semibold tabular-nums whitespace-nowrap ${
                  discountAmount > 0 ? 'text-[var(--success)]' : 'text-[var(--text-muted)]'
                }`}
              >
                −{formatSom(discountAmount)}
              </span>
            </div>

            <div className="flex justify-between items-center text-[var(--text-secondary)]">
              <span>{t.deliveryLabel}</span>
              <span className="text-[15px] font-medium text-[var(--success)]">{t.freeLabel}</span>
            </div>

            <div className="flex justify-between items-center text-[var(--text-secondary)]">
              <span>{t.paymentTypeLabel}</span>
              <span className="text-[15px] text-[var(--text-primary)]">{t.paymentMethodsValue}</span>
            </div>

            <div className="pt-3 border-t border-dashed border-[var(--border-hairline)] flex items-baseline justify-between gap-2">
              <span className="text-[13px] font-medium text-[var(--text-muted)]">
                {t.totalDueLabel}
              </span>
              <span className="num-tall text-[34px] leading-none text-[var(--text-primary)] whitespace-nowrap">
                <TweenSom value={total} />
              </span>
            </div>

            {estimatedProfit > 0 && (
              <div className="pt-2 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2">
                <span className="text-[13px] font-medium text-[var(--success)]">
                  {t.estimatedCartProfit(formatSom(estimatedProfit))}
                </span>
                <span className="text-xs text-[var(--text-muted)]">
                  +{markupPct}%
                </span>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Always-visible Sticky Bottom Checkout Bar (never blocks checkout, Green purchase CTA) */}
      <div className="sticky bottom-0 -mx-4 md:-mx-6 px-4 md:px-6 py-3 bg-[var(--bg-card)] border-t border-[var(--border-hairline)] shadow-[0_-4px_16px_rgba(0,0,0,0.06)] z-20">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="block text-[12px] font-medium text-[var(--text-secondary)] leading-tight">
              {t.cartStickyTotalLabel(null)}
            </span>
            <div className="num-tall text-[32px] text-[var(--text-primary)] whitespace-nowrap">
              <TweenSom value={total} />
            </div>
          </div>

          <div data-coach="cart" className="flex-none">
            <PillButton
              level="buy"
              size="lg"
              onClick={() => setSheet({ type: 'confirmOrder' })}
            >
              <span>{t.placeOrderBtn}</span>
            </PillButton>
          </div>
        </div>
      </div>
    </div>
  );
};
