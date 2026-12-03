import React from 'react';
import { Star, ShoppingCart, Eye, GitCompare } from 'lucide-react';
import SafeImage from './SafeImage';
import { formatINR } from '../utils/formatters';

export default function ProductCard({
  product,
  onViewDetails,
  onAddToCart,
  onToggleCompare,
  isCompared = false,
  actionLabel = 'Add to Cart',
}) {
  const discount =
    product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  return (
    <div className="os-card overflow-hidden flex flex-col justify-between hover:border-[#D5DFEE] group">
      <div>
        <div className="relative h-44 bg-[#F8FAFC] overflow-hidden">
          <SafeImage
            src={product.image}
            alt={product.name}
            className="h-full w-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
          />
          {discount > 0 && (
            <span className="absolute top-3 left-3 rounded-full bg-[#1E2025] px-2.5 py-0.5 text-[10px] font-semibold text-white">
              {discount}% OFF
            </span>
          )}
          <span className="absolute top-3 right-3 rounded-full bg-white/95 backdrop-blur px-2 py-0.5 text-[11px] font-medium text-[#172033] flex items-center gap-1 shadow-xs">
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
            {product.rating}
          </span>
        </div>

        <div className="p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5B67F1]">
              {product.brand}
            </span>
            <span
              className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                product.availability === 'In Stock'
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-700'
              }`}
            >
              {product.availability}
            </span>
          </div>

          <h3 className="mt-1.5 text-sm font-semibold text-[#172033] line-clamp-2 min-h-[2.5rem]">
            {product.name}
          </h3>

          <div className="mt-2 flex flex-wrap gap-1">
            {(product.specifications?.highlights || []).slice(0, 3).map((h, idx) => (
              <span
                key={idx}
                className="rounded-md bg-[#F8FAFC] border border-[#E8EDF4] px-2 py-0.5 text-[10px] text-[#475569]"
              >
                {h}
              </span>
            ))}
          </div>

          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-lg font-semibold text-[#172033]">{formatINR(product.price)}</span>
            {product.originalPrice > product.price && (
              <span className="text-xs text-[#94A3B8] line-through">
                {formatINR(product.originalPrice)}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="px-4 pb-4 pt-2 border-t border-[#F1F5F9] flex items-center gap-2">
        {onAddToCart && (
          <button
            onClick={() => onAddToCart(product)}
            className="os-btn-primary flex-1 text-xs py-2 px-3"
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            {actionLabel}
          </button>
        )}
        {onViewDetails && (
          <button
            onClick={() => onViewDetails(product)}
            className="os-btn-secondary p-2"
            title="View Details"
          >
            <Eye className="h-3.5 w-3.5" />
          </button>
        )}
        {onToggleCompare && (
          <button
            onClick={() => onToggleCompare(product)}
            className={`rounded-full border p-2 transition-colors ${
              isCompared
                ? 'border-[#5B67F1] bg-[#5B67F1]/10 text-[#5B67F1]'
                : 'border-[#E8EDF4] bg-white text-[#64748B] hover:text-[#172033]'
            }`}
            title="Compare Product"
          >
            <GitCompare className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
