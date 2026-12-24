import { useEffect, useRef } from 'react';
import { directHouse } from './director';

/** The fixed 3D canvas behind the home page, with a picture of the closed front door until it is ready. */
export default function Stage() {
  const host = useRef(null);
  const canvas = useRef(null);
  useEffect(() => {
    // decided before first paint in index.html: WebGL is there and nobody asked for less motion or data
    if (!document.documentElement.classList.contains('house-on')) return undefined;
    return directHouse(host.current, canvas.current);
  }, []);
  return (
    <div className="stage" ref={host} aria-hidden="true">
      <picture className="stage-poster">
        <source media="(max-aspect-ratio: 1/1)" type="image/avif" srcSet="/stills/door-tall.avif" />
        <source media="(max-aspect-ratio: 1/1)" srcSet="/stills/door-tall.jpg" />
        <source type="image/avif" srcSet="/stills/door-wide.avif" />
        <img src="/stills/door-wide.jpg" alt="" fetchPriority="high" decoding="async" />
      </picture>
      <canvas ref={canvas} />
    </div>
  );
}
