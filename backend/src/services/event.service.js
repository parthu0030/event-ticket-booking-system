import { prisma } from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { isForeignKeyError, isUniqueConstraintError } from '../utils/prismaErrors.js';
import { MAX_SEATS } from '../validators/event.validator.js';

const upcoming = () => ({ date: { gte: new Date() } });

function duplicateCodeError(error) {
  if (isUniqueConstraintError(error)) {
    return new ApiError(409, 'An event with this code already exists');
  }
  return error;
}

export function listEvents({ includePast = false } = {}) {
  return prisma.event.findMany({
    where: includePast ? {} : upcoming(),
    orderBy: { date: 'asc' },
  });
}

export function searchEvents({ q, category, city, from, to, minPriceInPaise, maxPriceInPaise }) {
  const filters = [upcoming()];

  if (q) {
    filters.push({
      OR: [
        { name: { contains: q } },
        { venue: { contains: q } },
        { category: { contains: q } },
        { city: { contains: q } },
      ],
    });
  }
  if (category) filters.push({ category });
  if (city) filters.push({ city });
  if (from) filters.push({ date: { gte: from } });
  if (to) filters.push({ date: { lte: to } });
  if (minPriceInPaise !== undefined) filters.push({ priceInPaise: { gte: minPriceInPaise } });
  if (maxPriceInPaise !== undefined) filters.push({ priceInPaise: { lte: maxPriceInPaise } });

  return prisma.event.findMany({ where: { AND: filters }, orderBy: { date: 'asc' } });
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
    throw new ApiError(404, 'Event not found');
  }

  return event;
}

export async function createEvent(data) {
  try {
    return await prisma.event.create({ data: { ...data, availableSeats: data.totalSeats } });
  } catch (error) {
    throw duplicateCodeError(error);
  }
}

export async function updateEvent(id, data) {
  await getEventById(id);

  try {
    return await prisma.event.update({ where: { id }, data });
  } catch (error) {
    throw duplicateCodeError(error);
  }
}

export async function deleteEvent(id) {
  await getEventById(id);

  try {
    await prisma.event.delete({ where: { id } });
  } catch (error) {
    // The bookings foreign key uses ON DELETE RESTRICT, so the database refuses.
    if (isForeignKeyError(error)) {
      throw new ApiError(409, 'This event has bookings and cannot be deleted');
    }
    throw error;
  }
}

export async function addSeats(id, seats) {
  await getEventById(id);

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
