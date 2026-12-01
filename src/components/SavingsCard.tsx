import React from 'react';
import { Award, Check, ChevronRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { TIERS, formatNumberThin, formatSom, getTier } from '../utils/catalog';

interface SavingsCardProps {
  variant?: 'compact' | 'full';
  onPress?: () => void;
}

export const SavingsCard: React.FC<SavingsCardProps> = ({
  variant = 'compact',
  onPress,
}) => {
  const { monthTotal, orders, lang, openPage } = useStore();

  const tier = getTier(monthTotal);
  const currentPct = tier.cur;
  const nextMin = tier.next ? tier.next[0] : TIERS[TIERS.length - 1][0];
  const nextPct = tier.next ? tier.next[1] : null;
  const amountNeeded = tier.next ? Math.max(0, tier.next[0] - monthTotal) : 0;

  const prevMin = (() => {
    let min = 0;
    for (const [tMin] of TIERS) {
      if (monthTotal >= tMin) min = tMin;
    }
    return min;
  })();

  const progressPct = tier.next
    ? Math.max(6, Math.min(100, Math.round(((monthTotal - prevMin) / Math.max(1, nextMin - prevMin)) * 100)))
    : 100;

  const monthSaved = orders
    .filter((o) => o.status !== 'Bekor qilindi')
    .reduce((sum, o) => sum + Math.max(0, o.discountAmount || 0), 0);

  const titleLabel = lang === 'ru' ? 'Моя скидка' : 'Mening chegirmam';
  const monthTotalLabel = lang === 'ru' ? 'За этот месяц' : 'Bu oylik xarid';
  const savedLabel = lang === 'ru' ? 'Сэкономлено за месяц' : 'Shu oy tejadingiz';
  const maxActiveLabel = lang === 'ru' ? 'Максимальный уровень 10% активен' : 'Eng yuqori 10% daraja faol';
  const nextHintLabel =
    nextPct !== null
      ? lang === 'ru'
        ? `Ещё ${formatSom(amountNeeded)} — скидка ${nextPct}%`
        : `Yana ${formatSom(amountNeeded)} — ${nextPct}% chegirma`
      : maxActiveLabel;

  const handleTap = onPress || (variant === 'compact' ? () => openPage('promo') : undefined);

  return (
    <section
      onClick={handleTap}
      role={handleTap ? 'button' : undefined}
      tabIndex={handleTap ? 0 : undefined}
      onKeyDown={
        handleTap
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleTap();
              }
            }
          : undefined
      }
      className={`v4-card rounded-[16px] p-4 space-y-3 ${
        handleTap ? 'v4-press cursor-pointer hover:border-[var(--border-strong)]' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-[10px] bg-[var(--anor-soft)] text-[var(--anor-text)] flex items-center justify-center flex-none">
            <Award className="w-[18px] h-[18px]" strokeWidth={1.75} />
          </span>
          <div className="min-w-0">
            <div className="text-[13px] font-medium text-[var(--text-muted)] truncate">
              {titleLabel}
            </div>
            <div className="text-[15px] font-semibold text-[var(--text-primary)] tabular-nums whitespace-nowrap">
              {monthTotalLabel}: {formatSom(monthTotal)}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 flex-none">
          <span className="text-[24px] font-semibold leading-none tracking-tight text-[var(--anor-text)] tabular-nums">
            {currentPct}%
          </span>
          {handleTap && variant === 'compact' && (
            <ChevronRight className="w-4 h-4 text-[var(--text-muted)]" strokeWidth={1.75} />
          )}
        </div>
      </div>

      {/* Progress to next tier */}
      <div className="space-y-1.5">
        <div className="h-2 w-full rounded-full bg-[var(--bg-raised)] overflow-hidden">
          <div
            className="h-full rounded-full bg-[var(--anor)] transition-[width] duration-200 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <div className="flex items-center justify-between gap-2 text-[12px] tabular-nums flex-wrap">
          <span className="font-medium text-[var(--text-secondary)]">
            {nextHintLabel}
          </span>
          <span className="font-semibold text-[var(--success)] whitespace-nowrap">
            {savedLabel}: {formatSom(monthSaved)}
          </span>
        </div>
      </div>

      {/* Full tier ladder on Profile */}
      {variant === 'full' && (
        <div className="pt-2.5 border-t border-[var(--border-hairline)] grid grid-cols-3 gap-2">
          {TIERS.map(([minSum, pct]) => {
            const reached = monthTotal >= minSum;
            const isCurrent = currentPct === pct;
            const labelAmt =
              minSum >= 1000000
                ? `${formatNumberThin(minSum / 1000000)} mln`
                : `${formatNumberThin(minSum / 1000)} ming`;
            return (
              <div
                key={minSum}
                className={`rounded-[12px] p-2.5 border text-center transition-colors ${
                  isCurrent
                    ? 'bg-[var(--anor-soft)] border-[var(--anor)] text-[var(--anor-text)]'
                    : reached
                      ? 'bg-[var(--bg-raised)] border-[var(--border-strong)] text-[var(--text-primary)]'
                      : 'bg-[var(--bg-raised)] border-[var(--border-hairline)] text-[var(--text-muted)]'
                }`}
              >
                <div className="inline-flex items-center justify-center gap-1 text-[16px] font-semibold tabular-nums">
                  {reached && <Check className="w-3.5 h-3.5 flex-none" strokeWidth={2.25} />}
                  <span>{pct}%</span>
                </div>
                <div className="text-[11px] font-normal mt-0.5 tabular-nums truncate">
                  {labelAmt}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
