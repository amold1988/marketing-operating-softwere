import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchLead } from '../../store/slices/leadSlice';
import { X, User, Phone, Mail, MapPin, Tag, Calendar, Clock, Edit2, UserCheck, ArrowRight, MessageSquare, FileText } from 'lucide-react';
import { fmtDate, fmtDT, fmtRelative, fmtINR, SOURCE_LABELS, CHANNEL_LABELS, STATUS_LABELS, STATUS_COLORS, STATUS_BG, PRIORITY_COLORS } from '../../utils/format';

const Row = ({ label, value }) => (
  <div style={{ display:'flex', gap:8, padding:'6px 0', borderBottom:'.5px solid #f3f5f7' }}>
    <span style={{ fontSize:11, color:'#5a7a94', minWidth:130, flexShrink:0 }}>{label}</span>
    <span style={{ fontSize:12, color:'#283441', fontWeight:400 }}>{value || '—'}</span>
  </div>
);

const ACT_ICONS = {
  created:'🟢', updated:'🔵', assigned:'👤', reassigned:'🔄', call:'📞',
  email_sent:'📧', whatsapp:'💬', meeting:'📅', status_changed:'🔀',
  quotation_sent:'📄', converted:'✅', lost:'❌', note:'📝', follow_up_set:'⏰',
};

