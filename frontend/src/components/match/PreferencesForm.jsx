import { RotateCcw } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import useCity from '../../hooks/useCity.js';
import useToast from '../../hooks/useToast.js';
import * as preferenceService from '../../services/preferenceService.js';
import { getCategoryIcon } from '../../utils/categories.js';
import { getErrorMessage, getFieldErrors } from '../../utils/errors.js';
import { pluralize } from '../../utils/format.js';
import {
  INTEREST_OPTIONS,
  cityOptions,
  formToPayload,
  preferencesToForm,
  toggleInterest,
  validatePreferencesForm,
} from '../../utils/gatherMatch.js';
import Alert from '../ui/Alert.jsx';
import Button from '../ui/Button.jsx';
import FieldMessage from '../ui/FieldMessage.jsx';
import FilterChip from '../ui/FilterChip.jsx';
import SelectField from '../ui/SelectField.jsx';
import TextField from '../ui/TextField.jsx';

// API field names (paise) mapped to this form's fields (rupees).
const API_FIELDS = {
  preferredCity: 'preferredCity',
  minBudgetInPaise: 'minBudget',
  maxBudgetInPaise: 'maxBudget',
  onlyWithinBudget: 'onlyWithinBudget',
};
const FIELD_ORDER = ['preferredCity', 'minBudget', 'maxBudget', 'onlyWithinBudget'];

function fromApiErrors(error) {
  const fieldErrors = {};
  for (const [field, message] of Object.entries(getFieldErrors(error))) {
    if (API_FIELDS[field]) fieldErrors[API_FIELDS[field]] = message;
  }
  return fieldErrors;
}

// Edits the signed-in user's Gather Match preferences. Every part is optional. `onSaved`
// receives the preferences the API stored (also after a reset); `onCancel` adds a secondary
// button (e.g. "Skip for now").
export default function PreferencesForm({ preferences, onSaved, onCancel, cancelLabel = 'Cancel' }) {
  const showToast = useToast();
  const { cities } = useCity();
  const baseId = useId();
  const ids = {
    interests: `${baseId}-interests`,
    preferredCity: `${baseId}-city`,
    minBudget: `${baseId}-min-budget`,
    maxBudget: `${baseId}-max-budget`,
    onlyWithinBudget: `${baseId}-only-within-budget`,
  };

  const [form, setForm] = useState(() => preferencesToForm(preferences));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [pending, setPending] = useState(null); // 'save' | 'reset'
  const pendingRef = useRef(false);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function showErrors(nextErrors) {
    setErrors(nextErrors);
    const first = FIELD_ORDER.find((field) => nextErrors[field]);
    if (first) document.getElementById(ids[first])?.focus();
    return Boolean(first);
  }

  async function run(action, request, successTitle) {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending(action);
    setFormError(null);
    try {
      const saved = await request();
      showToast({ title: successTitle, description: 'Your Gather Match recommendations are updated.' });
      setForm(preferencesToForm(saved));
      onSaved(saved);
    } catch (requestError) {
      const fieldErrors = fromApiErrors(requestError);
      if (!showErrors(fieldErrors)) setFormError(getErrorMessage(requestError));
    } finally {
      pendingRef.current = false;
      setPending(null);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (showErrors(validatePreferencesForm(form))) return;
    run('save', () => preferenceService.savePreferences(formToPayload(form)), 'Preferences saved');
  }

  function handleReset() {
    run('reset', () => preferenceService.resetPreferences(), 'Preferences reset');
  }

  const busy = pending !== null;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-7">
      {formError && <Alert title="We couldn’t save your preferences">{formError}</Alert>}

      <fieldset aria-describedby={`${ids.interests}-hint`}>
        <legend className="text-sm font-semibold">What do you love?</legend>
        <p id={`${ids.interests}-hint`} className="mt-1 text-sm text-muted">
          Pick as many as you like. {form.interests.length > 0 && <span>{pluralize(form.interests.length, 'interest')} selected.</span>}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {INTEREST_OPTIONS.map((name) => (
            <FilterChip
              key={name}
              icon={getCategoryIcon(name)}
              selected={form.interests.includes(name)}
              onClick={() => update('interests', toggleInterest(form.interests, name))}
            >
              {name}
            </FilterChip>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-5 md:grid-cols-3">
        <SelectField
          id={ids.preferredCity}
          label="Preferred city"
          value={form.preferredCity}
          onChange={(event) => update('preferredCity', event.target.value)}
          error={errors.preferredCity}
          hint="Chosen from a list. Gather never asks for your location."
        >
          <option value="">Any city</option>
          {cityOptions(cities, form.preferredCity).map((city) => (
            <option key={city} value={city}>
              {city}
            </option>
          ))}
        </SelectField>
        <TextField
          id={ids.minBudget}
          label="Minimum budget (₹)"
          inputMode="numeric"
          autoComplete="off"
          placeholder="No minimum"
          value={form.minBudget}
          onChange={(event) => update('minBudget', event.target.value)}
          error={errors.minBudget}
        />
        <TextField
          id={ids.maxBudget}
          label="Maximum budget (₹)"
          inputMode="numeric"
          autoComplete="off"
          placeholder="No maximum"
          value={form.maxBudget}
          onChange={(event) => update('maxBudget', event.target.value)}
          error={errors.maxBudget}
        />
      </div>

      <div>
        <div className="flex items-start gap-3">
          <input
            id={ids.onlyWithinBudget}
            type="checkbox"
            checked={form.onlyWithinBudget}
            onChange={(event) => update('onlyWithinBudget', event.target.checked)}
            aria-invalid={errors.onlyWithinBudget ? true : undefined}
            aria-describedby={errors.onlyWithinBudget ? `${ids.onlyWithinBudget}-error` : `${ids.onlyWithinBudget}-hint`}
            className="mt-0.5 size-4 shrink-0 accent-ink"
          />
          <label htmlFor={ids.onlyWithinBudget} className="text-sm font-medium">
            Only show events within my budget
          </label>
        </div>
        <div className="pl-7">
          <FieldMessage
            id={ids.onlyWithinBudget}
            error={errors.onlyWithinBudget}
            hint="Otherwise, events outside your budget can still appear, with a lower score."
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
        <Button type="submit" loading={pending === 'save'} disabled={busy}>
          {pending === 'save' ? 'Saving…' : 'Save preferences'}
        </Button>
        {onCancel && (
          <Button variant="secondary" onClick={onCancel} disabled={busy}>
            {cancelLabel}
          </Button>
        )}
        {preferences?.saved && (
          <Button variant="ghost" onClick={handleReset} loading={pending === 'reset'} disabled={busy} className="sm:ml-auto">
            {pending !== 'reset' && <RotateCcw aria-hidden="true" className="size-4" />}
            {pending === 'reset' ? 'Resetting…' : 'Reset preferences'}
          </Button>
        )}
      </div>
    </form>
  );
}
