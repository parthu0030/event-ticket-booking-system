import { useCallback, useEffect, useMemo, useState } from 'react';
import * as eventService from '../services/eventService.js';
import { CityContext } from './cityContext.js';

const STORAGE_KEY = 'gather.city';

// The selected city ('' means all cities) filters the homepage and Explore page.
export default function CityProvider({ children }) {
  const [city, setCityState] = useState(() => localStorage.getItem(STORAGE_KEY) ?? '');
  const [cityList, setCityList] = useState({ cities: [], status: 'loading' });

  const refreshCities = useCallback(async () => {
    try {
      setCityList({ cities: await eventService.listCities(), status: 'ready' });
    } catch {
      // The selector still offers "All cities" if the list cannot be loaded.
      setCityList((current) => ({ ...current, status: 'error' }));
    }
  }, []);

  useEffect(() => {
    let active = true;
    eventService
      .listCities()
      .then((cities) => {
        if (active) setCityList({ cities, status: 'ready' });
      })
      .catch(() => {
        if (active) setCityList((current) => ({ ...current, status: 'error' }));
      });
    return () => {
      active = false;
    };
  }, []);

  const setCity = useCallback((nextCity) => {
    setCityState(nextCity);
    if (nextCity) localStorage.setItem(STORAGE_KEY, nextCity);
    else localStorage.removeItem(STORAGE_KEY);
  }, []);

  const { cities, status: citiesStatus } = cityList;
  const value = useMemo(
    () => ({ city, setCity, cities, citiesStatus, refreshCities }),
    [city, setCity, cities, citiesStatus, refreshCities],
  );

  return <CityContext.Provider value={value}>{children}</CityContext.Provider>;
}
