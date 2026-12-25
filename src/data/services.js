/*
 * Service pages, one per thing people actually search for. Everything here describes work that
 * is visible in the portfolio; `photos` are [project slug, image id].
 */
export const services = [
  {
    slug: 'home-interior-design-vadodara',
    name: 'Home interiors',
    short: 'Homes',
    menu: 'Flats and houses, room by room',
    title: 'Home interior designer in Vadodara',
    description:
      'Home interior design in Vadodara by Anvee Interiors: living rooms, kitchens, bedrooms and storage, planned around your family and carried through to handover.',
    category: 'residential',
    hero: ['hiya-horizon', 1469],
    lead: 'We design whole homes: how you move through them, where things are kept, what the light does at seven in the evening. Then we stay with the job until the last cushion is in place.',
    sections: [
      {
        h: 'Living and dining',
        p: 'Most homes here open from the front door straight into the living room, so it has to greet guests and still work for a family on a weekday. At Hiya Horizon we used a curved seating group and a plaster arch to give one open room a clear centre. At Vriund, a breakfast counter and a display cabinet separate the lounge from the kitchen without a wall.',
      },
      {
        h: 'Bedrooms',
        p: 'Each bedroom gets its own character within one palette: a fluted headboard wall, a study corner built into the panelling, a wardrobe with arched fronts. Storage is drawn first, because it decides how calm the room stays once you live in it.',
      },
      {
        h: 'Kitchens',
        p: 'We plan kitchens as part of the home, with the same materials carried through from the living space. The portfolio has four, from pale cabinetry with a patterned backsplash to deep burgundy fronts.',
      },
    ],
    list: [
      'Space planning and furniture layout',
      'Kitchens, wardrobes and built-in storage',
      'False ceilings and lighting design',
      'Wall panelling, paint and finishes',
      'Furniture, curtains and styling',
    ],
    photos: [
      ['vriund-residences', 1671],
      ['auro-vivanta', 2214],
      ['samriddhi-60-onyx', 2225],
    ],
    faqs: [
      {
        q: 'Can you design one room instead of the whole home?',
        a: 'Ask us. Tell us which room it is, its size and what is not working in it, and we can talk about the right scope.',
      },
      {
        q: 'Will you work with the layout the builder gave us?',
        a: 'That is where it starts. We visit the site, look at the plan you have and how you want to live in it, and design from there.',
      },
    ],
  },
  {
    slug: 'kitchen-design-vadodara',
    name: 'Kitchens',
    short: 'Kitchens',
    menu: 'Planned with the rest of the home',
    title: 'Kitchen design in Vadodara',
    description:
      'Kitchen design in Vadodara by Anvee Interiors: layout, cabinetry, counters and lighting, planned with the rest of your home. See four real kitchens.',
    category: 'residential',
    hero: ['vriund-residences', 1666],
    lead: 'A kitchen is the most used room in the house and the hardest one to change later. We draw it to the way your family cooks, then match it to the rooms around it.',
    sections: [
      {
        h: 'Start with how you cook',
        p: 'Who cooks, how many people help, where the vegetables get cut and where the steel vessels live. Those answers decide the counter lengths, the drawers and the height of everything, long before anyone picks a colour.',
      },
      {
        h: 'Four kitchens, four directions',
        p: 'Hiya Horizon has grey-green base units under a patterned backsplash. The two Vriund homes went opposite ways: one in deep burgundy, the other in warm neutral tones that run into the dining corner. Aaranya 99 is compact, so a breakfast counter does the work of a table.',
      },
      {
        h: 'Light and storage',
        p: 'Lights under the wall units, tall storage at the ends, and appliances planned in from the first drawing, so nothing is left standing on the counter by accident.',
      },
    ],
    list: [
      'Layout and working heights',
      'Base, wall and tall units',
      'Counters and backsplashes',
      'Appliance planning',
      'Task and accent lighting',
    ],
    photos: [
      ['hiya-horizon', 2220],
      ['vriund-residences', 1682],
      ['aaranya-99', 2201],
    ],
    faqs: [
      {
        q: 'Do you design kitchens on their own?',
        a: 'The ones in the portfolio were all designed with the rest of the home, because a kitchen shares its floor, its light and often its counter with the next room. If you only need the kitchen, ask us about it.',
      },
    ],
  },
  {
    slug: 'office-interior-design-vadodara',
    name: 'Office interiors',
    short: 'Offices',
    menu: 'Receptions, workspaces, classrooms',
    title: 'Office interior designer in Vadodara',
    description:
      'Office interior design in Vadodara: receptions, workstations, meeting rooms and classrooms. See offices in Sayajigunj, Manjalpur and Race Course.',
    category: 'commercial',
    hero: ['ahmedabad-office', 2182],
    lead: 'People decide what they think of a business between the front door and the reception desk. We design that first minute, and then the desks, meeting rooms and classrooms where the work gets done.',
    sections: [
      {
        h: 'Four offices for one company',
        p: 'Our offices in Sayajigunj, Manjalpur, Race Course and Ahmedabad share a language: fluted reception desks, timber overhead, glass between rooms so daylight reaches the middle. Each one is planned for its own floor plate and its own team.',
      },
      {
        h: 'Classrooms and training rooms',
        p: 'In Manjalpur and Sayajigunj the offices include classrooms. Acoustic panels run in coloured bands along the walls, and the lighting is even from the front row to the back.',
      },
      {
        h: 'Drawn before it is ordered',
        p: 'Desks, storage, screens and power points are placed on the drawing first. By the time the furniture arrives, there is a place for all of it.',
      },
    ],
    list: [
      'Reception and waiting areas',
      'Workstation layouts',
      'Meeting rooms and cabins',
      'Classrooms and training rooms',
      'Acoustics, lighting and signage walls',
    ],
    photos: [
      ['racecourse-office', 2005],
      ['manjalpur-office', 2069],
      ['janmahal-sayajigunj-office', 2114],
    ],
    faqs: [
      {
        q: 'Do you design classrooms and coaching centres?',
        a: 'Yes. The Manjalpur and Sayajigunj projects both include classrooms alongside the office.',
      },
      {
        q: 'Can you handle the site work too?',
        a: 'Yes, as a turnkey project. Our team runs the site, manages the craftsmen and hands over a finished office.',
      },
    ],
  },
  {
    slug: 'restaurant-interior-design-vadodara',
    name: 'Restaurants and cafés',
    short: 'Restaurants',
    menu: 'Dining rooms guests remember',
    title: 'Restaurant interior designer in Vadodara',
    description:
      'Restaurant and café interior design in Vadodara by Anvee Interiors. See Krishnapark in Waghodia: turquoise seating, woven pendant lights and warm timber.',
    category: 'hospitality',
    hero: ['krishnapark-waghodia', 2169],
    lead: 'A dining room has two jobs: make guests want to stay, and let staff move. We plan the second one first, then use light, seating and material to do the first.',
    sections: [
      {
        h: 'Krishnapark, Waghodia',
        p: 'Turquoise seating, long banquettes and warm timber give the restaurant its identity. The woven pendant lamps throw a pattern of light and shadow across the whole ceiling.',
      },
      {
        h: 'Seating that earns its place',
        p: 'Banquettes along the wall seat more people than loose chairs and keep the aisles clear. The long tables suit the way families eat out here, which is together.',
      },
      {
        h: 'Light by the hour',
        p: 'Lunch and dinner need different rooms. Large windows do the work by day. In the evening, lower and warmer light makes a big room feel close.',
      },
    ],
    list: [
      'Seating plans and service routes',
      'Banquettes, tables and counters',
      'Feature lighting',
      'Wall finishes and planting',
      'Entrance and waiting areas',
    ],
    photos: [['krishnapark-waghodia', 2171]],
    faqs: [
      {
        q: 'Do you design cafés as well as restaurants?',
        a: 'Yes, along with other hospitality spaces. The thinking is the same in a smaller plan: where people wait, where they sit and what they see first.',
      },
    ],
  },
  {
    slug: 'turnkey-interiors-vadodara',
    name: 'Turnkey projects',
    short: 'Turnkey',
    menu: 'One team from drawing to handover',
    title: 'Turnkey interior contractor in Vadodara',
    description:
      'Turnkey interiors in Vadodara: one studio for design, procurement, site work and handover. Homes, offices and restaurants by Anvee Interiors.',
    category: null,
    hero: ['vriund-residences', 1759],
    lead: 'Design, buying, site work and handover, all from one studio. You approve the drawings and the budget. We deal with the carpenter, the electrician and the delivery that turns up a day early.',
    sections: [
      {
        h: 'One person to call',
        p: 'On most sites the designer, the contractor and the suppliers each have their own version of the plan. On a turnkey project there is one version, and it is ours to keep. When something changes, you hear about it once.',
      },
      {
        h: 'What happens on site',
        p: 'Our project team runs the site and manages the craftsmen: civil work, electrical, false ceiling, carpentry, polish and paint, in the order that keeps finished surfaces clean.',
      },
      {
        h: 'The last day',
        p: 'On handover day the furniture is in place, the lights are aimed, the curtains are hung and the space is styled. The first evening there should feel like you already live in it.',
      },
    ],
    list: [
      'Design and working drawings',
      'Procurement of materials and furniture',
      'Site supervision',
      'Managing craftsmen and trades',
      'Styling and handover',
    ],
    photos: [
      ['jayant-packing', 2199],
      ['hiya-horizon', 1456],
      ['studio', 2097],
    ],
    faqs: [
      {
        q: 'What does turnkey mean?',
        a: 'One team is responsible for design, procurement, site work and handover, so you deal with a single studio from the first drawing to the finished space.',
      },
      {
        q: 'When is the budget agreed?',
        a: 'At the start. We visit the site, understand the brief, and agree on the budget and timeline before design begins.',
      },
    ],
  },
  {
    slug: 'custom-furniture-vadodara',
    name: 'Custom furniture',
    short: 'Furniture',
    menu: 'Made for one room',
    title: 'Custom furniture in Vadodara',
    description:
      'Custom furniture in Vadodara, drawn for your room by Anvee Interiors and made by artisans: sofas, beds, dining tables, wardrobes and reception desks.',
    category: null,
    hero: ['vriund-residences', 1684],
    lead: 'Shop furniture is made to fit every room, which means it rarely fits yours. We draw pieces for the wall they stand against, and our network of artisans makes them.',
    sections: [
      {
        h: 'Drawn with the room',
        p: 'A dining table with a fluted edge that turns the corner at Vriund. Wardrobes with arched, patterned fronts at Auro Vivanta. A reception desk that curves so nobody meets a sharp corner on the way in. Each one was designed with the space around it.',
      },
      {
        h: 'Made here',
        p: 'The pieces in the portfolio combine timber, upholstery, metal and stone. Drawings and materials are settled with you first, and only then does anything get cut.',
      },
      {
        h: 'Built to be used',
        p: 'We look at how a piece will be cleaned, moved and sat on. Seat heights, drawer depths and edge details are set for the people who will use them.',
      },
    ],
    list: [
      'Sofas, daybeds and lounge seating',
      'Beds and headboard walls',
      'Dining tables and counters',
      'Wardrobes and storage walls',
      'Reception desks and office joinery',
    ],
    photos: [
      ['auro-vivanta', 2219],
      ['samriddhi-60-onyx', 1474],
      ['vriund-residences', 1844],
    ],
    faqs: [{ q: 'Who makes the furniture?', a: 'Our network of artisans, from drawings made for your room.' }],
  },
];

export const getService = (slug) => services.find((s) => s.slug === slug);
export const serviceForCategory = (category) => services.find((s) => s.category === category) ?? services[4];