export default function LeadDetail({ leadId, onClose, onEdit, onAssign, onConvert }) {
  const dispatch = useDispatch();
  const { currentLead, loading } = useSelector(s => s.leads);
  const [tab, setTab] = useState('details');

  useEffect(() => {
    if (leadId) dispatch(fetchLead(leadId));
  }, [leadId, dispatch]);

  const lead       = currentLead?.lead;
  const activities = currentLead?.activities || [];

  if (!lead && loading) return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.5)', zIndex:1000, display:'flex', alignItems:'center', justifyContent:'center' }}>
      <div style={{ background:'#fff', borderRadius:12, padding:40, width:600 }}>
        <div style={{ textAlign:'center', color:'#5a7a94' }}>Loading lead details…</div>
      </div>
    </div>
  );
  if (!lead) return null;

  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.5)', zIndex:1000, display:'flex', alignItems:'flex-start', justifyContent:'flex-end', padding:0 }}>
      <div style={{ background:'#fff', width:580, height:'100vh', display:'flex', flexDirection:'column', boxShadow:'-10px 0 40px rgba(0,0,0,0.15)' }}>
        {/* Header */}
        <div style={{ padding:'16px 20px', borderBottom:'.5px solid #e3e8ef', background: '#142B45', color:'#fff' }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
            <div>
              <div style={{ fontSize:14, fontWeight:700 }}>{lead.customerName}</div>
              <div style={{ fontSize:11, opacity:.7, marginTop:2 }}>{lead.leadId} · {lead.companyName || 'No company'}</div>
            </div>
            <button onClick={onClose} style={{ background:'rgba(255,255,255,0.1)', border:'none', borderRadius:6, padding:5, cursor:'pointer', color:'#fff' }}><X size={16}/></button>
          </div>
          {/* Status + Priority pills */}
          <div style={{ display:'flex', gap:8, marginTop:12 }}>
            <span style={{ background: STATUS_BG[lead.status], color: STATUS_COLORS[lead.status], padding:'3px 10px', borderRadius:99, fontSize:11, fontWeight:600 }}>
              {STATUS_LABELS[lead.status] || lead.status}
            </span>
            <span style={{ background:'rgba(255,255,255,0.15)', color:'#fff', padding:'3px 10px', borderRadius:99, fontSize:11, textTransform:'capitalize' }}>
              {lead.priority} priority
            </span>
            {lead.isConverted && (
              <span style={{ background:'#DCFCE7', color:'#166534', padding:'3px 10px', borderRadius:99, fontSize:11, fontWeight:600 }}>✅ Converted</span>
            )}
          </div>
          {/* Quick actions */}
          <div style={{ display:'flex', gap:8, marginTop:12 }}>
            <button onClick={() => onEdit(lead)}
              style={{ display:'flex', alignItems:'center', gap:4, background:'rgba(255,255,255,0.15)', border:'none', borderRadius:6, padding:'5px 12px', fontSize:11, color:'#fff', cursor:'pointer' }}>
              <Edit2 size={12}/> Edit
            </button>
            <button onClick={() => onAssign(lead)}
              style={{ display:'flex', alignItems:'center', gap:4, background:'rgba(255,255,255,0.15)', border:'none', borderRadius:6, padding:'5px 12px', fontSize:11, color:'#fff', cursor:'pointer' }}>
              <UserCheck size={12}/> Assign
            </button>
            {!lead.isConverted && (
              <button onClick={() => onConvert(lead)}
                style={{ display:'flex', alignItems:'center', gap:4, background:'#16A6A1', border:'none', borderRadius:6, padding:'5px 12px', fontSize:11, color:'#fff', cursor:'pointer', fontWeight:600 }}>
                <ArrowRight size={12}/> Convert
              </button>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display:'flex', borderBottom:'.5px solid #e3e8ef', background:'#f9fafb' }}>
          {['details','marketing','activity'].map(t => (
            <button key={t} onClick={() => setTab(t)}
              style={{ flex:1, padding:'10px', fontSize:12, border:'none', background:'none', cursor:'pointer', textTransform:'capitalize',
                color: tab===t ? '#16A6A1' : '#5a7a94', fontWeight: tab===t ? 600 : 400,
                borderBottom: tab===t ? '2px solid #16A6A1' : '2px solid transparent' }}>
              {t === 'activity' ? `Activity (${activities.length})` : t}
            </button>
          ))}
        </div>

        {/* Content */}
        <div style={{ flex:1, overflowY:'auto', padding:20 }}>
          {tab === 'details' && (
            <div>
              {/* Contact */}
              <div style={{ fontSize:11, fontWeight:600, color:'#142B45', marginBottom:8, textTransform:'uppercase', letterSpacing:'.5px' }}>Contact Information</div>
              <Row label="Mobile"       value={lead.mobile} />
              <Row label="WhatsApp"     value={lead.whatsapp} />
              <Row label="Email"        value={lead.email} />
              <Row label="Website"      value={lead.website} />
              <Row label="Country"      value={lead.country} />
              <Row label="State / City" value={[lead.state, lead.city].filter(Boolean).join(', ')} />

              <div style={{ fontSize:11, fontWeight:600, color:'#142B45', margin:'16px 0 8px', textTransform:'uppercase', letterSpacing:'.5px' }}>Enquiry Details</div>
              <Row label="Product / Service" value={lead.productService} />
              <Row label="Expected Budget"   value={lead.expectedBudget ? fmtINR(lead.expectedBudget) : null} />
              <Row label="Description"       value={lead.description} />

              <div style={{ fontSize:11, fontWeight:600, color:'#142B45', margin:'16px 0 8px', textTransform:'uppercase', letterSpacing:'.5px' }}>Assignment</div>
              <Row label="Assigned To"  value={lead.assignedTo?.name} />
              <Row label="Assigned At"  value={fmtDT(lead.assignedAt)} />
              <Row label="Next Follow-up" value={fmtDT(lead.nextFollowUp)} />
              <Row label="Remarks"      value={lead.remarks} />

              {lead.conversionValue && <>
                <div style={{ fontSize:11, fontWeight:600, color:'#142B45', margin:'16px 0 8px', textTransform:'uppercase', letterSpacing:'.5px' }}>Conversion</div>
                <Row label="Conversion Value" value={fmtINR(lead.conversionValue)} />
                <Row label="Converted At"     value={fmtDT(lead.convertedAt)} />
              </>}

              <div style={{ fontSize:11, fontWeight:600, color:'#142B45', margin:'16px 0 8px', textTransform:'uppercase', letterSpacing:'.5px' }}>System Info</div>
              <Row label="Lead ID"      value={lead.leadId} />
              <Row label="Data Source"  value={lead.dataSource} />
              <Row label="Created By"   value={lead.createdBy?.name} />
              <Row label="Created At"   value={fmtDT(lead.createdAt)} />
              <Row label="Updated At"   value={fmtDT(lead.updatedAt)} />
              {lead.isDuplicate && <Row label="Duplicate Of" value={`${lead.duplicateOf?.leadId} — ${lead.duplicateOf?.customerName}`} />}
            </div>
          )}

          {tab === 'marketing' && (
            <div>
              <div style={{ fontSize:11, fontWeight:600, color:'#142B45', marginBottom:8, textTransform:'uppercase', letterSpacing:'.5px' }}>Source & Attribution</div>
              <Row label="Lead Source"       value={SOURCE_LABELS[lead.source] || lead.source} />
              <Row label="Marketing Channel" value={CHANNEL_LABELS[lead.marketingChannel] || lead.marketingChannel} />
              <Row label="Campaign"          value={lead.campaignName || lead.campaignId?.name} />
              <Row label="Ad Set"            value={lead.adSet} />
              <Row label="Ad Name"           value={lead.adName} />
              <Row label="Landing Page"      value={lead.landingPage} />

              <div style={{ fontSize:11, fontWeight:600, color:'#142B45', margin:'16px 0 8px', textTransform:'uppercase', letterSpacing:'.5px' }}>UTM Parameters</div>
              <Row label="UTM Source"   value={lead.utmSource} />
              <Row label="UTM Medium"   value={lead.utmMedium} />
              <Row label="UTM Campaign" value={lead.utmCampaign} />
              <Row label="UTM Content"  value={lead.utmContent} />
              <Row label="UTM Term"     value={lead.utmTerm} />
            </div>
          )}

          {tab === 'activity' && (
            <div>
              {activities.length === 0
                ? <div style={{ textAlign:'center', padding:40, color:'#8aaccc', fontSize:12 }}>No activities yet</div>
                : activities.map((act, i) => (
                    <div key={act._id || i} style={{ display:'flex', gap:10, marginBottom:12 }}>
                      <div style={{ fontSize:16, flexShrink:0, marginTop:1 }}>{ACT_ICONS[act.type] || '📌'}</div>
                      <div style={{ flex:1, background:'#f9fafb', borderRadius:8, padding:'10px 12px', border:'.5px solid #e3e8ef' }}>
                        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
                          <div style={{ fontSize:12, fontWeight:500, color:'#283441', textTransform:'capitalize' }}>
                            {act.type?.replace(/_/g,' ')}
                          </div>
                          <div style={{ fontSize:10, color:'#aab8c8' }}>{fmtRelative(act.createdAt)}</div>
                        </div>
                        {act.note && <div style={{ fontSize:11, color:'#5a7a94', marginTop:4 }}>{act.note}</div>}
                        {act.performedBy && <div style={{ fontSize:10, color:'#aab8c8', marginTop:4 }}>by {act.performedBy.name}</div>}
                      </div>
                    </div>
                  ))
              }
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
