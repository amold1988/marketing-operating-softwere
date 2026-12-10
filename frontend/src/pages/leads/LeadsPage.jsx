import { useState, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import {
  fetchLeads, fetchLeadStats, createLead, updateLead,
  deleteLead, assignLead, convertLead, setFilters, setPage,
} from '../../store/slices/leadSlice';

import LeadStatsBar  from '../../components/leads/LeadStatsBar';
import LeadFilters   from '../../components/leads/LeadFilters';
import LeadTable     from '../../components/leads/LeadTable';
import LeadForm      from '../../components/leads/LeadForm';
import LeadDetail    from '../../components/leads/LeadDetail';
import AssignModal   from '../../components/leads/AssignModal';
import ImportModal   from '../../components/leads/ImportModal';
import BulkActionBar from '../../components/leads/BulkActionBar';
import Pagination    from '../../components/common/Pagination';
import { leadsAPI }  from '../../services/api';

export default function LeadsPage() {
  const dispatch = useDispatch();
  const { leads, total, pages, loading, filters, stats, saving } = useSelector(s => s.leads);

  const [modal, setModal]       = useState(null); // null | 'form' | 'detail' | 'assign' | 'import' | 'convert'
  const [editLead, setEditLead] = useState(null);
  const [viewId, setViewId]     = useState(null);
  const [assignTarget, setAssignTarget] = useState(null);
  const [convertTarget, setConvertTarget] = useState(null);
  const [selected, setSelected] = useState([]);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const refresh = useCallback(() => {
    const params = {};
    Object.entries(filters).forEach(([k,v]) => { if (v !== '' && v != null) params[k] = v; });
    dispatch(fetchLeads(params));
    dispatch(fetchLeadStats({ startDate: filters.startDate, endDate: filters.endDate }));
  }, [dispatch, filters]);

  // mount load
  useState(() => { refresh(); }, []);

  const handleFilter = (f) => {
    dispatch(setFilters(f));
    setTimeout(refresh, 50);
  };
  const handlePage = (p) => {
    dispatch(setPage(p));
    setTimeout(refresh, 50);
  };
  const handleSort = (field) => {
    const order = filters.sortBy === field && filters.sortOrder === 'desc' ? 'asc' : 'desc';
    handleFilter({ sortBy: field, sortOrder: order });
  };

  /* ── CRUD ─────────────────────── */
  const handleAdd = () => { setEditLead(null); setModal('form'); };
  const handleEdit = (lead) => { setEditLead(lead); setModal('form'); };
  const handleView = (id) => { setViewId(id); setModal('detail'); };

  const handleFormSubmit = async (payload) => {
    try {
      if (editLead) {
        await dispatch(updateLead({ id: editLead._id, data: payload })).unwrap();
        toast.success('Lead updated!');
      } else {
        const res = await dispatch(createLead(payload)).unwrap();
        if (res.duplicateWarning) {
          toast(`⚠ Possible duplicate detected (matched on: ${res.duplicateWarning.matchedOn.join(', ')})`, { icon:'⚠️', duration:5000 });
        } else {
          toast.success('Lead created!');
        }
      }
      setModal(null); refresh();
    } catch (e) { toast.error(e || 'Failed to save lead'); }
  };

  const handleDelete = async (lead) => {
    if (!window.confirm(`Delete lead "${lead.customerName}"? This cannot be undone.`)) return;
    try {
      await dispatch(deleteLead(lead._id)).unwrap();
      toast.success('Lead deleted');
      refresh();
    } catch (e) { toast.error(e || 'Delete failed'); }
  };

  const handleAssign = async (leadId, payload) => {
    try {
      await dispatch(assignLead({ id: leadId, data: payload })).unwrap();
      toast.success('Lead assigned!');
      refresh();
    } catch (e) { toast.error(e || 'Assign failed'); }
  };

  const handleConvert = async (lead) => {
    const val = window.prompt(`Convert "${lead.customerName}" to customer?\n\nEnter conversion value in ₹ (or leave blank):`);
    if (val === null) return;
    try {
      await dispatch(convertLead({ id: lead._id, data: { conversionValue: val ? Number(val) : undefined } })).unwrap();
      toast.success('Lead converted to customer! 🎉');
      refresh();
    } catch (e) { toast.error(e || 'Conversion failed'); }
  };

  /* ── Export ───────────────────── */
  const handleExport = async () => {
    try {
      const params = {};
      Object.entries(filters).forEach(([k,v]) => { if (v !== '' && v != null) params[k] = v; });
      params.limit = 10000;
      const { data } = await leadsAPI.getAll(params);
      const rows = data.data;
      const headers = ['Lead ID','Name','Company','Mobile','Email','Source','Channel','Status','Priority','Assigned To','Enquiry Date','Converted'];
      const csv = [
        headers.join(','),
        ...rows.map(r => [
          r.leadId, `"${r.customerName}"`, `"${r.companyName||''}"`,
          r.mobile||'', r.email||'', r.source||'', r.marketingChannel||'',
          r.status, r.priority, r.assignedTo?.name||'',
          new Date(r.enquiryDate).toLocaleDateString('en-IN'),
          r.isConverted ? 'Yes' : 'No',
        ].join(','))
      ].join('\n');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([csv], { type:'text/csv' }));
      a.download = `MOS_Leads_${new Date().toISOString().slice(0,10)}.csv`;
      a.click();
      toast.success(`${rows.length} leads exported`);
    } catch (e) { toast.error('Export failed'); }
  };

  /* ── Selection ────────────────── */
  const toggleSelect = (id) => setSelected(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id]);
  const setSelectAll = (ids) => setSelected(ids);

  return (
    <div>
      {/* Page header */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:16 }}>
        <div>
          <h1 style={{ fontSize:20, fontWeight:700, color:'#142B45', margin:0 }}>Lead Management</h1>
          <p style={{ fontSize:12, color:'#5a7a94', marginTop:3 }}>Manage and track all your leads in one place</p>
        </div>
      </div>

      {/* Stats bar */}
      <LeadStatsBar stats={stats} total={total} />

      {/* Filters */}
      <LeadFilters
        filters={filters}
        onFilter={handleFilter}
        onAdd={handleAdd}
        onImport={() => setModal('import')}
        onExport={handleExport}
        total={total}
      />

      {/* Table */}
      <LeadTable
        leads={leads}
        loading={loading}
        filters={filters}
        onSort={handleSort}
        onView={handleView}
        onEdit={handleEdit}
        onDelete={handleDelete}
        selected={selected}
        onSelect={toggleSelect}
        onSelectAll={setSelectAll}
      />

      {/* Pagination */}
      <Pagination
        page={filters.page}
        pages={pages}
        total={total}
        limit={filters.limit}
        onPage={handlePage}
      />

      {/* Bulk actions */}
      <BulkActionBar
        selected={selected}
        onClear={() => setSelected([])}
        onDone={refresh}
      />

      {/* Modals */}
      {modal === 'form' && (
        <LeadForm
          lead={editLead}
          onSubmit={handleFormSubmit}
          onClose={() => setModal(null)}
          saving={saving}
        />
      )}

      {modal === 'detail' && viewId && (
        <LeadDetail
          leadId={viewId}
          onClose={() => { setModal(null); setViewId(null); }}
          onEdit={(lead) => { setEditLead(lead); setModal('form'); }}
          onAssign={(lead) => { setAssignTarget(lead); setModal('assign'); }}
          onConvert={handleConvert}
        />
      )}

      {modal === 'assign' && assignTarget && (
        <AssignModal
          lead={assignTarget}
          onAssign={handleAssign}
          onClose={() => { setModal(null); setAssignTarget(null); }}
        />
      )}

      {modal === 'import' && (
        <ImportModal
          onClose={() => setModal(null)}
          onSuccess={refresh}
        />
      )}
    </div>
  );
}
