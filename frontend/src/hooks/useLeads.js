import { useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchLeads, fetchLeadStats, setFilters, setPage } from '../store/slices/leadSlice';

export function useLeads() {
  const dispatch = useDispatch();
  const { leads, total, pages, loading, filters, stats } = useSelector(s => s.leads);

  const load = useCallback(() => {
    const params = {};
    Object.entries(filters).forEach(([k,v]) => { if (v !== '' && v !== null && v !== undefined) params[k] = v; });
    dispatch(fetchLeads(params));
  }, [dispatch, filters]);

  useEffect(() => { load(); }, [load]);

  return {
    leads, total, pages, loading, filters, stats,
    setFilters: (f) => dispatch(setFilters(f)),
    setPage:    (p) => dispatch(setPage(p)),
    refresh:    load,
  };
}
