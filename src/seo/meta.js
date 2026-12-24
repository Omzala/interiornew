/*
 * One source of truth for what search engines and link previews see.
 * Used at build time (scripts/prerender.mjs) and in the browser on navigation.
 */
import { SITE_URL, faqs, otherCities, studio } from '../data/site';
import { categories, getProject, getProjectsByCategory, projects } from '../data/projects';
import { getService, services } from '../data/services';
import { imageSet, photoSrc } from '../lib/images';

const abs = (p) => (p.startsWith('http') ? p : `${SITE_URL}${p === '/' ? '/' : p}`);
const BRAND = studio.name;
const STUDIO_ID = `${SITE_URL}/#studio`;
const DEFAULT_IMAGE = {
  url: abs('/og/home.jpg'),
  width: 1200,
  height: 630,
  alt: 'An arched doorway in a pale green wall opening into a sunlit pink living room, by Anvee Interiors',
};

const clean = (o) =>
  Object.fromEntries(
    Object.entries(o).filter(([, v]) => v !== undefined && v !== '' && !(Array.isArray(v) && !v.length)),
  );

/* ------------------------------------------------------------------ structured data */
const studioNode = () =>
  clean({
    '@type': 'HomeAndConstructionBusiness',
    '@id': STUDIO_ID,
    name: BRAND,
    description: 'Interior design studio in Vadodara, Gujarat, for homes, offices, restaurants and turnkey projects.',
    url: abs('/'),
    image: [DEFAULT_IMAGE.url, abs(photoSrc('hiya-horizon', 1469)), abs(photoSrc('krishnapark-waghodia', 2169))],
    logo: abs('/icon-512.png'),
    telephone: studio.phone.replace(/\s/g, ''),
    email: studio.email,
    employee: {
      '@type': 'Person',
      '@id': `${SITE_URL}/#anjali-zala`,
      name: studio.owner,
      jobTitle: 'Owner',
      worksFor: { '@id': STUDIO_ID },
    },
    address: clean({
      '@type': 'PostalAddress',
      streetAddress: studio.street,
      addressLocality: studio.city,
      addressRegion: studio.region,
      postalCode: studio.postcode,
      addressCountry: studio.country,
    }),
    hasMap: studio.mapsUrl,
    areaServed: [
      { '@type': 'City', name: 'Vadodara', alternateName: 'Baroda' },
      ...otherCities.map((name) => ({ '@type': 'City', name })),
      { '@type': 'State', name: 'Gujarat' },
    ],
    contactPoint: [studio.phone, studio.secondaryPhone].filter(Boolean).map((p) => ({
      '@type': 'ContactPoint',
      telephone: p.replace(/\s/g, ''),
      contactType: 'customer service',
      areaServed: 'IN',
    })),
    sameAs: studio.socials.map((s) => s.href),
    knowsAbout: [
      'Interior design',
      'Residential interiors',
      'Office interiors',
      'Restaurant interiors',
      'Kitchen design',
      'Turnkey interiors',
      'Custom furniture',
    ],
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Interior design services',
      itemListElement: services.map((s) => ({
        '@type': 'Offer',
        itemOffered: { '@type': 'Service', name: s.name, url: abs(`/services/${s.slug}`) },
      })),
    },
  });
const siteNode = () => ({
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#website`,
  url: abs('/'),
  name: BRAND,
  inLanguage: 'en-IN',
  publisher: { '@id': STUDIO_ID },
});
const pageNode = (path, m, type = 'WebPage') => ({
  '@type': type,
  '@id': `${abs(path)}#page`,
  url: abs(path),
  name: m.title,
  description: m.description,
  inLanguage: 'en-IN',
  isPartOf: { '@id': `${SITE_URL}/#website` },
  about: { '@id': STUDIO_ID },
});
const crumbsNode = (list) => ({
  '@type': 'BreadcrumbList',
  itemListElement: list.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(path) })),
});
const faqNode = (list) => ({
  '@type': 'FAQPage',
  mainEntity: list.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
});
const photoNode = (img, extra = {}) => {
  const s = imageSet(img.src);
  return {
    '@type': 'ImageObject',
    contentUrl: abs(img.src),
    thumbnailUrl: abs(s.src),
    width: s.width,
    height: s.height,
    caption: img.caption,
    creator: { '@id': STUDIO_ID },
    creditText: BRAND,
    copyrightNotice: BRAND,
    ...extra,
  };
};
const graph = (...nodes) => ({ '@context': 'https://schema.org', '@graph': nodes.filter(Boolean) });

/** Link previews use the 1000px copy: WhatsApp skips images that are much heavier. */
const photoCard = (src, alt) => {
  const s = imageSet(src);
  const width = Math.min(1000, s.width);
  return { url: abs(s.src), width, height: Math.round(width / s.ratio), alt };
};

