import React, { useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { getProductName } from '../../i18n';
import type { Product } from '../../types';
import {
  HOT_IDS,
  formatNumberThin,
  getFlavorColor,
  getPromoBoxPrice,
} from '../../utils/catalog';
import { BottleSvg } from '../ProductVisual';
import { RollingNumber } from '../V4Primitives';

interface CatalogProductCardProps {
  product: Product;
  coachAdd?: boolean;
}

export const CatalogProductCard: React.FC<CatalogProductCardProps> = ({
  product,
  coachAdd = false,
}) => {
  const { cart, lang, t, updateQty, setSheet } = useStore();
  const qty = cart[product.id] || 0;
  const displayName = getProductName(product, lang);
  const hasPromoPct = Boolean(product.promoPct && product.promoPct > 0);
  const hasGift = Boolean(product.giftBuyBoxes && product.giftFreeBoxes);
  const effPrice = getPromoBoxPrice(product);
  const isTop = HOT_IDS.includes(product.id);
  const isNew = Boolean(product.isNew);
  const color = getFlavorColor(product);

  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgLoaded(false);
    setImgFailed(false);
  }, [product.id, product.photo]);

  const showPhoto = Boolean(product.photo) && !imgFailed;

  const discountBadge = hasPromoPct
    ? `−${product.promoPct}%`
    : hasGift
      ? `${product.giftBuyBoxes}+${product.giftFreeBoxes}`
      : null;

  const topLeftTag = product.out
    ? t.outOfStock
    : isTop
      ? 'TOP'
      : isNew
        ? 'YANGI'
        : null;

  return (
    <article
      onClick={() => setSheet({ type: 'prod', id: product.id })}
      className={`v4-card h-full rounded-[16px] p-3 flex flex-col cursor-pointer transition-colors duration-150 hover:border-[var(--border-strong)] ${
        product.out ? '' : 'v4-press'
      }`}
    >
      {/* Square white photo tile (product centered at 86% height) */}
      <div className="relative aspect-square w-full rounded-[12px] bg-white overflow-hidden flex items-center justify-center p-2 border border-[var(--border-hairline)]">
        {showPhoto ? (
          <img
            src={product.photo}
            alt={displayName}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            onLoad={(e) => {
              if (e.currentTarget.naturalWidth === 0) {
                setImgFailed(true);
              } else {
                setImgLoaded(true);
              }
            }}
            className={`h-[86%] w-auto max-w-[86%] object-contain mix-blend-multiply transition-opacity duration-200 ${
              imgLoaded ? 'opacity-100' : 'opacity-0'
            } ${product.out ? 'grayscale opacity-50' : ''}`}
          />
        ) : (
          <div className={product.out ? 'grayscale opacity-50' : ''}>
            <BottleSvg product={product} color={color} className="h-[86%] w-auto max-h-28" />
          </div>
        )}

        {/* Small neutral TOP / YANGI / Tugagan tag top-left (only when data provides it) */}
        {topLeftTag && (
          <span
            className={`absolute top-2 left-2 px-2 py-0.5 rounded-full text-[11px] font-medium tracking-wide pointer-events-none ${
              product.out
                ? 'bg-[#F5F1EE] text-[#737373]'
                : 'bg-[#F5F1EE] text-[#171717]'
            }`}
          >
            {topLeftTag}
          </span>
        )}

        {/* Promo yellow discount badge ONLY for discount badges */}
        {discountBadge && !product.out && (
          <span className="absolute top-2 right-2 min-w-[34px] h-[24px] px-1.5 rounded-full bg-[#FACC15] text-[#171717] text-[11px] font-semibold tabular-nums flex items-center justify-center pointer-events-none">
            {discountBadge}
          </span>
        )}

        {/* Bottom-right round 40px "+" morphing into inline "− n +" stepper */}
        <div
          data-coach={coachAdd ? 'cat' : undefined}
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-1.5 right-1.5 z-10"
        >
          {product.out ? (
            <button
              type="button"
              disabled
              aria-disabled="true"
              aria-label={t.outOfStock}
              className="w-11 h-11 flex items-center justify-center cursor-not-allowed"
            >
              <span className="w-10 h-10 rounded-full bg-[#F5F1EE] text-[#A1A1AA] border border-[var(--border-hairline)] flex items-center justify-center">
                <Plus className="w-[18px] h-[18px]" strokeWidth={2} />
              </span>
            </button>
          ) : qty === 0 ? (
            <button
              type="button"
              aria-label={t.addToCart}
              onClick={() => updateQty(product.id, 1)}
              className="w-11 h-11 flex items-center justify-center"
            >
              <span className="w-10 h-10 rounded-full buy-green-btn text-white flex items-center justify-center">
                <Plus className="w-[18px] h-[18px]" strokeWidth={2.25} />
              </span>
            </button>
          ) : (
            <div className="h-10 rounded-full buy-green-btn text-white inline-flex items-center px-0.5">
              <button
                type="button"
                aria-label={t.removeFromCart}
                onClick={() => updateQty(product.id, -1)}
                className="w-9 h-10 rounded-l-full flex items-center justify-center hover:bg-black/10 active:bg-black/15"
              >
                <Minus className="w-3.5 h-3.5" strokeWidth={2.25} />
              </button>
              <button
                type="button"
                aria-label={`${qty} ${t.boxUnit}`}
                onClick={() => setSheet({ type: 'quickQty', id: product.id })}
                className="min-w-[24px] h-10 px-0.5 text-center text-[13px] font-semibold tabular-nums flex items-center justify-center"
              >
                <RollingNumber value={qty} />
              </button>
              <button
                type="button"
                aria-label={t.addToCart}
                onClick={() => updateQty(product.id, 1)}
                className="w-9 h-10 rounded-r-full flex items-center justify-center hover:bg-black/10 active:bg-black/15"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={2.25} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Product Name (2 lines max, 14/500) */}
      <h3 className="mt-2.5 text-[14px] font-medium leading-snug text-[var(--text-primary)] line-clamp-2 min-h-[2.45rem] break-words">
        {displayName}
      </h3>

      {/* Volume + Box Size (12px muted) */}
      <div className="mt-0.5 text-[12px] font-normal text-[var(--text-muted)] tabular-nums truncate">
        {product.vol} · {t.boxMetaLine(product.blk)}
      </div>

      {/* Price (old struck small muted above when promo, new 16/600) */}
      <div className="mt-auto pt-2">
        {product.out ? (
          <div className="text-[14px] font-medium text-[var(--text-muted)]">
            {t.outOfStock}
          </div>
        ) : (
          <div className="leading-tight">
            {hasPromoPct && (
              <div className="text-[11px] font-normal text-[var(--text-muted)] line-through tabular-nums">
                {formatNumberThin(product.box)} so&apos;m
              </div>
            )}
            <div className="text-[16px] font-semibold text-[var(--text-primary)] tabular-nums whitespace-nowrap">
              {formatNumberThin(effPrice)}{' '}
              <span className="text-[12px] font-normal text-[var(--text-muted)]">so&apos;m</span>
            </div>
          </div>
        )}
      </div>
    </article>
  );
};
