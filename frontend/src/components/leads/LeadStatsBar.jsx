import { Users, Target, TrendingUp, AlertCircle, CheckCircle, Clock, XCircle } from 'lucide-react';

const StatCard = ({ label, value, icon: Icon, color, bg }) => (
  <div style={{ background: bg || '#fff', border:`.5px solid ${color}22`, borderRadius:8, padding:'10px 14px', display:'flex', alignItems:'center', gap:10 }}>
    <div style={{ width:34, height:34, background:`${color}15`, borderRadius:8, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
      <Icon size={16} style={{ color }} />
    </div>
    <div>
      <div style={{ fontSize:18, fontWeight:700, color:'#142B45', lineHeight:1 }}>{value?.toLocaleString?.() ?? value ?? '—'}</div>
      <div style={{ fontSize:10, color:'#5a7a94', marginTop:2 }}>{label}</div>
    </div>
  </div>
);

export default function LeadStatsBar({ stats, total }) {
  const byStatus = stats?.byStatus || [];
  const get = (status) => byStatus.find(s => s._id === status)?.count || 0;

  return (
    <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', gap:8, marginBottom:14 }}>
      <StatCard label="Total Leads"    value={total}              icon={Users}       color="#142B45" />
      <StatCard label="New"            value={get('new')}         icon={Target}      color="#2563EB" />
      <StatCard label="Qualified"      value={get('qualified')}   icon={TrendingUp}  color="#16A6A1" />
      <StatCard label="Follow-up Due"  value={get('follow_up_pending')} icon={Clock} color="#D97706" />
      <StatCard label="Converted"      value={get('converted')}   icon={CheckCircle} color="#059669" />
      <StatCard label="Lost"           value={get('lost')}        icon={XCircle}     color="#DC2626" />
      <StatCard label="Duplicates"     value={get('duplicate')}   icon={AlertCircle} color="#7C3AED" />
    </div>
  );
}
