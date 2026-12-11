import { useCallback, useEffect, useMemo, useState } from 'react';
import * as eventService from '../services/eventService.js';
import { CityContext } from './cityContext.js';

const STORAGE_KEY = 'gather.city';

// The selected city ('' means all cities) filters the homepage and Explore page.
export default function CityProvider({ children }) {
  const [city, setCityState] = useState(() => localStorage.getItem(STORAGE_KEY) ?? '');
  const [cities, setCities] = useState([]);

  const refreshCities = useCallback(async () => {
    try {
      setCities(await eventService.listCities());
    } catch {
      // The selector still offers "All cities" if the list cannot be loaded.
    }
  }, []);

  useEffect(() => {
    let active = true;
    eventService
      .listCities()
      .then((list) => {
        if (active) setCities(list);
      })
      .catch(() => {
        // The selector still offers "All cities" if the list cannot be loaded.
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

  const value = useMemo(
    () => ({ city, setCity, cities, refreshCities }),
    [city, setCity, cities, refreshCities],
  );

  return <CityContext.Provider value={value}>{children}</CityContext.Provider>;
}
