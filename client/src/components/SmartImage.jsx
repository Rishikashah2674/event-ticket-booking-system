import { useEffect, useRef, useState } from 'react';
import { FALLBACK_IMAGE } from '../utils/eventMedia';

/**
 * <img> with lazy loading, a fade-in once loaded and a local fallback image
 * when the remote source fails.
 */
export default function SmartImage({ src, alt = '', className = '', loading = 'lazy', ...rest }) {
  const [currentSrc, setCurrentSrc] = useState(src || FALLBACK_IMAGE);
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef(null);

  useEffect(() => {
    setCurrentSrc(src || FALLBACK_IMAGE);
    // Cached images can finish loading before React attaches onLoad
    const img = imgRef.current;
    setLoaded(Boolean(img && img.complete && img.naturalWidth > 0 && img.src === src));
  }, [src]);

  return (
    <img
      ref={imgRef}
      src={currentSrc}
      alt={alt}
      loading={loading}
      decoding="async"
      onLoad={() => setLoaded(true)}
      onError={() => {
        if (currentSrc !== FALLBACK_IMAGE) setCurrentSrc(FALLBACK_IMAGE);
      }}
      className={`object-cover transition-opacity duration-500 ${
        loaded ? 'opacity-100' : 'opacity-0'
      } ${className}`}
      {...rest}
    />
  );
}
