import { useState } from 'react';
import { ShoppingBasket } from 'lucide-react';
import { safeImageSrc } from '../../lib/images.ts';

interface StoreImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function StoreImage({ src, alt, className = 'w-full h-full object-cover', fallbackLabel }: StoreImageProps) {
  const [failed, setFailed] = useState(false);
  const resolved = safeImageSrc(src, '');

  if (failed || !resolved) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F2F7F4] to-[#E5F1E9] text-brand-800 p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <ShoppingBasket className="w-8 h-8 opacity-60 mb-2" strokeWidth={1.5} />
        {fallbackLabel && (
          <span className="text-xs font-medium text-brand-900/70 line-clamp-2">{fallbackLabel}</span>
        )}
      </div>
    );
  }

  return (
    <img
      src={resolved}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      loading="lazy"
    />
  );
}
