const Svg = ({ size = 20, children, w = 1.5, ...p }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={w}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    {...p}
  >
    {children}
  </svg>
);
export const ArrowRight = (p) => (
  <Svg {...p}>
    <path d="M4 12h15M13 6l6 6-6 6" />
  </Svg>
);
export const ArrowLeft = (p) => (
  <Svg {...p}>
    <path d="M20 12H5M11 6l-6 6 6 6" />
  </Svg>
);
export const Close = (p) => (
  <Svg {...p}>
    <path d="M5 5l14 14M19 5 5 19" />
  </Svg>
);
export const Plus = (p) => (
  <Svg {...p}>
    <path d="M12 5v14M5 12h14" />
  </Svg>
);
export const Check = (p) => (
  <Svg {...p}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Svg>
);
export const Phone = (p) => (
  <Svg {...p}>
    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />
  </Svg>
);
export const Chat = (p) => (
  <Svg {...p}>
    <path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.2A8.5 8.5 0 1 1 21 12z" />
  </Svg>
);
export const Mail = (p) => (
  <Svg {...p}>
    <path d="M4 6h16v12H4zM4 7l8 6 8-6" />
  </Svg>
);
export const Glyph = ({ d, ...p }) => (
  <Svg {...p}>
    <path d={d} />
  </Svg>
);

/** The Anvee mark: an arched doorway around an A. */
export const Mark = ({ size = 26, ...p }) => (
  <svg width={size} height={size * 1.2} viewBox="0 0 40 48" fill="none" stroke="currentColor" aria-hidden="true" {...p}>
    <path d="M3 47V20C3 10.6 10.6 3 20 3s17 7.6 17 17v27" strokeWidth="1.7" />
    <path d="M7.6 47V21c0-6.9 5.6-12.4 12.4-12.4S32.4 14.1 32.4 21v26" strokeWidth=".9" opacity=".6" />
    <path d="M12 44 20 17l8 27M14.6 35.5h10.8" strokeWidth="1.7" strokeLinejoin="round" />
    <path d="M1 47h38" strokeWidth="1.7" />
  </svg>
);
