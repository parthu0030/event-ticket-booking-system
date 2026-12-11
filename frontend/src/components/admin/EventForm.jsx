import { useState } from 'react';
import useCity from '../../hooks/useCity.js';
import { CATEGORY_NAMES } from '../../utils/categories.js';
import { getErrorMessage, getFieldErrors } from '../../utils/errors.js';
import EventImage from '../events/EventImage.jsx';
import Alert from '../ui/Alert.jsx';
import Button from '../ui/Button.jsx';
import SelectField from '../ui/SelectField.jsx';
import TextareaField from '../ui/TextareaField.jsx';
import TextField from '../ui/TextField.jsx';
import {
  changedFields,
  EMPTY_EVENT_VALUES,
  mapServerField,
  MAX_PRICE_IN_RUPEES,
  MAX_SEATS,
  suggestCode,
  toEventPayload,
  toFormValues,
  validateEventValues,
} from './eventFormModel.js';

function FormSection({ title, description, children }) {
  return (
    <section className="grid gap-6 border-t border-line py-8 first:border-t-0 first:pt-0 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-10">
      <div>
        <h2 className="text-base font-semibold">{title}</h2>
        {description && <p className="mt-1 text-sm leading-relaxed text-muted">{description}</p>}
      </div>
      <div className="grid gap-5 sm:grid-cols-2">{children}</div>
    </section>
  );
}

// Create mode (no `event`) sends every field; edit mode sends only what changed.
// `onSubmit(payload)` performs the request; errors it throws are shown on the form.
export default function EventForm({ event, onSubmit, onCancel, submitLabel }) {
  const isEdit = Boolean(event);
  const [initialValues] = useState(() => (event ? toFormValues(event) : EMPTY_EVENT_VALUES));
  const [values, setValues] = useState(initialValues);
  const [codeEdited, setCodeEdited] = useState(isEdit);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { cities } = useCity();

  function update(field, value) {
    setValues((current) => {
      const next = { ...current, [field]: value };
      if (field === 'name' && !codeEdited) next.code = suggestCode(value);
      return next;
    });
    setErrors((current) => ({ ...current, [field]: undefined, ...(field === 'name' && !codeEdited ? { code: undefined } : {}) }));
    setNotice(null);
  }

  const bind = (field) => ({
    id: `event-${field}`,
    name: field,
    value: values[field],
    error: errors[field],
    onChange: (changeEvent) => update(field, changeEvent.target.value),
  });

  async function handleSubmit(submitEvent) {
    submitEvent.preventDefault();
    setFormError(null);
    setNotice(null);

    const nextErrors = validateEventValues(values, { initialValues: isEdit ? initialValues : undefined, includeSeats: !isEdit });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setFormError('Please fix the highlighted fields.');
      document.getElementById(`event-${Object.keys(nextErrors)[0]}`)?.focus();
      return;
    }

    const payload = isEdit ? changedFields(values, initialValues) : toEventPayload(values, { includeSeats: true });
    if (Object.keys(payload).length === 0) {
      setNotice('There are no changes to save.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(payload);
    } catch (requestError) {
      const serverErrors = Object.fromEntries(
        Object.entries(getFieldErrors(requestError)).map(([field, message]) => [mapServerField(field), message]),
      );
      setErrors(serverErrors);
      setFormError(getErrorMessage(requestError));
      setIsSubmitting(false);
    }
  }

  const imagePreview = values.imageUrl.trim() && !errors.imageUrl ? values.imageUrl.trim() : null;

  return (
    <form onSubmit={handleSubmit} noValidate className="rounded-2xl border border-line bg-white p-5 sm:p-8">
      <FormSection title="Basics" description="What the event is and who is running it.">
        <TextField {...bind('name')} label="Event name" maxLength={120} className="sm:col-span-2" autoFocus={!isEdit} />
        <TextField
          {...bind('code')}
          label="Event code"
          hint={errors.code ? undefined : 'A unique reference, e.g. NEON-TIDES-2027'}
          maxLength={30}
          inputClassName="font-mono uppercase"
          onChange={(changeEvent) => {
            setCodeEdited(true);
            update('code', changeEvent.target.value.toUpperCase());
          }}
        />
        <SelectField {...bind('category')} label="Category">
          <option value="" disabled>
            Choose a category
          </option>
          {CATEGORY_NAMES.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </SelectField>
        <TextField {...bind('organizer')} label="Organizer" maxLength={120} className="sm:col-span-2" />
        <TextareaField {...bind('description')} label="Description" rows={6} maxLength={5000} className="sm:col-span-2" />
      </FormSection>

      <FormSection title="Date and venue" description="Times are in your local time zone.">
        <TextField {...bind('date')} label="Date and time" type="datetime-local" />
        <TextField {...bind('city')} label="City" maxLength={60} list="event-city-options" autoComplete="off" />
        <datalist id="event-city-options">
          {cities.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
        <TextField {...bind('venue')} label="Venue" maxLength={120} className="sm:col-span-2" />
        <TextField {...bind('address')} label="Full address" maxLength={250} className="sm:col-span-2" />
      </FormSection>

      <FormSection title="Tickets" description="One ticket type per event. Set the price to 0 for a free event.">
        <TextField
          {...bind('price')}
          label="Price per ticket (₹)"
          type="number"
          inputMode="decimal"
          min={0}
          max={MAX_PRICE_IN_RUPEES}
          step="0.01"
        />
        {isEdit ? (
          <div>
            <p className="mb-1.5 text-sm font-medium">Capacity</p>
            <p className="flex h-11 items-center rounded-lg border border-line bg-subtle px-3.5 text-sm text-muted">
              {event.availableSeats.toLocaleString('en-IN')} of {event.totalSeats.toLocaleString('en-IN')} seats available
            </p>
            <p className="mt-1.5 text-sm text-muted">Use “Add seats” on the events list to increase capacity.</p>
          </div>
        ) : (
          <TextField
            {...bind('totalSeats')}
            label="Total seats"
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_SEATS}
            step={1}
          />
        )}
      </FormSection>

      <FormSection title="Presentation" description="Shown on event cards and the event page.">
        <div className="sm:col-span-2">
          <TextField
            {...bind('imageUrl')}
            label="Cover image URL (optional)"
            type="url"
            placeholder="https://…"
            hint={errors.imageUrl ? undefined : 'Landscape photos work best. Without one, a category icon is shown.'}
          />
          {imagePreview && (
            <EventImage
              src={imagePreview}
              alt="Cover image preview"
              category={values.category}
              width={800}
              className="mt-3 aspect-[16/9] w-full max-w-md rounded-xl border border-line"
            />
          )}
        </div>
        <label className="flex cursor-pointer items-start gap-3 sm:col-span-2">
          <input
            type="checkbox"
            checked={values.isFeatured}
            onChange={(changeEvent) => update('isFeatured', changeEvent.target.checked)}
            className="mt-0.5 size-4 accent-ink"
          />
          <span className="text-sm">
            <span className="font-medium">Feature on the homepage</span>
            <span className="block text-muted">Featured events appear in the homepage carousel.</span>
          </span>
        </label>
      </FormSection>

      {formError && <Alert className="mb-5">{formError}</Alert>}
      {notice && (
        <Alert tone="info" className="mb-5">
          {notice}
        </Alert>
      )}
      <div className="flex flex-col-reverse gap-2 border-t border-line pt-6 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" loading={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