/* ------------------------------------------------------------------ pages */
const CATEGORY_META = {
  residential: {
    title: 'Home interior projects',
    description:
      'Homes designed by Anvee Interiors in and around Vadodara: living rooms, kitchens and bedrooms at Hiya Horizon, Vriund, Auro Vivanta, Samriddhi 60 Onyx and more.',
  },
  commercial: {
    title: 'Office interior projects',
    description:
      'Offices, classrooms and a recording studio by Anvee Interiors in Sayajigunj, Manjalpur, Race Course and Ahmedabad.',
  },
  hospitality: {
    title: 'Restaurant interior projects',
    description:
      'Restaurant interiors by Anvee Interiors, Vadodara. Krishnapark in Waghodia: turquoise seating, woven pendant lights and warm timber.',
  },
  industrial: {
    title: 'Industrial office projects',
    description:
      'Industrial office interiors by Anvee Interiors, Vadodara. Reception, meeting rooms and workstations for Jayant Packing.',
  },
};

function build(path) {
  const p = path.replace(/\/+$/, '') || '/';
  const parts = p.split('/').filter(Boolean);

  if (p === '/') {
    const m = {
      title: `Interior Designer in Vadodara | ${BRAND}`,
      description:
        'Anvee Interiors is an interior design studio in Vadodara led by Anjali Zala. Homes, offices and restaurants, from the first drawing to turnkey handover.',
      image: DEFAULT_IMAGE,
    };
    return { ...m, jsonLd: graph(studioNode(), siteNode(), pageNode('/', m), faqNode(faqs)) };
  }
  if (p === '/projects') {
    const m = {
      title: `Interior Design Projects | ${BRAND}, Vadodara`,
      description: `See ${projects.length} interiors by Anvee Interiors: homes, offices, a restaurant, a recording studio and an industrial office, photographed room by room.`,
      image: DEFAULT_IMAGE,
    };
    return {
      ...m,
      jsonLd: graph(
        {
          ...pageNode(p, m, 'CollectionPage'),
          mainEntity: {
            '@type': 'ItemList',
            itemListElement: projects.map((x, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              name: x.title,
              url: abs(`/projects/${x.category}/${x.slug}`),
            })),
          },
        },
        studioNode(),
        siteNode(),
        crumbsNode([
          ['Home', '/'],
          ['Projects', p],
        ]),
      ),
    };
  }
  if (parts[0] === 'projects' && parts.length === 2 && categories[parts[1]]) {
    const c = categories[parts[1]],
      cm = CATEGORY_META[parts[1]],
      list = getProjectsByCategory(parts[1]);
    const m = {
      title: `${cm.title} | ${BRAND}, Vadodara`,
      description: cm.description,
      image: photoCard(c.cover, `${c.title} interiors by ${BRAND}`),
    };
    return {
      ...m,
      jsonLd: graph(
        {
          ...pageNode(p, m, 'CollectionPage'),
          mainEntity: {
            '@type': 'ItemList',
            itemListElement: list.map((x, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              name: x.title,
              url: abs(`/projects/${x.category}/${x.slug}`),
            })),
          },
        },
        studioNode(),
        siteNode(),
        crumbsNode([
          ['Home', '/'],
          ['Projects', '/projects'],
          [c.title, p],
        ]),
      ),
    };
  }
  if (parts[0] === 'projects' && parts.length === 3) {
    const x = getProject(parts[1], parts[2]);
    if (x) {
      const m = {
        title: x.metaTitle ?? `${x.title} | ${BRAND}, Vadodara`,
        description:
          x.summary ?? `${x.type} by ${BRAND}, Vadodara. ${x.description}`.slice(0, 154).replace(/\s+\S*$/, '…'),
        image: photoCard(x.cover, `${x.images[0].caption}, ${x.title}`),
        type: 'article',
      };
      return {
        ...m,
        jsonLd: graph(
          {
            ...pageNode(p, m, 'ItemPage'),
            mainEntity: clean({
              '@type': 'CreativeWork',
              name: x.title,
              genre: x.type,
              description: x.description,
              creator: { '@id': STUDIO_ID },
              locationCreated: x.location ? { '@type': 'Place', name: x.location } : undefined,
              image: x.images.map((i) => photoNode(i)),
            }),
          },
          studioNode(),
          siteNode(),
          crumbsNode([
            ['Home', '/'],
            ['Projects', '/projects'],
            [categories[x.category].title, `/projects/${x.category}`],
            [x.title, p],
          ]),
        ),
        images: x.images.map((i) => ({ loc: abs(i.src), title: `${i.caption}, ${x.title}` })),
      };
    }
  }
  if (p === '/services') {
    const m = {
      title: `Interior Design Services in Vadodara | ${BRAND}`,
      description:
        'Home interiors, kitchens, offices, restaurants, turnkey projects and custom furniture in Vadodara. What Anvee Interiors designs and how the work runs.',
      image: DEFAULT_IMAGE,
    };
    return {
      ...m,
      jsonLd: graph(
        {
          ...pageNode(p, m, 'CollectionPage'),
          mainEntity: {
            '@type': 'ItemList',
            itemListElement: services.map((s, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              name: s.name,
              url: abs(`/services/${s.slug}`),
            })),
          },
        },
        studioNode(),
        siteNode(),
        crumbsNode([
          ['Home', '/'],
          ['Services', p],
        ]),
      ),
    };
  }
  if (parts[0] === 'services' && parts.length === 2) {
    const s = getService(parts[1]);
    if (s) {
      const src = photoSrc(...s.hero);
      const m = {
        title: `${s.title} | ${BRAND}`,
        description: s.description,
        image: photoCard(src, `${s.name} by ${BRAND}`),
      };
      return {
        ...m,
        jsonLd: graph(
          pageNode(p, m),
          {
            '@type': 'Service',
            '@id': `${abs(p)}#service`,
            name: s.title,
            serviceType: s.name,
            description: s.description,
            url: abs(p),
            image: abs(src),
            provider: { '@id': STUDIO_ID },
            areaServed: [{ '@type': 'City', name: 'Vadodara', alternateName: 'Baroda' }],
          },
          studioNode(),
          siteNode(),
          crumbsNode([
            ['Home', '/'],
            ['Services', '/services'],
            [s.name, p],
          ]),
          s.faqs?.length ? faqNode(s.faqs) : null,
        ),
      };
    }
  }
  if (p === '/consultation') {
    const m = {
      title: `Book an Interior Design Consultation in Vadodara | ${BRAND}`,
      description: `Tell ${BRAND} about your home, office or restaurant in three short steps and send it on WhatsApp. For projects in Vadodara and nearby.`,
      image: DEFAULT_IMAGE,
    };
    return {
      ...m,
      jsonLd: graph(
        pageNode(p, m, 'ContactPage'),
        studioNode(),
        siteNode(),
        crumbsNode([
          ['Home', '/'],
          ['Book a consultation', p],
        ]),
      ),
    };
  }
  return {
    title: `Page not found | ${BRAND}`,
    description:
      'This page has moved or never existed. Start again from the Anvee Interiors home page, or look through our interior design projects.',
    image: DEFAULT_IMAGE,
    robots: 'noindex, follow',
    notFound: true,
  };
}

