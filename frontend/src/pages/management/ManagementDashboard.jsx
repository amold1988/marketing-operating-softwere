import { useEffect, useCallback, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { reportsAPI } from '../../services/api';
import ExportButtons   from '../../components/reports/ExportButtons';
import PeriodSelector  from '../../components/reports/PeriodSelector';
import ChannelTable    from '../../components/reports/ChannelTable';
import LoadingSpinner  from '../../components/common/LoadingSpinner';
import {
  BarChart, Bar, LineChart, Line, AreaChart, Area,
  PieChart, Pie, Cell, XAxis, YAxis, Tooltip,
  ResponsiveContainer, Legend, CartesianGrid,
} from 'recharts';
import { TrendingUp, TrendingDown, Minus, Crown, AlertCircle } from 'lucide-react';

/* ── helpers ─────────────────────────────── */
const fmtINR = (n) => typeof n === 'number' ? `₹${n.toLocaleString('en-IN')}` : '—';
const fmtNum = (n) => typeof n === 'number' ? n.toLocaleString('en-IN') : '—';
const fmtKPI = (v, suffix='') =>
  (v === 'N/A' || v === null || v === undefined)
    ? <span style={{ color:'#aab8c8', fontSize:13 }}>N/A</span>
    : <>{typeof v === 'number' ? v.toLocaleString('en-IN') : v}{suffix}</>;

const COLORS = ['#3b82f6','#16A6A1','#6C5CE7','#E9B44C','#e74c3c','#f39c12','#27ae60','#8b5cf6'];

/* ── Exec KPI Card ────────────────────────── */
const ExecCard = ({ label, value, sub, theme='navy', trend }) => {
  const themes = {
    navy:   { bg:'#142B45', text:'#fff',    sub:'rgba(255,255,255,.65)' },
    teal:   { bg:'#16A6A1', text:'#fff',    sub:'rgba(255,255,255,.65)' },
    purple: { bg:'#6C5CE7', text:'#fff',    sub:'rgba(255,255,255,.65)' },
    green:  { bg:'#27ae60', text:'#fff',    sub:'rgba(255,255,255,.65)' },
    gold:   { bg:'#E9B44C', text:'#142B45', sub:'rgba(20,43,69,.55)' },
    red:    { bg:'#e74c3c', text:'#fff',    sub:'rgba(255,255,255,.65)' },
    white:  { bg:'#fff',    text:'#142B45', sub:'#5a7a94', border:'.5px solid #e3e8ef' },
  };
  const t = themes[theme] || themes.navy;
  return (
    <div style={{ background:t.bg, borderRadius:10, padding:'14px 16px', border:t.border||'none' }}>
      <div style={{ fontSize:10, color:t.sub, marginBottom:7, textTransform:'uppercase', letterSpacing:'.5px' }}>{label}</div>
      <div style={{ fontSize:22, fontWeight:800, color:t.text, lineHeight:1 }}>{value}</div>
      {sub && <div style={{ fontSize:10, color:t.sub, marginTop:5 }}>{sub}</div>}
      {trend !== undefined && (
        <div style={{ display:'flex', alignItems:'center', gap:3, marginTop:5, fontSize:10, color:t.sub }}>
          {trend > 0 ? <TrendingUp size={11}/> : trend < 0 ? <TrendingDown size={11}/> : <Minus size={11}/>}
          {Math.abs(trend)}% vs prev period
        </div>
      )}
    </div>
  );
};

/* ══════════════════════════════════════════ */
export default function ManagementDashboard() {
  const { user } = useSelector(s => s.auth);
  const [period,     setPeriodState]     = useState('last_30_days');
  const [startDate,  setStart]  = useState('');
  const [endDate,    setEnd]    = useState('');
  const [data,       setData]   = useState(null);
  const [loading,    setLoading]= useState(false);

  const params = { period, ...(period==='custom'?{startDate,endDate}:{}) };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data: res } = await reportsAPI.getManagementSummary(params);
      setData(res.data);
    } catch(e) {
      console.error('Management summary error:', e);
    } finally { setLoading(false); }
  }, [period, startDate, endDate]);

  useEffect(() => { load(); }, [load]);

  const handlePeriod = (p) => {
    if (p.period)    setPeriodState(p.period);
    if (p.startDate !== undefined) setStart(p.startDate);
    if (p.endDate   !== undefined) setEnd(p.endDate);
  };

  const K  = data?.kpis      || {};
  const ch = data?.channels   || [];
  const mn = data?.monthly    || [];
  const cp = data?.campaigns  || [];

  /* ── Funnel data ────────────────────────── */
  const funnelData = [
    { stage:'Total Enquiries', value: K.totalEnquiries||0,  fill:'#3b82f6' },
    { stage:'Total Leads',     value: K.totalLeads||0,       fill:'#16A6A1' },
    { stage:'Qualified',       value: K.qualifiedLeads||0,   fill:'#6C5CE7' },
    { stage:'Converted',       value: K.convertedLeads||0,   fill:'#27ae60' },
  ];
  const maxFunnel = funnelData[0]?.value || 1;

  return (
    <div>
      {/* ── Executive Header ──────────────────── */}
      <div style={{ background:'linear-gradient(135deg, #142B45 0%, #203B59 100%)', borderRadius:12, padding:'20px 24px', marginBottom:16, color:'#fff' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:12 }}>
          <div>
            <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:6 }}>
              <Crown size={18} style={{ color:'#E9B44C' }}/>
              <span style={{ fontSize:11, color:'rgba(255,255,255,.65)', textTransform:'uppercase', letterSpacing:'1px' }}>Management Dashboard</span>
            </div>
            <h1 style={{ fontSize:22, fontWeight:800, margin:0 }}>Marketing Performance Overview</h1>
            <p style={{ fontSize:12, color:'rgba(255,255,255,.65)', marginTop:4 }}>
              Welcome, {user?.name || 'Director'} · Read-only executive view
            </p>
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:8, alignItems:'flex-end' }}>
            <PeriodSelector period={period} startDate={startDate} endDate={endDate} onChange={handlePeriod}/>
            <ExportButtons params={params}/>
          </div>
        </div>
      </div>

      {loading && !data && <LoadingSpinner center/>}

      {/* ── Row 1: Primary KPIs ───────────────── */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(5,1fr)', gap:10, marginBottom:14 }}>
        <ExecCard label="Total Enquiries"    value={fmtNum(K.totalEnquiries)}  theme="navy"   sub="All incoming enquiries"/>
        <ExecCard label="Total Leads"        value={fmtNum(K.totalLeads)}       theme="teal"   sub="Duplicates excluded"/>
        <ExecCard label="Qualified Leads"    value={fmtNum(K.qualifiedLeads)}   theme="purple" sub="Ready for quotation"/>
        <ExecCard label="Converted"          value={fmtNum(K.convertedLeads)}   theme="green"  sub="Deals closed"/>
        <ExecCard label="ROAS"               value={K.roas !== 'N/A' ? `${K.roas}x` : 'N/A'} theme="gold" sub="Return on ad spend"/>
      </div>

      {/* ── Row 2: Financial KPIs ─────────────── */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:10, marginBottom:14 }}>
        <ExecCard label="Total Marketing Spend" value={fmtINR(K.totalSpend)}    theme="white"/>
        <ExecCard label="Attributed Revenue"    value={K.totalRevenue > 0 ? fmtINR(K.totalRevenue) : 'N/A'} theme="white" sub="From converted leads"/>
        <ExecCard label="Cost Per Lead (CPL)"   value={K.cpl  !== 'N/A' ? fmtINR(K.cpl)  : 'N/A'} theme="white" sub="Spend ÷ Unique Leads"/>
        <ExecCard label="Cost Per Acquisition"  value={K.cpa  !== 'N/A' ? fmtINR(K.cpa)  : 'N/A'} theme="white" sub="Spend ÷ Conversions"/>
      </div>

      {/* ── Conversion Rate + Lost + Follow-up ── */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:10, marginBottom:14 }}>
        <ExecCard label="Conversion Rate"   value={K.conversionRate !== 'N/A' ? `${K.conversionRate}%` : 'N/A'} theme="white" sub="Converted ÷ Total Leads × 100"/>
        <ExecCard label="Lost Leads"        value={fmtNum(K.lostLeads)}        theme="white" sub={K.lostRate !== 'N/A' ? `${K.lostRate}% of total leads` : ''}/>
        <ExecCard label="Follow-up Pending" value={fmtNum(K.followUpPending)}  theme="white" sub="Requires immediate attention"/>
      </div>

      {/* ── Charts Row ───────────────────────── */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14, marginBottom:14 }}>
        {/* Monthly Leads + Conversions */}
        <div className="mos-card">
          <div style={{ fontSize:13, fontWeight:700, color:'#142B45', marginBottom:14 }}>📊 Monthly Lead Generation</div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={mn}>
              <defs>
                <linearGradient id="leads-grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="conv-grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#16A6A1" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#16A6A1" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f5f7"/>
              <XAxis dataKey="month" tick={{ fontSize:10, fill:'#8aaccc' }} axisLine={false} tickLine={false}/>
              <YAxis tick={{ fontSize:10, fill:'#8aaccc' }} axisLine={false} tickLine={false}/>
              <Tooltip contentStyle={{ fontSize:11, borderRadius:8 }}/>
              <Legend wrapperStyle={{ fontSize:11 }}/>
              <Area type="monotone" dataKey="totalLeads"     name="Leads"     stroke="#3b82f6" fill="url(#leads-grad)" strokeWidth={2}/>
              <Area type="monotone" dataKey="convertedLeads" name="Converted" stroke="#16A6A1" fill="url(#conv-grad)"  strokeWidth={2}/>
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Spend vs Revenue */}
        <div className="mos-card">
          <div style={{ fontSize:13, fontWeight:700, color:'#142B45', marginBottom:14 }}>💰 Spend vs Revenue Trend</div>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={mn}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f5f7"/>
              <XAxis dataKey="month" tick={{ fontSize:10, fill:'#8aaccc' }} axisLine={false} tickLine={false}/>
              <YAxis tick={{ fontSize:10, fill:'#8aaccc' }} axisLine={false} tickLine={false}
                tickFormatter={v => v >= 100000 ? `₹${(v/100000).toFixed(1)}L` : `₹${(v/1000).toFixed(0)}k`}/>
              <Tooltip contentStyle={{ fontSize:11, borderRadius:8 }}
                formatter={(v,n) => [fmtINR(v), n]}/>
              <Legend wrapperStyle={{ fontSize:11 }}/>
              <Line type="monotone" dataKey="totalSpend"   name="Marketing Spend" stroke="#e74c3c" strokeWidth={2.5} dot={{ r:3 }}/>
              <Line type="monotone" dataKey="totalRevenue" name="Revenue (Attr)"  stroke="#27ae60" strokeWidth={2.5} dot={{ r:3 }} strokeDasharray="5 3"/>
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ── Funnel + Channel Pie ──────────────── */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14, marginBottom:14 }}>
        {/* Conversion Funnel */}
        <div className="mos-card">
          <div style={{ fontSize:13, fontWeight:700, color:'#142B45', marginBottom:14 }}>🔽 Lead Conversion Funnel</div>
          <div>
            {funnelData.map((f, i) => {
              const pct = maxFunnel > 0 ? (f.value / maxFunnel) * 100 : 0;
              const convPct = i > 0 && funnelData[i-1].value > 0
                ? ((f.value / funnelData[i-1].value) * 100).toFixed(1) : null;
              return (
                <div key={f.stage} style={{ marginBottom: i < funnelData.length-1 ? 10 : 0 }}>
                  <div style={{ display:'flex', justifyContent:'space-between', marginBottom:4 }}>
                    <span style={{ fontSize:11, color:'#283441', fontWeight:500 }}>{f.stage}</span>
                    <div style={{ display:'flex', gap:8, alignItems:'center' }}>
                      {convPct && <span style={{ fontSize:10, color:'#16A6A1' }}>↓ {convPct}%</span>}
                      <span style={{ fontSize:12, fontWeight:700, color:'#142B45' }}>{fmtNum(f.value)}</span>
                    </div>
                  </div>
                  <div style={{ height:28, background:'#f3f5f7', borderRadius:6, overflow:'hidden' }}>
                    <div style={{ height:'100%', width:`${pct}%`, background:f.fill, borderRadius:6, display:'flex', alignItems:'center', justifyContent:'flex-end', paddingRight:8, minWidth: f.value > 0 ? 40 : 0 }}>
                      {pct > 20 && <span style={{ fontSize:10, color:'#fff', fontWeight:600 }}>{pct.toFixed(0)}%</span>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Channel Share Pie */}
        <div className="mos-card">
          <div style={{ fontSize:13, fontWeight:700, color:'#142B45', marginBottom:14 }}>📡 Channel Lead Share</div>
          {!ch.length
            ? <div style={{ color:'#8aaccc', fontSize:12, textAlign:'center', padding:30 }}>No channel data</div>
            : <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                <ResponsiveContainer width={150} height={160}>
                  <PieChart>
                    <Pie data={ch} cx="50%" cy="50%" innerRadius={40} outerRadius={68} dataKey="totalLeads" paddingAngle={2}>
                      {ch.map((_,i) => <Cell key={i} fill={COLORS[i%COLORS.length]}/>)}
                    </Pie>
                    <Tooltip contentStyle={{ fontSize:10 }} formatter={(v,n)=>[fmtNum(v),'Leads']}/>
                  </PieChart>
                </ResponsiveContainer>
                <div style={{ flex:1 }}>
                  {ch.slice(0,6).map((c,i) => {
                    const total = ch.reduce((s,x) => s + (x.totalLeads||0), 0);
                    const pct   = total > 0 ? ((c.totalLeads/total)*100).toFixed(1) : 0;
                    return (
                      <div key={c.channel} style={{ display:'flex', alignItems:'center', gap:6, marginBottom:7 }}>
                        <span style={{ width:8, height:8, borderRadius:2, background:COLORS[i%COLORS.length], display:'inline-block', flexShrink:0 }}></span>
                        <span style={{ fontSize:10, color:'#5a7a94', flex:1, textTransform:'capitalize' }}>
                          {c.channel?.replace(/_/g,' ')}
                        </span>
                        <span style={{ fontSize:10, fontWeight:600, color:'#283441' }}>{pct}%</span>
                      </div>
                    );
                  })}
                </div>
              </div>
          }
        </div>
      </div>

      {/* ── Channel Performance Table ─────────── */}
      <div className="mos-card" style={{ marginBottom:14 }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
          <div style={{ fontSize:13, fontWeight:700, color:'#142B45' }}>📋 Channel-wise Performance Comparison</div>
          <div style={{ fontSize:11, color:'#16A6A1', background:'#f0fdfa', padding:'3px 10px', borderRadius:99, border:'.5px solid #6EE7B7' }}>
            ✓ Same data as Admin Dashboard for identical filters
          </div>
        </div>
        <ChannelTable channels={ch}/>
      </div>

      {/* ── Top Campaigns ─────────────────────── */}
      <div className="mos-card" style={{ marginBottom:14 }}>
        <div style={{ fontSize:13, fontWeight:700, color:'#142B45', marginBottom:14 }}>🏆 Top Campaign Performance</div>
        {!cp.length
          ? <div style={{ color:'#8aaccc', fontSize:12, textAlign:'center', padding:20 }}>No campaign data for this period</div>
          : <table style={{ width:'100%', borderCollapse:'collapse', fontSize:12 }}>
              <thead>
                <tr style={{ background:'#f9fafb', borderBottom:'.5px solid #e3e8ef' }}>
                  {['Campaign','Channel','Status','Budget','Spend','Leads','Qualified','Converted','Revenue','CPL','ROAS'].map(h => (
                    <th key={h} style={{ padding:'9px 10px', fontSize:10, fontWeight:600, color:'#5a7a94', textAlign:'left', whiteSpace:'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {cp.slice(0,10).map((c,i) => (
                  <tr key={c.campaignId||i} style={{ borderBottom:'.5px solid #f3f5f7', background: i%2===0?'#fff':'#fafbfc' }}>
                    <td style={{ padding:'9px 10px', maxWidth:160, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', fontWeight:500, color:'#283441' }}>{c.name}</td>
                    <td style={{ padding:'9px 10px', textTransform:'capitalize', color:'#5a7a94', fontSize:11 }}>{c.channel?.replace(/_/g,' ')}</td>
                    <td style={{ padding:'9px 10px' }}>
                      <span style={{ fontSize:10, padding:'2px 7px', borderRadius:99, background: c.status==='active'?'#DCFCE7':'#F9FAFB', color: c.status==='active'?'#166534':'#4B5563', fontWeight:500 }}>
                        {c.status}
                      </span>
                    </td>
                    <td style={{ padding:'9px 10px', color:'#5a7a94' }}>{c.budget > 0 ? fmtINR(c.budget) : '—'}</td>
                    <td style={{ padding:'9px 10px', color:'#283441' }}>{c.spend > 0 ? fmtINR(c.spend) : '—'}</td>
                    <td style={{ padding:'9px 10px', color:'#283441', fontWeight:500 }}>{fmtNum(c.totalLeads)}</td>
                    <td style={{ padding:'9px 10px', color:'#6C5CE7' }}>{fmtNum(c.qualified)}</td>
                    <td style={{ padding:'9px 10px', color:'#27ae60', fontWeight:600 }}>{fmtNum(c.converted)}</td>
                    <td style={{ padding:'9px 10px', color:'#283441' }}>{c.revenue > 0 ? fmtINR(c.revenue) : '—'}</td>
                    <td style={{ padding:'9px 10px', color:'#5a7a94' }}>{c.cpl !== 'N/A' ? fmtINR(c.cpl) : 'N/A'}</td>
                    <td style={{ padding:'9px 10px', fontWeight:600, color: c.roas !== 'N/A' && c.roas >= 3 ? '#27ae60' : c.roas !== 'N/A' ? '#E9B44C' : '#aab8c8' }}>
                      {c.roas !== 'N/A' ? `${c.roas}x` : 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
        }
      </div>

      {/* ── Data Notice ───────────────────────── */}
      <div style={{ background:'#FFF7ED', border:'.5px solid #FDE68A', borderRadius:8, padding:'12px 16px', display:'flex', gap:10, alignItems:'flex-start', marginBottom:14 }}>
        <AlertCircle size={15} style={{ color:'#B45309', flexShrink:0, marginTop:1 }}/>
        <div style={{ fontSize:11, color:'#92400E', lineHeight:1.6 }}>
          <strong>Data Notes for Management:</strong> All KPIs are calculated from the centralized lead database.
          Revenue figures are shown only when conversion values are recorded. ROAS and CPL show <em>N/A</em> when
          data is insufficient — no estimated or fabricated numbers are displayed.
          Attribution model: <strong>Lead-Created (First Touch)</strong>. Report generated: {new Date().toLocaleString('en-IN')}.
        </div>
      </div>
    </div>
  );
}
