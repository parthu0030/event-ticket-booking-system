import * as eventService from '../services/event.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function listEvents(req, res) {
  const events = await eventService.listEvents(req.validated.query);
  sendSuccess(res, { message: 'Events retrieved', data: events });
}

export async function searchEvents(req, res) {
  const events = await eventService.searchEvents(req.validated.query);
  sendSuccess(res, { message: 'Events retrieved', data: events });
}

export async function listCities(req, res) {
  const cities = await eventService.listCities();
  sendSuccess(res, { message: 'Cities retrieved', data: cities });
}

export async function getEvent(req, res) {
  const event = await eventService.getEventById(req.params.id);
  sendSuccess(res, { message: 'Event retrieved', data: event });
}

export async function createEvent(req, res) {
  const event = await eventService.createEvent(req.validated.body);
  sendSuccess(res, { statusCode: 201, message: 'Event created', data: event });
}

export async function updateEvent(req, res) {
  const event = await eventService.updateEvent(req.params.id, req.validated.body);
  sendSuccess(res, { message: 'Event updated', data: event });
}

export async function deleteEvent(req, res) {
  await eventService.deleteEvent(req.params.id);
  sendSuccess(res, { message: 'Event deleted', data: null });
}

export async function addSeats(req, res) {
  const event = await eventService.addSeats(req.params.id, req.validated.body.seats);
  sendSuccess(res, { message: 'Seats added', data: event });
}
