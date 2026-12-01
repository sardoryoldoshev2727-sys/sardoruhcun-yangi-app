import React, { useEffect, useState } from 'react';
import { keyActivate } from '../../utils/a11y';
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

  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [product.id, product.photo]);

  const showPhoto = Boolean(product.photo) && !imgFailed;

  const topLeftTag = product.out
    ? t.outOfStock
    : isTop
      ? 'TOP'
      : isNew
        ? 'YANGI'
        : null;

  return (
    <article role="button" tabIndex={0} onKeyDown={keyActivate}
      onClick={() => setSheet({ type: 'prod', id: product.id })}
      className={`v4-card h-full rounded-[16px] p-2.5 sm:p-3 flex flex-col cursor-pointer transition-colors duration-150 hover:border-[var(--border-strong)] ${
        product.out ? '' : 'v4-press'
      }`}
    >
      {/* Square pure-white photo tile (product fills 88% height, crisp, zero grey overlay) */}
      <div className="relative aspect-square w-full rounded-[12px] bg-white overflow-hidden flex items-center justify-center p-0 border border-[var(--border-hairline)]">
        {showPhoto ? (
          <img
            src={product.photo}
            alt={displayName}
            width={1000}
            height={1000}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            onLoad={(e) => {
              if (e.currentTarget.naturalWidth === 0) {
                setImgFailed(true);
              }
            }}
            className={`h-full w-full object-contain scale-[1.12] ${
              product.out ? 'grayscale opacity-50' : ''
            }`}
          />
        ) : (
          <div className={`h-[90%] flex items-center justify-center ${product.out ? 'grayscale opacity-50' : ''}`}>
            <BottleSvg product={product} color={color} className="h-full w-auto" />
          </div>
        )}

        {/* Small neutral TOP / YANGI / Tugagan tag top-left (only when data provides it) */}
        {topLeftTag && (
          <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-[#F5F1EE] text-[#171717] text-[10px] font-medium tracking-wide pointer-events-none">
            {topLeftTag}
          </span>
        )}

        {/* Korzinka-style round/oval yellow price sticker for promo items (image 6) */}
        {hasPromoPct && !product.out && (
          <div className="absolute bottom-1.5 left-1.5 z-10 pointer-events-none">
            <div className="relative rounded-[18px] bg-[#FACC15] text-[#171717] px-2.5 py-1.5 shadow-sm leading-none">
              <div className="text-[10px] font-medium line-through opacity-75 tabular-nums whitespace-nowrap">
                {formatNumberThin(product.box)}
              </div>
              <div className="text-[13px] font-bold tabular-nums whitespace-nowrap mt-0.5">
                {formatNumberThin(effPrice)}
              </div>
              <span className="absolute -top-2 -right-2 px-1.5 py-0.5 rounded-full bg-[#FDE047] border border-[#171717]/15 text-[#171717] text-[10px] font-bold tabular-nums">
                −{product.promoPct}%
              </span>
            </div>
          </div>
        )}

        {/* Gift promo yellow sticker when giftBuyBoxes is set without promoPct */}
        {!hasPromoPct && hasGift && !product.out && (
          <span className="absolute top-1.5 right-1.5 px-2 py-0.5 rounded-full bg-[#FACC15] text-[#171717] text-[11px] font-bold tabular-nums pointer-events-none">
            {product.giftBuyBoxes}+{product.giftFreeBoxes}
          </span>
        )}

      </div>

      {/* Product Name (2 lines max, 14/500) */}
      <h3 className="mt-2.5 text-[15px] font-semibold leading-snug text-[var(--text-primary)] line-clamp-2 break-words">
        {displayName}
      </h3>

      {/* Volume + Box Size (12px muted) */}
      <div className="mt-0.5 text-[12.5px] font-medium text-[var(--text-secondary)] tabular-nums truncate">
        {product.vol} · {t.boxMetaLine(product.blk)}
      </div>

      {/* Price + add control (outside the photo, Yandex Lavka style) */}
      <div className="mt-auto pt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-2 min-h-[44px]">
        {product.out ? (
          <div className="text-[18px] font-bold text-[var(--text-muted)] tabular-nums whitespace-nowrap leading-tight">
            {formatNumberThin(effPrice)}{' '}
            <span className="text-[12px] font-medium">so&apos;m</span>
          </div>
        ) : (
          <div className="text-[18px] font-bold text-[var(--text-primary)] tabular-nums whitespace-nowrap leading-tight">
            {formatNumberThin(effPrice)}{' '}
            <span className="text-[12px] font-medium text-[var(--text-secondary)]">so&apos;m</span>
          </div>
        )}
        <div className="basis-full h-0" />
        {/* "+" morphs into a full-width stepper */}
        <div
          data-coach={coachAdd ? 'cat' : undefined}
          onClick={(e) => e.stopPropagation()}
          className="w-full"
        >
          {product.out ? (
            <button
              type="button"
              disabled
              aria-disabled="true"
              aria-label={t.outOfStock}
              className="w-full h-10 rounded-full bg-[#F5F1EE] text-[#A1A1AA] border border-[var(--border-hairline)] flex items-center justify-center text-[14px] font-semibold cursor-not-allowed"
            >
              {t.outOfStock}
            </button>
          ) : qty === 0 ? (
            <button
              type="button"
              aria-label={t.addToCart}
              onClick={() => updateQty(product.id, 1)}
              className="w-full h-10 rounded-full buy-green-btn text-white flex items-center justify-center gap-1.5 text-[14px] font-bold"
            >
              <Plus className="w-[18px] h-[18px]" strokeWidth={2.5} />
              Savatga
            </button>
          ) : (
            <div className="h-10 w-full rounded-full buy-green-btn text-white flex items-center justify-between px-0.5">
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
                className="flex-1 h-10 px-0.5 text-center text-[15px] font-bold tabular-nums flex items-center justify-center"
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
    </article>
  );
};