export function metaFor(path) {
  const m = build(path);
  const p = path.replace(/\/+$/, '') || '/';
  return {
    robots: 'index, follow, max-image-preview:large, max-snippet:-1',
    type: 'website',
    ...m,
    path: p,
    canonical: abs(p),
  };
}

/** Every page that should be prerendered and listed in the sitemap. */
export const allPaths = () => [
  '/',
  '/projects',
  ...Object.keys(categories).map((k) => `/projects/${k}`),
  ...projects.map((x) => `/projects/${x.category}/${x.slug}`),
  '/services',
  ...services.map((s) => `/services/${s.slug}`),
  '/consultation',
];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** The <head> tags for a page, as HTML (build time only). */
export function headHtml(path, { verification } = {}) {
  const m = metaFor(path);
  const t = [
    `<title>${esc(m.title)}</title>`,
    `<meta name="description" content="${esc(m.description)}">`,
    `<meta name="robots" content="${m.robots}">`,
    m.notFound ? '' : `<link rel="canonical" href="${esc(m.canonical)}">`,
    `<meta property="og:site_name" content="${esc(BRAND)}">`,
    `<meta property="og:locale" content="en_IN">`,
    `<meta property="og:type" content="${m.type}">`,
    `<meta property="og:title" content="${esc(m.title)}">`,
    `<meta property="og:description" content="${esc(m.description)}">`,
    m.notFound ? '' : `<meta property="og:url" content="${esc(m.canonical)}">`,
    `<meta property="og:image" content="${esc(m.image.url)}">`,
    `<meta property="og:image:width" content="${m.image.width}">`,
    `<meta property="og:image:height" content="${m.image.height}">`,
    `<meta property="og:image:alt" content="${esc(m.image.alt)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="geo.region" content="IN-GJ">`,
    `<meta name="geo.placename" content="Vadodara">`,
    verification ? `<meta name="google-site-verification" content="${esc(verification)}">` : '',
    m.jsonLd ? `<script type="application/ld+json">${JSON.stringify(m.jsonLd).replace(/</g, '\\u003c')}</script>` : '',
  ];
  return t.filter(Boolean).join('\n    ');
}

/** Keeps the tags current while someone moves around the site without a page load. */
export function applyMeta(path) {
  const m = metaFor(path);
  document.title = m.title;
  const set = (sel, attr, val) => {
    const el = document.head.querySelector(sel);
    if (el) el.setAttribute(attr, val);
  };
  set('meta[name="description"]', 'content', m.description);
  set('meta[name="robots"]', 'content', m.robots);
  set('link[rel="canonical"]', 'href', m.canonical);
  set('meta[property="og:title"]', 'content', m.title);
  set('meta[property="og:description"]', 'content', m.description);
  set('meta[property="og:url"]', 'content', m.canonical);
  set('meta[property="og:image"]', 'content', m.image.url);
}
