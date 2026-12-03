import React, { useState } from 'react';
import { Package } from 'lucide-react';

export default function SafeImage({ src, alt, className = '' }) {
  const [errored, setErrored] = useState(false);

  if (!src || errored) {
    return (
      <div className={`flex flex-col items-center justify-center bg-[#F1F5F9] text-[#64748B] ${className}`}>
        <Package className="h-7 w-7 opacity-60" />
        <span className="text-[10px] font-medium mt-1 px-2 text-center line-clamp-1">{alt}</span>
      </div>
    );
  }

  return <img src={src} alt={alt} className={className} onError={() => setErrored(true)} loading="lazy" />;
}
