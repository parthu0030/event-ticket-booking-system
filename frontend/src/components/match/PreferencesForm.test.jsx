import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CityContext } from '../../context/cityContext.js';
import { ToastContext } from '../../context/toastContext.js';
import * as preferenceService from '../../services/preferenceService.js';
import PreferencesForm from './PreferencesForm.jsx';

// Managing Gather Match preferences, with the API service mocked: no request leaves the
// test. The API validates and stores preferences (backend/tests/preferences.test.js);
// these tests cover what the form sends, shows and reports back.
vi.mock('../../services/preferenceService.js', () => ({
  savePreferences: vi.fn(),
  resetPreferences: vi.fn(),
}));

const EMPTY = {
  interests: [],
  preferredCity: null,
  minBudgetInPaise: null,
  maxBudgetInPaise: null,
  onlyWithinBudget: false,
  saved: false,
};
const CITIES = ['Mumbai', 'Pune'];

function renderForm({ preferences = EMPTY, onCancel } = {}) {
  const showToast = vi.fn();
  const onSaved = vi.fn();
  const city = { city: '', setCity: vi.fn(), cities: CITIES, citiesStatus: 'ready', refreshCities: vi.fn() };
  render(
    <ToastContext.Provider value={{ showToast }}>
      <CityContext.Provider value={city}>
        <PreferencesForm preferences={preferences} onSaved={onSaved} onCancel={onCancel} cancelLabel="Skip for now" />
      </CityContext.Provider>
    </ToastContext.Provider>,
  );
  return { showToast, onSaved };
}

const field = (label) => screen.getByLabelText(label);
const type = (label, value) => fireEvent.change(field(label), { target: { value } });
const interest = (name) => screen.getByRole('button', { name });
// The text a field points to with aria-describedby: its error, or its hint.
const description = (element) =>
  element
    .getAttribute('aria-describedby')
    .split(' ')
    .map((id) => document.getElementById(id)?.textContent ?? '')
    .join(' ');

beforeEach(() => {
  vi.mocked(preferenceService.savePreferences).mockReset();
  vi.mocked(preferenceService.resetPreferences).mockReset();
});

describe('PreferencesForm', () => {
  it('saves interests, city and budget in the API’s format (paise) and reports what was stored', async () => {
    const stored = {
      interests: ['Music', 'Comedy'],
      preferredCity: 'Pune',
      minBudgetInPaise: 50_000,
      maxBudgetInPaise: 200_000,
      onlyWithinBudget: true,
      saved: true,
    };
    vi.mocked(preferenceService.savePreferences).mockResolvedValue(stored);
    const { showToast, onSaved } = renderForm();

    fireEvent.click(interest('Music'));
    fireEvent.click(interest('Comedy'));
    fireEvent.change(field('Preferred city'), { target: { value: 'Pune' } });
    type('Minimum budget (₹)', '500');
    type('Maximum budget (₹)', '2000');
    fireEvent.click(field('Only show events within my budget'));
    fireEvent.click(screen.getByRole('button', { name: 'Save preferences' }));

    await waitFor(() => expect(onSaved).toHaveBeenCalledExactlyOnceWith(stored));
    expect(preferenceService.savePreferences).toHaveBeenCalledExactlyOnceWith({
      interests: ['Music', 'Comedy'],
      preferredCity: 'Pune',
      minBudgetInPaise: 50_000,
      maxBudgetInPaise: 200_000,
      onlyWithinBudget: true,
    });
    expect(showToast).toHaveBeenCalledWith(expect.objectContaining({ title: 'Preferences saved' }));
  });

  it('shows saved preferences, with budgets in rupees and 0 kept as a real minimum', () => {
    renderForm({
      preferences: { ...EMPTY, interests: ['Sports'], preferredCity: 'Mumbai', minBudgetInPaise: 0, maxBudgetInPaise: 150_000, saved: true },
    });

    expect(interest('Sports').getAttribute('aria-pressed')).toBe('true');
    expect(interest('Music').getAttribute('aria-pressed')).toBe('false');
    expect(field('Preferred city').value).toBe('Mumbai');
    expect(field('Minimum budget (₹)').value).toBe('0');
    expect(field('Maximum budget (₹)').value).toBe('1500');
  });

  it('shows a mistake next to its field, moves focus there and sends nothing', () => {
    renderForm();

    type('Minimum budget (₹)', '3000');
    type('Maximum budget (₹)', '1000');
    fireEvent.click(screen.getByRole('button', { name: 'Save preferences' }));

    const max = field('Maximum budget (₹)');
    expect(max.getAttribute('aria-invalid')).toBe('true');
    expect(description(max)).toContain('Maximum must be at least the minimum');
    expect(document.activeElement).toBe(max);
    expect(preferenceService.savePreferences).not.toHaveBeenCalled();
  });

  it('asks for a budget before "only within my budget" can be saved', () => {
    renderForm();

    fireEvent.click(field('Only show events within my budget'));
    fireEvent.click(screen.getByRole('button', { name: 'Save preferences' }));

    expect(description(field('Only show events within my budget'))).toContain('Set a minimum or maximum budget first');
    expect(preferenceService.savePreferences).not.toHaveBeenCalled();
  });

  it('puts the API’s validation errors on the matching field', async () => {
    vi.mocked(preferenceService.savePreferences).mockRejectedValue({
      response: {
        status: 400,
        data: { success: false, message: 'Validation failed', errors: [{ field: 'maxBudgetInPaise', message: 'Rejected by the API' }] },
      },
    });
    const { onSaved } = renderForm();

    type('Maximum budget (₹)', '2000');
    fireEvent.click(screen.getByRole('button', { name: 'Save preferences' }));

    await waitFor(() => expect(description(field('Maximum budget (₹)'))).toContain('Rejected by the API'));
    expect(onSaved).not.toHaveBeenCalled();
  });

  it('explains when saving fails for another reason', async () => {
    vi.mocked(preferenceService.savePreferences).mockRejectedValue({
      response: { status: 503, data: { success: false, message: 'The database is temporarily unavailable. Please try again.' } },
    });
    const { onSaved } = renderForm();

    fireEvent.click(interest('Music'));
    fireEvent.click(screen.getByRole('button', { name: 'Save preferences' }));

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('We couldn’t save your preferences');
    expect(alert.textContent).toContain('The database is temporarily unavailable. Please try again.');
    expect(onSaved).not.toHaveBeenCalled();
  });

  it('resets saved preferences and clears the form', async () => {
    vi.mocked(preferenceService.resetPreferences).mockResolvedValue(EMPTY);
    const { showToast, onSaved } = renderForm({ preferences: { ...EMPTY, interests: ['Music'], saved: true } });

    fireEvent.click(screen.getByRole('button', { name: 'Reset preferences' }));

    await waitFor(() => expect(onSaved).toHaveBeenCalledExactlyOnceWith(EMPTY));
    expect(preferenceService.resetPreferences).toHaveBeenCalledOnce();
    expect(interest('Music').getAttribute('aria-pressed')).toBe('false');
    expect(showToast).toHaveBeenCalledWith(expect.objectContaining({ title: 'Preferences reset' }));
  });

  it('offers reset only once preferences have been saved', () => {
    renderForm();
    expect(screen.queryByRole('button', { name: 'Reset preferences' })).toBeNull();
  });

  it('lets a new user skip the form', () => {
    const onCancel = vi.fn();
    renderForm({ onCancel });

    fireEvent.click(screen.getByRole('button', { name: 'Skip for now' }));

    expect(onCancel).toHaveBeenCalledOnce();
    expect(preferenceService.savePreferences).not.toHaveBeenCalled();
  });
});
