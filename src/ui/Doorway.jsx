import { useEffect, useImperativeHandle, useRef } from 'react';
import Photo from './Photo';
import { depthView } from '../gl/depth';
import { imageSet } from '../lib/images';
import { calm } from '../lib/ticker';

/**
 * A photo you can look into. `arch` is the height of the curved top relative to half the width
 * (1 = a full round arch, 0 = no wall at all, just the photo with depth).
 */
export default function Doorway({
  src,
  alt,
  sizes,
  priority,
  arch = 1,
  thick = 0.12,
  paint = '#c3d1c4',
  amp = 0.05,
  over = 1.08,
  light = 1,
  className = '',
  style,
  handle,
}) {
  const canvas = useRef(null);
  const img = useRef(null);
  const live = useRef(null);
  useImperativeHandle(
    handle,
    () => ({
      get view() {
        return live.current;
      },
      get img() {
        return img.current;
      },
    }),
    [],
  );

  useEffect(() => {
    if (calm()) return undefined;
    let v = null;
    try {
      v = depthView(canvas.current, img.current, imageSet(src).depth, {
        arch,
        thick,
        paint,
        amp,
        over,
        light,
        onShow: () => canvas.current?.classList.add('is-on'),
      });
    } catch (err) {
      console.warn('Doorway: showing the flat photo instead.', err);
    }
    live.current = v;
    const el = canvas.current;
    return () => {
      v?.destroy();
      live.current = null;
      el?.classList.remove('is-on');
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- appearance props are fixed for the life of a doorway
  }, [src]);

  return (
    <span className={`doorway ${className}`} style={{ '--arch': arch, ...style }}>
      <Photo ref={img} src={src} alt={alt} sizes={sizes} priority={priority} />
      <canvas ref={canvas} aria-hidden="true" />
    </span>
  );
}
