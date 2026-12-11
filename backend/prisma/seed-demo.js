// OPTIONAL DEMO DATA. Never runs automatically.
// Adds sample events so the interface can be explored locally. Every event name,
// organizer and venue is fictional, and every code starts with "DEMO-".
// Dates are relative to the day the script runs. Re-running refreshes the event
// details and dates but never touches seat counts, so existing bookings stay valid.
// Photos are hot-linked from Unsplash (https://unsplash.com/license).
// Usage: npm run db:seed:demo
import { prisma } from '../src/config/database.js';

const photo = (id) => `https://images.unsplash.com/photo-${id}?w=1600&q=80&auto=format&fit=crop`;

function daysFromToday(days, hours, minutes = 0) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hours, minutes, 0, 0);
  return date;
}

const rupees = (amount) => amount * 100;

const demoEvents = [
  {
    code: 'DEMO-NEON-TIDES',
    name: 'Neon Tides: An Indie Night',
    category: 'Music',
    organizer: 'Low Light Collective',
    venue: 'Tidewater Hall',
    address: 'Gate 3, Seaface Arts Quarter, Worli',
    city: 'Mumbai',
    date: daysFromToday(6, 20),
    priceInPaise: rupees(899),
    totalSeats: 300,
    imageUrl: photo('1470229722913-7c0e2dbbafd3'),
    isFeatured: true,
    description:
      'Four rising indie acts, one long night by the sea. Neon Tides brings together dream-pop, alt-rock and electronic sets with a full light show. Doors open an hour before the first set.',
  },
  {
    code: 'DEMO-MONSOON-FREQ',
    name: 'Monsoon Frequencies Festival',
    category: 'Music',
    organizer: 'Frequency Works',
    venue: 'Rainfield Grounds',
    address: 'Outer Ring Road, Bellandur',
    city: 'Bengaluru',
    date: daysFromToday(20, 16),
    priceInPaise: rupees(1999),
    totalSeats: 1500,
    imageUrl: photo('1514525253161-7a46d19cd819'),
    isFeatured: true,
    description:
      'An open-air electronic music festival across two stages, running from late afternoon into the night. Expect long sets, big visuals and food stalls between the stages.',
  },
  {
    code: 'DEMO-UNPLUGGED',
    name: 'Unplugged Sundays',
    category: 'Music',
    organizer: 'Quiet Room Sessions',
    venue: 'The Courtyard on Garden Lane',
    address: '14 Garden Lane, Lodhi Colony',
    city: 'New Delhi',
    date: daysFromToday(9, 18, 30),
    priceInPaise: rupees(599),
    totalSeats: 120,
    imageUrl: photo('1493225457124-a3eb161ffa5f'),
    description:
      'Intimate acoustic performances from singer-songwriters in an open courtyard. Seating is first come, first served, so arrive early for the best spots.',
  },
  {
    code: 'DEMO-OPEN-MIC',
    name: 'Open Mic Mayhem',
    category: 'Comedy',
    organizer: 'Riverside Comedy Club',
    venue: 'The Laugh Loft',
    address: '2nd Floor, Riverside Arcade, Navrangpura',
    city: 'Ahmedabad',
    date: daysFromToday(4, 20, 30),
    priceInPaise: rupees(399),
    totalSeats: 150,
    imageUrl: photo('1516280440614-37939bbacd81'),
    description:
      'Ten comics, five minutes each, no safety net. A fast-paced open mic featuring new voices from the city’s stand-up scene, hosted by a resident MC.',
  },
  {
    code: 'DEMO-LATE-SHOW',
    name: 'Laugh Out Loud: The Late Show',
    category: 'Comedy',
    organizer: 'Second Laugh Productions',
    venue: 'Punchline House',
    address: 'Lane 5, Hill Road, Bandra West',
    city: 'Mumbai',
    date: daysFromToday(12, 21),
    priceInPaise: rupees(699),
    totalSeats: 200,
    imageUrl: photo('1527224857830-43a7acc85260'),
    description:
      'A late-night line-up of headline comedians trying out new material. Recommended for audiences aged 18 and above.',
  },
  {
    code: 'DEMO-IMPROV',
    name: 'Sketch & Improv Night',
    category: 'Comedy',
    organizer: 'Blue Door Players',
    venue: 'Blue Door Studio',
    address: '100 Feet Road, Indiranagar',
    city: 'Bengaluru',
    date: daysFromToday(15, 19, 30),
    priceInPaise: rupees(499),
    totalSeats: 90,
    imageUrl: photo('1585699324551-f6c309eedeca'),
    description:
      'Short sketches followed by fully improvised scenes built from audience suggestions. No two shows are ever the same.',
  },
  {
    code: 'DEMO-T20-FINALS',
    name: 'Twilight T20: Club Finals',
    category: 'Sports',
    organizer: 'City Cricket Association',
    venue: 'Riverside Cricket Ground',
    address: 'Riverfront Road, Usmanpura',
    city: 'Ahmedabad',
    date: daysFromToday(10, 18),
    priceInPaise: rupees(299),
    totalSeats: 2000,
    imageUrl: photo('1540747913346-19e32dc3e97e'),
    description:
      'The two best club sides of the season meet under lights for the T20 title. Gates open 90 minutes before the first ball.',
  },
  {
    code: 'DEMO-SUNRISE-10K',
    name: 'Sunrise 10K Run',
    category: 'Sports',
    organizer: 'Stride Run Club',
    venue: 'Seafront Promenade Start Line',
    address: 'North End, Seafront Promenade, Marine Lines',
    city: 'Mumbai',
    date: daysFromToday(25, 6),
    priceInPaise: rupees(1200),
    totalSeats: 800,
    imageUrl: photo('1461896836934-ffe607ba8211'),
    description:
      'A timed 10K along the seafront as the city wakes up. Every ticket includes a race bib, timing chip, finisher medal and breakfast at the finish line.',
  },
  {
    code: 'DEMO-FIVE-A-SIDE',
    name: 'Five-a-Side Football Night',
    category: 'Sports',
    organizer: 'Kickabout League',
    venue: 'Turf 7 Arena',
    address: 'Sector 2, HSR Layout',
    city: 'Bengaluru',
    date: daysFromToday(7, 19),
    priceInPaise: rupees(249),
    totalSeats: 60,
    imageUrl: photo('1574629810360-7efbbe195018'),
    description:
      'Join a team on the night for three rounds of five-a-side football on floodlit turf. All skill levels welcome; bibs and balls provided.',
  },
  {
    code: 'DEMO-LETTERING',
    name: 'Hand-Lettering & Paint Workshop',
    category: 'Workshops',
    organizer: 'Studio Ink & Brush',
    venue: 'Studio Ink & Brush',
    address: '7 Pritam Nagar, Ellisbridge',
    city: 'Ahmedabad',
    date: daysFromToday(5, 11),
    priceInPaise: rupees(1499),
    totalSeats: 25,
    imageUrl: photo('1513364776144-60967b0f800f'),
    description:
      'A three-hour beginner workshop covering brush lettering basics and simple watercolour backgrounds. All materials are included and you take your work home.',
  },
  {
    code: 'DEMO-JOURNAL',
    name: 'Make Your Own Journal',
    category: 'Workshops',
    organizer: 'Paper Trail Crafts',
    venue: 'The Craft Room',
    address: '22 Market Lane, Hauz Khas Village',
    city: 'New Delhi',
    date: daysFromToday(8, 15),
    priceInPaise: rupees(999),
    totalSeats: 20,
    imageUrl: photo('1452860606245-08befc0ff44b'),
    description:
      'Learn simple bookbinding techniques and leave with a hand-stitched journal of your own. Suitable for complete beginners.',
  },
  {
    code: 'DEMO-AI-DEV-DAY',
    name: 'Build with AI: Developer Day',
    category: 'Technology',
    organizer: 'Commons Developer Network',
    venue: 'Silicon Commons Auditorium',
    address: 'Tower B, Tech Park Road, Whitefield',
    city: 'Bengaluru',
    date: daysFromToday(18, 9, 30),
    priceInPaise: rupees(2499),
    totalSeats: 400,
    imageUrl: photo('1540575467063-178a50c2df87'),
    isFeatured: true,
    description:
      'A full day of talks and hands-on sessions on building products with AI: practical architecture, evaluation, cost control and shipping to production. Lunch is included.',
  },
  {
    code: 'DEMO-PRODUCT-MEETUP',
    name: 'Product Meetup: Designing for India',
    category: 'Technology',
    organizer: 'Product Circle Mumbai',
    venue: 'The Loft at Mill Compound',
    address: 'Unit 4, Old Mill Compound, Lower Parel',
    city: 'Mumbai',
    date: daysFromToday(3, 18, 30),
    priceInPaise: 0,
    totalSeats: 80,
    imageUrl: photo('1515187029135-18ee286d815b'),
    description:
      'An evening of short talks from product designers and managers on building for multilingual, mobile-first users. Free to attend; registration required.',
  },
  {
    code: 'DEMO-COLOUR-FIELD',
    name: 'Colour Field: Contemporary Abstracts',
    category: 'Art & Culture',
    organizer: 'Gallery Twelve',
    venue: 'Gallery Twelve',
    address: '12 Gallery Row, Mandi House',
    city: 'New Delhi',
    date: daysFromToday(11, 11),
    priceInPaise: rupees(200),
    totalSeats: 300,
    imageUrl: photo('1460661419201-fd4cecdf8a8b'),
    description:
      'An exhibition of large-format abstract works by emerging painters. Your ticket includes a guided walkthrough at noon.',
  },
  {
    code: 'DEMO-CURTAIN-CALL',
    name: 'Curtain Call: An Evening of Short Plays',
    category: 'Art & Culture',
    organizer: 'Proscenium Repertory',
    venue: 'The Little Theatre',
    address: '3 Theatre Lane, Fort',
    city: 'Mumbai',
    date: daysFromToday(14, 19, 30),
    priceInPaise: rupees(799),
    totalSeats: 180,
    imageUrl: photo('1503095396549-807759245b35'),
    isFeatured: true,
    description:
      'Four original one-act plays performed back to back, from quiet drama to farce. Running time is about two hours with one interval.',
  },
  {
    code: 'DEMO-CHEFS-TABLE',
    name: 'Coastal Kitchen: Chef’s Table',
    category: 'Food & Lifestyle',
    organizer: 'Saltwater Supper Club',
    venue: 'Saltwater Kitchen',
    address: '9 Harbour View Road, Colaba',
    city: 'Mumbai',
    date: daysFromToday(16, 20),
    priceInPaise: rupees(3499),
    totalSeats: 24,
    imageUrl: photo('1414235077428-338989a2e8c0'),
    description:
      'A seven-course tasting menu celebrating coastal ingredients, served at a single shared table with the chef explaining each course.',
  },
  {
    code: 'DEMO-GRILL-MARKET',
    name: 'Weekend Grill Market',
    category: 'Food & Lifestyle',
    organizer: 'Open Fire Markets',
    venue: 'Riverfront Event Lawns',
    address: 'Riverfront West, Paldi',
    city: 'Ahmedabad',
    date: daysFromToday(6, 17),
    priceInPaise: rupees(149),
    totalSeats: 600,
    imageUrl: photo('1555939594-58d7cb561ad1'),
    description:
      'Twenty food stalls, live-fire cooking and acoustic music on the lawns. Entry includes one tasting token; food is paid for at the stalls.',
  },
  {
    code: 'DEMO-COFFEE-CRAWL',
    name: 'Slow Mornings: Café Crawl',
    category: 'Food & Lifestyle',
    organizer: 'Brew Walks',
    venue: 'Meeting point: Corner House Café',
    address: '12th Main Road, Indiranagar',
    city: 'Bengaluru',
    date: daysFromToday(9, 9),
    priceInPaise: rupees(899),
    totalSeats: 30,
    imageUrl: photo('1533777857889-4be7c70b33f7'),
    description:
      'A guided morning walk through four independent cafés, with a tasting at each stop and a short talk on how the beans are sourced.',
  },
  {
    // A past event, so the interface can show how past events behave.
    code: 'DEMO-WINTER-JAZZ',
    name: 'Winter Jazz Evening',
    category: 'Music',
    organizer: 'Blue Note Society of Delhi',
    venue: 'The Courtyard on Garden Lane',
    address: '14 Garden Lane, Lodhi Colony',
    city: 'New Delhi',
    date: daysFromToday(-5, 19),
    priceInPaise: rupees(999),
    totalSeats: 150,
    imageUrl: photo('1459749411175-04bf5292ceea'),
    description:
      'A quartet and a big band share the stage for an evening of standards and new arrangements.',
  },
];

try {
  for (const { totalSeats, ...details } of demoEvents) {
    await prisma.event.upsert({
      where: { code: details.code },
      create: { ...details, totalSeats, availableSeats: totalSeats },
      update: details,
    });
  }
  console.log(`Demo data: upserted ${demoEvents.length} events (codes start with DEMO-).`);
} finally {
  await prisma.$disconnect();
}
