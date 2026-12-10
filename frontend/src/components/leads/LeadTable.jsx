import { useState } from 'react';
import { Eye, Edit2, Trash2, UserCheck, ChevronUp, ChevronDown, MoreVertical, ArrowRight } from 'lucide-react';
import { fmtDate, fmtRelative, SOURCE_LABELS, STATUS_LABELS, STATUS_COLORS, STATUS_BG, PRIORITY_COLORS } from '../../utils/format';

const Th = ({ label, field, sortBy, sortOrder, onSort }) => (
  <th onClick={() => onSort(field)}
    style={{ padding:'10px 12px', fontSize:11, fontWeight:600, color:'#5a7a94', textAlign:'left', cursor:'pointer', whiteSpace:'nowrap', userSelect:'none', background:'#f9fafb', borderBottom:'.5px solid #e3e8ef' }}>
    <span style={{ display:'flex', alignItems:'center', gap:3 }}>
      {label}
      {sortBy === field ? (sortOrder === 'asc' ? <ChevronUp size={11}/> : <ChevronDown size={11}/>) : <ChevronDown size={11} style={{ opacity:.3 }}/>}
    </span>
  </th>
);

export default function LeadTable({ leads, loading, filters, onSort, onView, onEdit, onDelete, onAssign, selected, onSelect, onSelectAll }) {
  const [openMenu, setOpenMenu] = useState(null);
  const allSelected = leads.length > 0 && leads.every(l => selected.includes(l._id));

  if (loading) return (
    <div style={{ background:'#fff', borderRadius:10, border:'.5px solid #e3e8ef', overflow:'hidden' }}>
      {[...Array(8)].map((_,i) => (
        <div key={i} style={{ display:'flex', gap:16, padding:'14px 16px', borderBottom:'.5px solid #f3f5f7', alignItems:'center' }}>
          {[80,160,120,100,90,100,80].map((w,j) => (
            <div key={j} style={{ width:w, height:12, background:'#f3f5f7', borderRadius:4, animation:'pulse 1.5s infinite' }}></div>
          ))}
        </div>
      ))}
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:.5}}`}</style>
    </div>
  );

  if (!leads.length) return (
    <div style={{ background:'#fff', borderRadius:10, border:'.5px solid #e3e8ef', padding:'60px 20px', textAlign:'center' }}>
      <div style={{ fontSize:40, marginBottom:12 }}>📋</div>
      <div style={{ fontSize:15, fontWeight:600, color:'#142B45' }}>No leads found</div>
      <div style={{ fontSize:12, color:'#5a7a94', marginTop:4 }}>Try adjusting your filters or add a new lead</div>
    </div>
  );

  return (
    <div style={{ background:'#fff', borderRadius:10, border:'.5px solid #e3e8ef', overflow:'hidden' }}>
      <table style={{ width:'100%', borderCollapse:'collapse' }}>
        <thead>
          <tr>
            <th style={{ padding:'10px 12px', background:'#f9fafb', borderBottom:'.5px solid #e3e8ef', width:40 }}>
              <input type="checkbox" checked={allSelected} onChange={() => onSelectAll(allSelected ? [] : leads.map(l => l._id))}
                style={{ cursor:'pointer', accentColor:'#16A6A1' }} />
            </th>
            <Th label="Lead ID"       field="leadId"      {...{sortBy:filters.sortBy, sortOrder:filters.sortOrder, onSort}} />
            <Th label="Name / Company" field="customerName" {...{sortBy:filters.sortBy, sortOrder:filters.sortOrder, onSort}} />
            <Th label="Contact"       field="mobile"      {...{sortBy:filters.sortBy, sortOrder:filters.sortOrder, onSort}} />
            <Th label="Source"        field="source"      {...{sortBy:filters.sortBy, sortOrder:filters.sortOrder, onSort}} />
            <Th label="Status"        field="status"      {...{sortBy:filters.sortBy, sortOrder:filters.sortOrder, onSort}} />
            <Th label="Priority"      field="priority"    {...{sortBy:filters.sortBy, sortOrder:filters.sortOrder, onSort}} />
            <Th label="Assigned To"   field="assignedTo"  {...{sortBy:filters.sortBy, sortOrder:filters.sortOrder, onSort}} />
            <Th label="Enquiry Date"  field="enquiryDate" {...{sortBy:filters.sortBy, sortOrder:filters.sortOrder, onSort}} />
            <th style={{ padding:'10px 12px', fontSize:11, fontWeight:600, color:'#5a7a94', background:'#f9fafb', borderBottom:'.5px solid #e3e8ef', width:80 }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {leads.map((lead) => {
            const isSelected = selected.includes(lead._id);
            return (
              <tr key={lead._id}
                style={{ background: isSelected ? '#f0fdfa' : (lead.isDuplicate ? '#fffbeb' : '#fff'), transition:'background .1s' }}
                onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = '#fafbfc'; }}
                onMouseLeave={e => { e.currentTarget.style.background = isSelected ? '#f0fdfa' : (lead.isDuplicate ? '#fffbeb' : '#fff'); }}>
                <td style={{ padding:'12px 12px' }}>
                  <input type="checkbox" checked={isSelected} onChange={() => onSelect(lead._id)}
                    style={{ cursor:'pointer', accentColor:'#16A6A1' }} />
                </td>
                <td style={{ padding:'12px 12px' }}>
                  <div style={{ fontSize:11, fontWeight:600, color:'#16A6A1', fontFamily:'monospace' }}>{lead.leadId}</div>
                  {lead.isDuplicate && <span style={{ fontSize:9, background:'#FEF9C3', color:'#854D0E', padding:'1px 5px', borderRadius:3, fontWeight:600 }}>DUPLICATE</span>}
                </td>
                <td style={{ padding:'12px 12px' }}>
                  <div style={{ fontSize:12, fontWeight:500, color:'#283441' }}>{lead.customerName}</div>
                  {lead.companyName && <div style={{ fontSize:11, color:'#5a7a94' }}>{lead.companyName}</div>}
                </td>
                <td style={{ padding:'12px 12px' }}>
                  <div style={{ fontSize:11, color:'#283441' }}>{lead.mobile || '—'}</div>
                  {lead.email && <div style={{ fontSize:11, color:'#5a7a94' }}>{lead.email}</div>}
                </td>
                <td style={{ padding:'12px 12px' }}>
                  <span style={{ fontSize:11, color:'#5a7a94' }}>{SOURCE_LABELS[lead.source] || lead.source || '—'}</span>
                </td>
                <td style={{ padding:'12px 12px' }}>
                  <span style={{ background: STATUS_BG[lead.status]||'#f3f4f6', color: STATUS_COLORS[lead.status]||'#6B7280', padding:'2px 8px', borderRadius:99, fontSize:11, fontWeight:500, whiteSpace:'nowrap' }}>
                    {STATUS_LABELS[lead.status] || lead.status}
                  </span>
                </td>
                <td style={{ padding:'12px 12px' }}>
                  <span style={{ display:'flex', alignItems:'center', gap:4, fontSize:11 }}>
                    <span style={{ width:7, height:7, borderRadius:'50%', background: PRIORITY_COLORS[lead.priority]||'#6B7280', display:'inline-block', flexShrink:0 }}></span>
                    <span style={{ color: PRIORITY_COLORS[lead.priority]||'#6B7280', textTransform:'capitalize' }}>{lead.priority}</span>
                  </span>
                </td>
                <td style={{ padding:'12px 12px' }}>
                  {lead.assignedTo
                    ? <div style={{ display:'flex', alignItems:'center', gap:5 }}>
                        <div style={{ width:22, height:22, borderRadius:'50%', background:'#16A6A1', color:'#fff', fontSize:9, fontWeight:600, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                          {lead.assignedTo.name?.charAt(0)}
                        </div>
                        <span style={{ fontSize:11, color:'#283441' }}>{lead.assignedTo.name}</span>
                      </div>
                    : <span style={{ fontSize:11, color:'#aab8c8' }}>Unassigned</span>}
                </td>
                <td style={{ padding:'12px 12px', fontSize:11, color:'#5a7a94', whiteSpace:'nowrap' }}>
                  <div>{fmtDate(lead.enquiryDate)}</div>
                  <div style={{ fontSize:10, color:'#aab8c8' }}>{fmtRelative(lead.enquiryDate)}</div>
                </td>
                <td style={{ padding:'12px 12px' }}>
                  <div style={{ display:'flex', alignItems:'center', gap:4 }}>
                    <button onClick={() => onView(lead._id)} title="View"
                      style={{ background:'none', border:'none', cursor:'pointer', color:'#16A6A1', padding:3 }}><Eye size={14}/></button>
                    <button onClick={() => onEdit(lead)} title="Edit"
                      style={{ background:'none', border:'none', cursor:'pointer', color:'#5a7a94', padding:3 }}><Edit2 size={14}/></button>
                    <button onClick={() => onDelete(lead)} title="Delete"
                      style={{ background:'none', border:'none', cursor:'pointer', color:'#e74c3c', padding:3 }}><Trash2 size={14}/></button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
