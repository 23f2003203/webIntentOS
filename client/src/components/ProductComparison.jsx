import React from 'react';
import { Star, ShoppingCart } from 'lucide-react';
import { formatINR } from '../utils/formatters';

export default function ProductComparison({ products = [], onSelectAction = null, actionLabel = 'Request Cart Approval' }) {
  if (!products.length) return null;

  return (
    <div className="os-card overflow-hidden">
      <div className="px-5 py-3.5 border-b border-[#E8EDF4] bg-[#F8FAFC] flex items-center justify-between">
        <span className="micro-label">Side-by-Side Comparison ({products.length} options)</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#E8EDF4]">
              <th className="py-3 px-4 text-[#64748B] font-medium w-36">Attribute</th>
              {products.map((p) => (
                <th key={p._id} className="py-3 px-4 font-semibold text-[#172033] min-w-[180px]">
                  {p.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F5F9]">
            <tr>
              <td className="py-2.5 px-4 text-[#64748B]">Brand</td>
              {products.map((p) => (
                <td key={p._id} className="py-2.5 px-4 font-medium">{p.brand}</td>
              ))}
            </tr>
            <tr>
              <td className="py-2.5 px-4 text-[#64748B]">Price</td>
              {products.map((p) => (
                <td key={p._id} className="py-2.5 px-4 font-semibold text-[#5B67F1]">{formatINR(p.price)}</td>
              ))}
            </tr>
            <tr>
              <td className="py-2.5 px-4 text-[#64748B]">Rating</td>
              {products.map((p) => (
                <td key={p._id} className="py-2.5 px-4">
                  <span className="inline-flex items-center gap-1">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                    {p.rating} ({p.reviewsCount})
                  </span>
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-2.5 px-4 text-[#64748B]">RAM / Memory</td>
              {products.map((p) => (
                <td key={p._id} className="py-2.5 px-4">{p.specifications?.ram || '—'}</td>
              ))}
            </tr>
            <tr>
              <td className="py-2.5 px-4 text-[#64748B]">Storage</td>
              {products.map((p) => (
                <td key={p._id} className="py-2.5 px-4">{p.specifications?.storage || '—'}</td>
              ))}
            </tr>
            <tr>
              <td className="py-2.5 px-4 text-[#64748B]">Processor</td>
              {products.map((p) => (
                <td key={p._id} className="py-2.5 px-4">{p.specifications?.processor || '—'}</td>
              ))}
            </tr>
            {onSelectAction && (
              <tr>
                <td className="py-3 px-4 text-[#64748B]">Action</td>
                {products.map((p) => (
                  <td key={p._id} className="py-3 px-4">
                    <button
                      onClick={() => onSelectAction(p)}
                      className="os-btn-primary text-[11px] py-1.5 px-3"
                    >
                      <ShoppingCart className="h-3 w-3" />
                      {actionLabel}
                    </button>
                  </td>
                ))}
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
