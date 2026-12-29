import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../api';
import { CATEGORIES, DEFAULT_PREVIOUS_SLUGS, normalizeCategoryPayload } from '../categories';

const CategoryContext = createContext({
  categories: CATEGORIES,
  previousSlugs: DEFAULT_PREVIOUS_SLUGS,
  loading: false,
  refresh: async () => {},
});

export function CategoryProvider({ children }) {
  const [state, setState] = useState({
    categories: CATEGORIES,
    previousSlugs: DEFAULT_PREVIOUS_SLUGS,
    loading: true,
  });

  const refresh = useCallback(async () => {
    try {
      const data = await api.getCategories();
      const payload = normalizeCategoryPayload(data);
      const merged = {
        ...payload,
        previousSlugs: { ...DEFAULT_PREVIOUS_SLUGS, ...payload.previousSlugs },
      };
      setState({ ...merged, loading: false });
      return merged;
    } catch {
      setState((prev) => ({ ...prev, loading: false, previousSlugs: DEFAULT_PREVIOUS_SLUGS }));
      return { categories: CATEGORIES, previousSlugs: DEFAULT_PREVIOUS_SLUGS };
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo(() => ({ ...state, refresh }), [state, refresh]);
  return <CategoryContext.Provider value={value}>{children}</CategoryContext.Provider>;
}

export function useCategories() {
  return useContext(CategoryContext);
}
