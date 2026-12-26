import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../api';
import { CATEGORIES, normalizeCategoryPayload } from '../categories';

const CategoryContext = createContext({
  categories: CATEGORIES,
  previousSlugs: {},
  loading: false,
  refresh: async () => {},
});

export function CategoryProvider({ children }) {
  const [state, setState] = useState({
    categories: CATEGORIES,
    previousSlugs: {},
    loading: true,
  });

  const refresh = useCallback(async () => {
    try {
      const data = await api.getCategories();
      const payload = normalizeCategoryPayload(data);
      setState({ ...payload, loading: false });
      return payload;
    } catch {
      setState((prev) => ({ ...prev, loading: false }));
      return { categories: CATEGORIES, previousSlugs: {} };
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
