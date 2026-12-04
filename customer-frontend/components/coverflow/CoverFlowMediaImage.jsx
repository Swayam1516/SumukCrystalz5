'use client';

import React, { useEffect, useState } from 'react';

/**
 * Shimmer-Skeleton + Error-Resilient Media Image
 * Guarantees slow or missing image URLs never show a blank beige box.
 */
export default function CoverFlowMediaImage({
  src,
  fallbackSrc = '/images/products/pyrite.jpg',
  alt = 'Sumuk Crystalz Specimen',
  className = '',
}) {
  const [imgSrc, setImgSrc] = useState(src || fallbackSrc);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const next = src || fallbackSrc;
    setImgSrc(next);
    setLoaded(false);
  }, [src, fallbackSrc]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-gradient-to-b from-[#F5EFE4] to-[#E8DEC9]">
      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 animate-pulse bg-gradient-to-r from-[#EFE8DA] via-[#FAF6EE] to-[#EFE8DA]"
        />
      )}
      <img
        src={imgSrc}
        alt={alt}
        loading="lazy"
        onLoad={() => setLoaded(true)}
        onError={() => {
          if (imgSrc !== fallbackSrc) {
            setImgSrc(fallbackSrc);
          } else {
            setLoaded(true);
          }
        }}
        className={`w-full h-full object-cover transition-opacity duration-500 ${
          loaded ? 'opacity-100' : 'opacity-0'
        } ${className}`}
      />
    </div>
  );
}

