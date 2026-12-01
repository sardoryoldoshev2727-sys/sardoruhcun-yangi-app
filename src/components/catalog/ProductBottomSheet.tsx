import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Check, ChevronDown, Heart, Minus, Plus, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { getProductName } from '../../i18n';
import { triggerHaptic } from '../../telegram';
import type { Product } from '../../types';
import {
  computeBoxProfit,
  formatSom,
  getFlavorColor,
  getPromoBoxPrice,
} from '../../utils/catalog';
import { BottleSvg } from '../ProductVisual';
import { ProfitCalculatorCard } from '../ProfitCalculatorCard';
import { RollingNumber } from '../V4Primitives';

interface ProductBottomSheetProps {
  product: Product;
  onDismiss: () => void;
}

const QUICK_QTY_CHIPS = [1, 3, 5, 10];

export const ProductBottomSheet: React.FC<ProductBottomSheetProps> = ({
  product,
  onDismiss,
}) => {
  const {
    cart,
    markupPct,
    lang,
    t,
    inShelf,
    isFavorite,
    addShelfItem,
    toggleFavorite,
    setExactQty,
    setSheet,
    goTab,
  } = useStore();

  const cartQty = cart[product.id] || 0;
  const [selectedQty, setSelectedQty] = useState<number>(() => Math.max(1, cartQty || 1));
  const [justAdded, setJustAdded] = useState<boolean>(false);
  const [showProfitCalc, setShowProfitCalc] = useState<boolean>(false);
  const [imgLoaded, setImgLoaded] = useState<boolean>(false);
  const [imgFailed, setImgFailed] = useState<boolean>(false);

  useEffect(() => {
    setSelectedQty(Math.max(1, cart[product.id] || 1));
    setJustAdded(false);
    setShowProfitCalc(false);
    setImgLoaded(false);
    setImgFailed(false);
    // Reset only when product.id changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);

  const fav = isFavorite(product.id);
  const onShelf = inShelf(product.id);
  const displayName = getProductName(product, lang);
  const effBoxPrice = getPromoBoxPrice(product);
  const hasPromo = Boolean(product.promoPct && product.promoPct > 0);
  const boxProfit = computeBoxProfit(product, markupPct);
  const color = getFlavorColor(product);
  const showPhoto = Boolean(product.photo) && !imgFailed;

  const profitHintText =
    lang === 'ru'
      ? `Прибыль при продаже: ~${formatSom(boxProfit)}`
      : `Sotsangiz foyda: ~${formatSom(boxProfit)}`;

  const handleAddToCart = () => {
    if (product.out) return;
    setExactQty(product.id, selectedQty);
    triggerHaptic('success');
    setJustAdded(true);
  };

  return (
    <motion.div
      key="prodSheet"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      onClick={onDismiss}
      className="fixed inset-0 z-50 bg-black/45 flex items-end md:items-center justify-center"
    >
      <motion.div
        initial={{ y: '100%', opacity: 0.94 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: '100%', opacity: 0.85 }}
        transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
        drag="y"
        dragConstraints={{ top: 0, bottom: 260 }}
        dragElastic={{ top: 0, bottom: 0.35 }}
        onDragEnd={(_, info) => {
          if (info.offset.y > 90 || info.velocity.y > 420) {
            onDismiss();
          }
        }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[var(--bg-card)] rounded-t-[24px] md:rounded-[24px] max-h-[90dvh] flex flex-col overflow-hidden border-t md:border border-[var(--border-hairline)] shadow-2xl"
      >
        {/* Drag handle */}
        <div className="pt-2.5 pb-1 flex-none">
          <div className="w-10 h-1 rounded-full bg-[var(--border-strong)] mx-auto md:hidden" />
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto no-scrollbar px-4 pb-4 space-y-4">
          {/* Big photo with soft bg */}
          <div className="relative h-56 rounded-[16px] bg-white border border-[var(--border-hairline)] flex items-center justify-center p-4 overflow-hidden">
            {showPhoto ? (
              <img
                src={product.photo}
                alt={displayName}
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                onLoad={(e) => {
                  if (e.currentTarget.naturalWidth === 0) setImgFailed(true);
                  else setImgLoaded(true);
                }}
                className={`max-h-[88%] max-w-[78%] object-contain mix-blend-multiply transition-opacity duration-200 ${
                  imgLoaded ? 'opacity-100' : 'opacity-0'
                } ${product.out ? 'grayscale opacity-50' : ''}`}
              />
            ) : (
              <div className={product.out ? 'grayscale opacity-50' : ''}>
                <BottleSvg product={product} color={color} className="h-44 w-auto" />
              </div>
            )}

            {hasPromo && !product.out && (
              <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#FACC15] text-[#171717] text-xs font-semibold tabular-nums">
                −{product.promoPct}%
              </span>
            )}

            <button
              type="button"
              aria-label={t.closeLabel}
              onClick={onDismiss}
              className="absolute top-2.5 right-2.5 w-11 h-11 rounded-full bg-[#FAF6F3] border border-[var(--border-hairline)] text-[#525252] flex items-center justify-center"
            >
              <X className="w-[18px] h-[18px]" strokeWidth={1.75} />
            </button>
          </div>

          {/* Title + volume + box count + favorite & shelf toggles */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h2 className="text-[20px] font-semibold text-[var(--text-primary)] leading-snug break-words">
                {displayName}
              </h2>
              <p className="text-[13px] font-normal text-[var(--text-muted)] mt-1 tabular-nums">
                {product.vol} · 1 qutida {product.blk} dona
                {product.out ? ` · ${t.outOfStock}` : ''}
              </p>
            </div>

            <button
              type="button"
              aria-label={fav ? t.favoriteRemoveLabel : t.favoriteAddLabel}
              onClick={() => toggleFavorite(product.id)}
              className="w-11 h-11 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-raised)] flex items-center justify-center flex-none"
            >
              <Heart
                className={`w-[18px] h-[18px] ${
                  fav ? 'fill-[var(--anor-text)] text-[var(--anor-text)]' : 'text-[var(--text-muted)]'
                }`}
                strokeWidth={1.75}
              />
            </button>
          </div>

          {/* Price per box, per unit & muted profit hint */}
          <div className="v4-card rounded-[16px] p-3.5 space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[13px] text-[var(--text-secondary)]">
                {lang === 'ru' ? 'Цена за коробку' : 'Quti narxi'}
              </span>
              <div className="text-right">
                {hasPromo && (
                  <span className="text-xs text-[var(--text-muted)] line-through mr-2 tabular-nums">
                    {formatSom(product.box)}
                  </span>
                )}
                <strong className="text-[18px] font-semibold text-[var(--text-primary)] tabular-nums">
                  {formatSom(effBoxPrice)}
                </strong>
              </div>
            </div>
            <div className="flex items-baseline justify-between gap-2 text-[13px]">
              <span className="text-[var(--text-secondary)]">
                {lang === 'ru' ? 'За штуку' : 'Donasi'}
              </span>
              <span className="font-medium text-[var(--text-primary)] tabular-nums">
                {formatSom(product.one)}
              </span>
            </div>
            {!product.out && (
              <div className="pt-2 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[12px] font-medium text-[var(--success)] tabular-nums">
                  {profitHintText}
                </span>
                <button
                  type="button"
                  onClick={() => setShowProfitCalc((v) => !v)}
                  className="min-h-[44px] -my-2 px-1 inline-flex items-center gap-1 text-[12px] font-medium text-[var(--anor-text)]"
                >
                  <span>{t.profitCalcTitle}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-150 ${
                      showProfitCalc ? 'rotate-180' : ''
                    }`}
                    strokeWidth={1.75}
                  />
                </button>
              </div>
            )}
          </div>

          {showProfitCalc && !product.out && (
            <ProfitCalculatorCard product={product} compact />
          )}

          {/* Shelf toggle */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                if (onShelf) {
                  setSheet({ type: 'confirmRemoveShelf', id: product.id, returnToProd: true });
                } else {
                  addShelfItem(product.id);
                }
              }}
              className={`min-h-[44px] px-3.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 border transition-colors ${
                onShelf
                  ? 'bg-[var(--anor-soft)] border-[var(--anor)]/30 text-[var(--anor-text)]'
                  : 'bg-[var(--bg-raised)] border-[var(--border-hairline)] text-[var(--text-secondary)]'
              }`}
            >
              {onShelf ? (
                <Check className="w-3.5 h-3.5" strokeWidth={2} />
              ) : (
                <Plus className="w-3.5 h-3.5" strokeWidth={2} />
              )}
              <span>{onShelf ? t.shelfRemoveAction : t.shelfAddAction}</span>
            </button>

            {cartQty > 0 && (
              <span className="text-xs font-semibold text-[var(--success)] tabular-nums">
                {t.inCartQty(cartQty)}
              </span>
            )}
          </div>

          {/* Large 48px stepper + quick chips "1 / 3 / 5 / 10 quti" */}
          {!product.out && (
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between gap-3">
                <div className="inline-flex items-center h-12 rounded-[12px] bg-[var(--bg-raised)] border border-[var(--border-strong)] px-1">
                  <button
                    type="button"
                    aria-label={t.removeFromCart}
                    disabled={selectedQty <= 1}
                    onClick={() => {
                      setSelectedQty((q) => Math.max(1, q - 1));
                      setJustAdded(false);
                      triggerHaptic('remove');
                    }}
                    className="w-12 h-12 flex items-center justify-center text-[var(--text-primary)] disabled:opacity-35"
                  >
                    <Minus className="w-[18px] h-[18px]" strokeWidth={2} />
                  </button>
                  <span className="min-w-[56px] px-2 text-center text-[16px] font-semibold text-[var(--text-primary)] tabular-nums">
                    <RollingNumber value={selectedQty} suffix={t.boxUnit} />
                  </span>
                  <button
                    type="button"
                    aria-label={t.addToCart}
                    onClick={() => {
                      setSelectedQty((q) => Math.min(999, q + 1));
                      setJustAdded(false);
                      triggerHaptic('add');
                    }}
                    className="w-12 h-12 flex items-center justify-center text-[var(--anor-text)]"
                  >
                    <Plus className="w-[18px] h-[18px]" strokeWidth={2} />
                  </button>
                </div>

                <div className="text-right tabular-nums">
                  <div className="text-[11px] text-[var(--text-muted)]">
                    {selectedQty * product.blk} {t.pieceUnit}
                  </div>
                  <div className="text-[16px] font-semibold text-[var(--text-primary)] whitespace-nowrap">
                    {formatSom(effBoxPrice * selectedQty)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {QUICK_QTY_CHIPS.map((n) => {
                  const active = selectedQty === n;
                  return (
                    <button
                      key={n}
                      type="button"
                      onClick={() => {
                        setSelectedQty(n);
                        setJustAdded(false);
                        triggerHaptic('step');
                      }}
                      className={`min-h-[44px] rounded-full text-xs font-semibold tabular-nums border transition-colors ${
                        active
                          ? 'bg-[var(--anor)] text-white border-[var(--anor)]'
                          : 'bg-[var(--bg-raised)] text-[var(--text-primary)] border-[var(--border-hairline)]'
                      }`}
                    >
                      {n} {t.boxUnit}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Bottom Bar */}
        <div className="flex-none px-4 py-3 pb-[max(14px,env(safe-area-inset-bottom))] bg-[var(--bg-card)] border-t border-[var(--border-hairline)] space-y-2">
          {product.out ? (
            <button
              type="button"
              onClick={onDismiss}
              className="v4-btn w-full min-h-[48px] bg-[var(--bg-raised)] text-[var(--text-secondary)] border border-[var(--border-hairline)] font-medium text-[15px]"
            >
              {t.closeLabel}
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleAddToCart}
                className="v4-btn buy-green-btn flex-1 min-h-[48px] px-4 text-white font-semibold text-[15px] inline-flex items-center justify-center gap-2 whitespace-nowrap tabular-nums"
              >
                {justAdded ? (
                  <>
                    <Check className="w-[18px] h-[18px] flex-none" strokeWidth={2.25} />
                    <span>{t.inCartQty(cartQty || selectedQty)}</span>
                  </>
                ) : (
                  <span>
                    {t.addToCart} · {formatSom(effBoxPrice * selectedQty)}
                  </span>
                )}
              </button>

              {cartQty > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onDismiss();
                    goTab('cart');
                  }}
                  className="v4-btn min-h-[48px] px-4 bg-[var(--bg-raised)] border border-[var(--border-strong)] text-[var(--text-primary)] text-[13px] font-semibold whitespace-nowrap flex-none"
                >
                  {t.cartLabel}
                </button>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};
