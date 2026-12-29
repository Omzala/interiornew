/*
 * Studio details. Edit these to update the whole site, the search listings and the structured data.
 * Leave a value empty ('' or []) when it is not known: the site hides it instead of showing a placeholder.
 */

/** Public address of the site, used in search tags, the sitemap and link previews. VITE_SITE_URL overrides it. */
export const SITE_URL = (import.meta.env?.VITE_SITE_URL || 'https://anveeinterior.com').replace(/\/$/, '');

export const studio = {
  name: 'Anvee Interiors',
  owner: 'Anjali Zala',
  email: 'anveeinteriors.av@gmail.com',
  phone: '+91 9227029055',
  secondaryPhone: '+91 6351394635',
  whatsapp: 'https://wa.me/919227029055',
  city: 'Vadodara',
  cityAlt: 'Baroda',
  region: 'Gujarat',
  country: 'IN',
  /* Fill these in to strengthen local search: street address, PIN code and your Google Business Profile link. */
  street: '',
  postcode: '',
  mapsUrl: '',
  /* Google Search Console's verification code (the content of its HTML tag). It has to stay for as long as you use it. */
  googleVerification: 'MujLGjso27XK5zKp3V_M_MKYrRVCzQvZTyIG_HYxhe4',
  /* Real profile links only, e.g. { label: 'Instagram', href: 'https://instagram.com/your-handle' }. */
  socials: [],
};

/** "+91 9227029055" -> "+91 92270 29055" */
export const prettyPhone = (phone) => {
  const digits = phone.replace(/\D/g, '');
  return digits.length === 12 && digits.startsWith('91') ? `+91 ${digits.slice(2, 7)} ${digits.slice(7)}` : phone;
};
export const telHref = (phone) => `tel:${phone.replace(/[^\d+]/g, '')}`;
export const waHref = (text) => (text ? `${studio.whatsapp}?text=${encodeURIComponent(text)}` : studio.whatsapp);

/** Parts of Vadodara where finished projects are listed by name in the portfolio. */
export const localities = ['Sayajigunj', 'Manjalpur', 'Race Course', 'Waghodia'];
export const otherCities = ['Ahmedabad', 'Ankleshwar'];

export const process = [
  {
    title: 'Discover',
    line: 'Site visit, brief and budget',
    text: 'We visit the site, understand how you live or work, and agree on the brief, budget and timeline.',
  },
  {
    title: 'Concept',
    line: 'Layouts and materials',
    text: 'Mood boards, layouts and material palettes, refined together until the direction feels right.',
  },
  {
    title: 'Design',
    line: '3D views and working drawings',
    text: '3D visualisations, working drawings and a detailed specification for every surface and fixture.',
  },
  {
    title: 'Deliver',
    line: 'Site work to handover',
    text: 'Our project team runs the site, manages craftsmen and styles the space for a turnkey handover.',
  },
];

export const testimonials = [
  {
    quote:
      'Anvee understood our family before they drew a single line. Our home is calm, beautiful and completely ours.',
    author: 'Hemang & Monika Jani',
    role: 'Vrund Palace · Residential',
    project: 'vrund-palace',
  },
  {
    quote: 'The office has changed how our team works. Clients walk in and immediately understand who we are.',
    author: 'Mr. Manish Shah',
    role: 'Managing Director, Kanan.co',
    project: 'manjalpur-office',
  },
  {
    quote: 'Meticulous, patient and full of ideas. They delivered on time, and the detailing is exquisite.',
    author: 'Jenish Shah',
    role: 'Hiya Horizon · Apartment',
    project: 'hiya-horizon',
  },
];

export const stats = [
  { value: 5, suffix: '+', label: 'Years of experience' },
  { value: 35, suffix: '+', label: 'Projects delivered' },
  { value: 10, suffix: '+', label: 'Cities' },
  { value: 98, suffix: '%', label: 'Client referrals' },
];

/** Answers are plain statements of what the studio does; they also feed the FAQ structured data. */
export const faqs = [
  {
    q: 'Which parts of Vadodara do you work in?',
    a: 'We work across the city. The portfolio includes projects in Sayajigunj, Manjalpur, Race Course and Waghodia. We also work outside the city, with an office in Ahmedabad and a home in Ankleshwar among the projects shown here.',
  },
  {
    q: 'How does a project start?',
    a: 'With a conversation and a site visit. We look at the space, learn how you live or work, and agree on the brief, the budget and the timeline before any design begins.',
  },
  {
    q: 'How much does interior design cost in Vadodara?',
    a: 'It depends on the size of the space, how much of it changes and the materials you choose, so there is no single price per square foot that means much. The budget is agreed with you in the first stage, after a site visit and before design starts. If you share your area and a rough budget when you get in touch, that first conversation is more useful.',
  },
  {
    q: 'Can I see my home or office in 3D before work begins?',
    a: 'Yes. The design stage includes 3D visualisations, working drawings and a written specification for every surface and fixture, so you know what you are approving.',
  },
  {
    q: 'What does a turnkey interior include?',
    a: 'One team for design, procurement, site work and handover. We manage the craftsmen and the site, and style the space at the end, so you deal with one studio from the first drawing to the day you move in.',
  },
  {
    q: 'Do you design offices and restaurants as well as homes?',
    a: 'Yes. Alongside homes, the studio designs receptions, workspaces, classrooms, a recording studio, restaurant interiors and industrial offices.',
  },
  {
    q: 'Do you make custom furniture?',
    a: 'Yes. Pieces are drawn for the room they go into and made by our network of artisans, from sofas and beds to reception desks and storage.',
  },
];
