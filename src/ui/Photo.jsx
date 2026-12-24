import { forwardRef } from 'react';
import { imageSet } from '../lib/images';

/** A project photo as <picture>: AVIF first, JPEG fallback, true dimensions so nothing jumps while loading. */
const Photo = forwardRef(function Photo(
  { src, alt = '', sizes = '100vw', priority = false, className = '', style, ...rest },
  ref,
) {
  const s = imageSet(src);
  return (
    <picture className={`photo ${className}`} style={{ '--tone': s.color, ...style }}>
      <source type="image/avif" srcSet={s.avif} sizes={sizes} />
      <img
        ref={ref}
        src={s.src}
        srcSet={s.jpg}
        sizes={sizes}
        width={s.width}
        height={s.height}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
        decoding="async"
        draggable="false"
        {...rest}
      />
    </picture>
  );
});
export default Photo;
