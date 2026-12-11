// Run by tests/persistence.test.js in a separate Node process: opens the database with a
// brand-new Prisma client and prints one booking with its user and event as JSON.
import { prisma } from '../../src/config/database.js';

const bookingId = process.argv[2];

try {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { user: true, event: true },
  });
  process.stdout.write(JSON.stringify(booking));
} finally {
  await prisma.$disconnect();
}
