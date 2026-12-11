import { prisma } from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { isForeignKeyError, isRecordNotFoundError, isUniqueConstraintError } from '../utils/prismaErrors.js';
import { MAX_SEATS } from '../validators/event.validator.js';

// An event is past from the moment it starts: the same rule booking, cancellation and
// event creation use (`date <= now` is past).
const upcoming = () => ({ date: { gt: new Date() } });

const eventNotFound = () => new ApiError(404, 'Event not found');

// Writes go straight to the database instead of looking the event up first, so an event
// deleted in between is reported as missing (404) rather than as a server error.
function eventWriteError(error) {
  if (isRecordNotFoundError(error)) return eventNotFound();
  if (isUniqueConstraintError(error)) return new ApiError(409, 'An event with this code already exists');
  return error;
}

export function listEvents({ includePast = false } = {}) {
  return prisma.event.findMany({
    where: includePast ? {} : upcoming(),
    orderBy: { date: 'asc' },
  });
}

// Only what the sitemap needs: which upcoming events exist and when each last changed.
export function listSitemapEvents() {
  return prisma.event.findMany({
    where: upcoming(),
    select: { id: true, updatedAt: true },
    orderBy: { date: 'asc' },
  });
}

const SEARCHABLE_FIELDS = ['name', 'venue', 'category', 'city'];

// Prisma turns `contains` into SQLite `LIKE '%' || ? || '%'` with no ESCAPE clause, so a
// % or _ typed into the search box acts as a wildcard and the database returns too much.
// Every literal match is also a LIKE match, so re-checking the rows in code is enough.
function containsText(event, q) {
  const needle = q.toLowerCase();
  return SEARCHABLE_FIELDS.some((field) => event[field].toLowerCase().includes(needle));
}

export async function searchEvents({ q, category, city, from, to, minPriceInPaise, maxPriceInPaise }) {
  const filters = [upcoming()];

  if (q) {
    filters.push({ OR: SEARCHABLE_FIELDS.map((field) => ({ [field]: { contains: q } })) });
  }
  if (category) filters.push({ category });
  if (city) filters.push({ city });
  if (from) filters.push({ date: { gte: from } });
  if (to) filters.push({ date: { lte: to } });
  if (minPriceInPaise !== undefined) filters.push({ priceInPaise: { gte: minPriceInPaise } });
  if (maxPriceInPaise !== undefined) filters.push({ priceInPaise: { lte: maxPriceInPaise } });

  const events = await prisma.event.findMany({ where: { AND: filters }, orderBy: { date: 'asc' } });
  return q ? events.filter((event) => containsText(event, q)) : events;
}

export async function listCities() {
  const rows = await prisma.event.findMany({
    where: upcoming(),
    distinct: ['city'],
    select: { city: true },
    orderBy: { city: 'asc' },
  });
  return rows.map((row) => row.city);
}

export async function getEventById(id) {
  const event = await prisma.event.findUnique({ where: { id } });

  if (!event) {
    throw eventNotFound();
  }

  return event;
}

export async function createEvent(data) {
  try {
    return await prisma.event.create({ data: { ...data, availableSeats: data.totalSeats } });
  } catch (error) {
    throw eventWriteError(error);
  }
}

export async function updateEvent(id, data) {
  try {
    return await prisma.event.update({ where: { id }, data });
  } catch (error) {
    throw eventWriteError(error);
  }
}

export async function deleteEvent(id) {
  try {
    await prisma.event.delete({ where: { id } });
  } catch (error) {
    // The bookings foreign key uses ON DELETE RESTRICT, so the database refuses.
    if (isForeignKeyError(error)) {
      throw new ApiError(409, 'This event has bookings and cannot be deleted');
    }
    throw eventWriteError(error);
  }
}

export async function addSeats(id, seats) {
  // Both counts grow together, and only while the capacity stays within the limit that
  // creation enforces. The check is part of the update, so two admins adding seats at
  // the same moment cannot push it past the limit either.
  const { count } = await prisma.event.updateMany({
    where: { id, totalSeats: { lte: MAX_SEATS - seats } },
    data: {
      totalSeats: { increment: seats },
      availableSeats: { increment: seats },
    },
  });

  // Nothing changed: the event is over the limit, or was deleted in the meantime (404).
  const event = await getEventById(id);
  if (count === 0) {
    throw new ApiError(400, `Total seats cannot exceed ${MAX_SEATS} (this event has ${event.totalSeats})`);
  }
  return event;
}
