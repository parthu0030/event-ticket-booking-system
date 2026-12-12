import { Link } from 'react-router';
import Container from '../components/layout/Container.jsx';
import usePageMeta from '../hooks/usePageMeta.js';
import { MAX_TICKETS_PER_BOOKING } from '../utils/events.js';
import { shorten } from '../utils/seo.js';

// Plain, accurate descriptions of how this project works. Gather is a demonstration
// booking platform: it takes no payments and has no support desk.
const PAGES = {
  about: {
    title: 'About Gather',
    // The document title already ends in "· Gather".
    metaTitle: 'About',
    sections: [
      {
        body: [
          'Gather is an event ticket booking platform for concerts, comedy, sport, workshops, technology meetups, art and food events.',
          'You can browse upcoming events, filter them by city, date, category and price, book tickets and cancel bookings before an event starts. Administrators publish events and manage their capacity.',
        ],
      },
      {
        heading: 'A demonstration project',
        body: [
          'Gather was built as a software engineering assessment. It does not sell real tickets and never collects payment details. Booking reserves seats in Gather’s own database only.',
        ],
      },
    ],
  },
  contact: {
    title: 'Contact',
    sections: [
      {
        body: [
          'Gather is a demonstration project and does not have a customer support team, phone line or office.',
          'Questions about the project itself can be raised with its maintainer through the repository it is published in.',
        ],
      },
      {
        heading: 'Questions about a booking',
        body: [
          'Everything about a booking is available under My bookings, including its booking ID, the venue address and the total. You can cancel an upcoming booking there yourself.',
        ],
      },
    ],
  },
  terms: {
    title: 'Terms of use',
    sections: [
      {
        heading: 'Bookings',
        body: [
          `Each booking is for one event and between 1 and ${MAX_TICKETS_PER_BOOKING} tickets, and is limited to the seats still available. A booking is confirmed only when Gather shows its booking ID.`,
          'Bookings close when an event starts. No payment is taken, and prices are shown in Indian rupees for information.',
        ],
      },
      {
        heading: 'Cancellations',
        body: [
          'You can cancel your own confirmed bookings until the event starts. Cancelled seats are released to other people straight away and the cancellation cannot be undone.',
        ],
      },
      {
        heading: 'Events',
        body: [
          'Event details are published by Gather administrators. An event that already has bookings cannot be deleted, so booking records are kept.',
        ],
      },
    ],
  },
  privacy: {
    title: 'Privacy',
    sections: [
      {
        heading: 'What Gather stores',
        body: [
          'Your name, your email address, a securely hashed version of your password (never the password itself) and the bookings you make.',
          'If you save Gather Match preferences, Gather also stores your interests, preferred city and budget to recommend events. Gather never asks for your location. Resetting your preferences deletes them.',
        ],
      },
      {
        heading: 'In your browser',
        body: [
          'Your sign-in token is kept in a cookie that Gather’s pages cannot read with scripts. Gather also saves two small items in your browser’s local storage: a note that you are signed in and your chosen city, so you stay signed in and see your city after a reload. Logging out removes the cookie and the sign-in note.',
        ],
      },
      {
        heading: 'Third parties',
        body: [
          'Gather has no advertising or analytics trackers. The Inter typeface is loaded from Google Fonts, and event photos may be loaded from the image hosts they are published on, such as Unsplash. Those services receive standard request information, such as your IP address, when your browser loads them.',
        ],
      },
    ],
  },
};

export default function InfoPage({ page }) {
  const { title, metaTitle, sections } = PAGES[page];
  usePageMeta({ title: metaTitle ?? title, description: shorten(sections[0].body.join(' ')) });

  return (
    <Container className="py-10 sm:py-14">
      <article className="max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        {sections.map((section, index) => (
          <section key={section.heading ?? index} className="mt-8">
            {section.heading && <h2 className="text-lg font-semibold">{section.heading}</h2>}
            {section.body.map((paragraph) => (
              <p key={paragraph} className="mt-3 text-base leading-relaxed text-neutral-600">
                {paragraph}
              </p>
            ))}
          </section>
        ))}
        <p className="mt-10 text-sm">
          <Link to="/events" className="font-medium underline underline-offset-4 hover:text-accent">
            Explore upcoming events
          </Link>
        </p>
      </article>
    </Container>
  );
}
