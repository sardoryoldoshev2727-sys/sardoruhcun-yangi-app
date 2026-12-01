import React, { useEffect, useState } from 'react';
import { getBottleShape, getFlavorColor } from '../utils/catalog';
import type { Product } from '../types';

interface ProductVisualProps {
  product: Product;
  size?: 'mini' | 'row' | 'grid' | 'large' | 'hero';
  tileBg?: string;
}

export const BottleSvg: React.FC<{ product: Product; color: string; className?: string }> = ({
  product,
  color,
  className = '',
}) => {
  const shape = getBottleShape(product);

  return (
    <svg viewBox="0 0 64 72" className={className} aria-hidden="true">
      {shape === 'can' && (
        <>
          <rect x="19" y="8" width="26" height="5" rx="2.5" fill="#E5E7EB" />
          <rect x="21" y="6" width="22" height="3" rx="1.5" fill="#D1D5DB" />
          <rect x="17" y="12" width="30" height="52" rx="7" fill={color} />
          <rect x="17" y="28" width="30" height="17" fill="#FFFFFF" opacity="0.94" />
          <rect x="17" y="34" width="30" height="5" fill={color} opacity="0.2" />
        </>
      )}

      {shape === 'round' && (
        <>
          <rect x="26.5" y="6" width="11" height="7" rx="2.5" fill="#D97706" />
          <rect x="25" y="11" width="14" height="3" rx="1.5" fill="#B45309" />
          {/* Small squat bottle (bombacha) — not a circle, which read as a "no entry" sign */}
          <path
            d="M27 14h10l3 6c3 2.5 5 5.5 5 10v28a6 6 0 0 1-6 6H25a6 6 0 0 1-6-6V30c0-4.5 2-7.5 5-10z"
            fill={color}
          />
          <rect x="19" y="36" width="26" height="13" rx="2" fill="#FFFFFF" opacity="0.94" />
          <rect x="19" y="41" width="26" height="3.5" fill={color} opacity="0.18" />
        </>
      )}

      {shape === 'pet' && (
        <>
          <rect x="26" y="4" width="12" height="6.5" rx="2.5" fill="#D97706" />
          <rect x="25" y="9.5" width="14" height="2.5" rx="1.2" fill="#B45309" />
          <path
            d="M27 12h10l4.5 10c2.2 3.4 3.5 6 3.5 10.5v27.5a6 6 0 0 1-6 6H25a6 6 0 0 1-6-6V32.5c0-4.5 1.3-7.1 3.5-10.5z"
            fill={color}
          />
          <rect x="19" y="33" width="26" height="15" rx="2" fill="#FFFFFF" opacity="0.95" />
          <rect x="19" y="39" width="26" height="4" fill={color} opacity="0.18" />
        </>
      )}
    </svg>
  );
};

export const ProductVisual: React.FC<ProductVisualProps> = ({
  product,
  size = 'row',
}) => {
  const color = getFlavorColor(product);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [product.id, product.photo]);

  const showPhoto = Boolean(product.photo) && !imgFailed;

  const renderBottle = (imgClass: string, svgClass: string) =>
    showPhoto ? (
      <img
        src={product.photo}
        alt={product.name}
        loading="lazy"
        referrerPolicy="no-referrer"
        decoding="async"
        onError={() => setImgFailed(true)}
        onLoad={(e) => {
          if (e.currentTarget.naturalWidth === 0) {
            setImgFailed(true);
          }
        }}
        className={imgClass}
      />
    ) : (
      <BottleSvg product={product} color={color} className={svgClass} />
    );

  if (size === 'hero') {
    return (
      <div className="relative flex items-center justify-center w-24 h-28 sm:w-28 sm:h-32 flex-none rounded-[12px] p-1 overflow-hidden border border-[var(--border-hairline)] bg-white">
        {renderBottle(
          'relative z-10 max-h-[88%] max-w-[90%] object-contain',
          'relative z-10 h-[88%] w-auto',
        )}
      </div>
    );
  }

  if (size === 'mini') {
    return (
      <div className="relative flex-none w-12 h-14 rounded-[12px] bg-white border border-[var(--border-hairline)] flex items-center justify-center p-1 overflow-hidden">
        {renderBottle('relative z-10 max-w-[90%] max-h-[88%] object-contain', 'relative z-10 w-7 h-10')}
      </div>
    );
  }

  if (size === 'large') {
    return (
      <div className="relative h-56 rounded-[16px] bg-white border border-[var(--border-hairline)] flex items-center justify-center p-3 overflow-hidden">
        {renderBottle(
          'relative z-10 max-h-[90%] max-w-[84%] object-contain',
          'relative z-10 h-[88%] w-auto',
        )}
      </div>
    );
  }

  if (size === 'grid') {
    return (
      <div
        className={`relative aspect-square w-full rounded-[12px] bg-white border border-[var(--border-hairline)] flex items-center justify-center p-1.5 overflow-hidden ${
          product.out ? 'grayscale opacity-50' : ''
        }`}
      >
        {renderBottle(
          'relative z-10 h-[88%] w-auto max-w-[90%] object-contain',
          'relative z-10 h-[88%] w-auto flex-none',
        )}
      </div>
    );
  }

  // compact 'row'
  return (
    <div
      className={`relative flex-none w-[88px] h-[96px] rounded-[12px] bg-white border border-[var(--border-hairline)] flex items-center justify-center p-1.5 overflow-hidden ${
        product.out ? 'grayscale opacity-50' : ''
      }`}
    >
      {renderBottle(
        'relative z-10 max-w-[90%] max-h-[88%] object-contain',
        'relative z-10 w-11 h-[78px] flex-none',
      )}
    </div>
  );
};
