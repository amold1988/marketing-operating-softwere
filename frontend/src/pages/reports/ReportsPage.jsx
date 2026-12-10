import { useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchSummary, fetchChannels, fetchCampaigns,
  fetchMonthlyTrend, fetchLeadSources, fetchEmployeePerf,
  fetchDataQuality, setPeriod,
} from '../../store/slices/reportSlice';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid,
} from 'recharts';
import PeriodSelector  from '../../components/reports/PeriodSelector';
import ChannelTable    from '../../components/reports/ChannelTable';
import ExportButtons   from '../../components/reports/ExportButtons';
import LoadingSpinner  from '../../components/common/LoadingSpinner';

const fmtINR = (n) => typeof n === 'number' ? `₹${n.toLocaleString('en-IN')}` : '—';
const fmtNum = (n) => typeof n === 'number' ? n.toLocaleString('en-IN') : '—';
const fmtKPI = (v, suffix = '') => (v === 'N/A' || v === null || v === undefined) ? 'N/A' : `${typeof v === 'number' ? v.toLocaleString('en-IN') : v}${suffix}`;

const COLORS = ['#3b82f6','#16A6A1','#6C5CE7','#E9B44C','#e74c3c','#f39c12','#27ae60','#8b5cf6'];

const Section = ({ title, children, action }) => (
  <div className="mos-card" style={{ marginBottom:14 }}>
    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
      <div style={{ fontSize:14, fontWeight:700, color:'#142B45' }}>{title}</div>
      {action}
    </div>
    {children}
  </div>
);

const KPITile = ({ label, value, sub, color = '#142B45' }) => (
  <div style={{ background:'#f9fafb', border:'.5px solid #e3e8ef', borderRadius:8, padding:'12px 14px' }}>
    <div style={{ fontSize:10, color:'#5a7a94', marginBottom:5 }}>{label}</div>
    <div style={{ fontSize:20, fontWeight:700, color, lineHeight:1 }}>{value}</div>
    {sub && <div style={{ fontSize:10, color:'#8aaccc', marginTop:4 }}>{sub}</div>}
  </div>
);

export default function ReportsPage() {
  const dispatch = useDispatch();
  const { summary, channels, campaigns, monthly, sources, employees, dataQuality, loading, period, startDate, endDate } = useSelector(s => s.reports);

  const params = { period, ...(period === 'custom' ? { startDate, endDate } : {}) };

  const loadAll = useCallback(() => {
    dispatch(fetchSummary(params));
    dispatch(fetchChannels(params));
    dispatch(fetchCampaigns(params));
    dispatch(fetchMonthlyTrend({ ...params, months: 6 }));
    dispatch(fetchLeadSources(params));
    dispatch(fetchEmployeePerf(params));
    dispatch(fetchDataQuality());
  }, [dispatch, period, startDate, endDate]);

  useEffect(() => { loadAll(); }, [loadAll]);

  const handlePeriod = (p) => {
    dispatch(setPeriod({ period: p.period || period, startDate: p.startDate, endDate: p.endDate }));
  };

  const K = summary || {};

  return (
    <div>
      {/* Page Header */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:16, flexWrap:'wrap', gap:10 }}>
        <div>
          <h1 style={{ fontSize:20, fontWeight:700, color:'#142B45', margin:0 }}>Reports & Analytics</h1>
          <p style={{ fontSize:12, color:'#5a7a94', marginTop:3 }}>All figures calculated from the centralized lead database</p>
        </div>
        <div style={{ display:'flex', gap:10, alignItems:'center', flexWrap:'wrap' }}>
          <PeriodSelector period={period} startDate={startDate} endDate={endDate} onChange={handlePeriod} />
          <ExportButtons params={params} />
        </div>
      </div>

      {loading && !summary && <LoadingSpinner center />}

      {/* KPI Summary Grid */}
      <div className="mos-card" style={{ marginBottom:14 }}>
        <div style={{ fontSize:14, fontWeight:700, color:'#142B45', marginBottom:14 }}>📊 Key Performance Indicators</div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:10, marginBottom:14 }}>
          <KPITile label="Total Enquiries"    value={fmtNum(K.totalEnquiries)}  color="#142B45" />
          <KPITile label="Total Leads"        value={fmtNum(K.totalLeads)}      sub="Duplicates excluded" color="#16A6A1" />
          <KPITile label="Qualified Leads"    value={fmtNum(K.qualifiedLeads)}  color="#6C5CE7" />
          <KPITile label="Converted Leads"    value={fmtNum(K.convertedLeads)}  color="#27ae60" />
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:10, marginBottom:14 }}>
          <KPITile label="Marketing Spend"    value={fmtINR(K.totalSpend)}      color="#e17055" />
          <KPITile label="Attributed Revenue" value={K.totalRevenue > 0 ? fmtINR(K.totalRevenue) : 'N/A'} color="#27ae60" sub="Conversion value attributed" />
          <KPITile label="Lost Leads"         value={fmtNum(K.lostLeads)}       color="#e74c3c" />
          <KPITile label="Follow-up Pending"  value={fmtNum(K.followUpPending)} color="#E9B44C" />
        </div>
        {/* KPI calculations */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:10 }}>
          <KPITile label="Cost Per Lead (CPL)"       value={K.cpl !== 'N/A' ? fmtINR(K.cpl) : 'N/A'}   sub="Spend ÷ Unique Leads" />
          <KPITile label="Cost Per Qualified Lead"   value={K.cpql !== 'N/A' ? fmtINR(K.cpql) : 'N/A'} sub="Spend ÷ Qualified Leads" />
          <KPITile label="Cost Per Acquisition (CPA)"value={K.cpa !== 'N/A' ? fmtINR(K.cpa) : 'N/A'}   sub="Spend ÷ Conversions" />
          <KPITile label="ROAS"                      value={K.roas !== 'N/A' ? `${K.roas}x` : 'N/A'}   sub="Revenue ÷ Spend" color={K.roas !== 'N/A' && K.roas >= 3 ? '#27ae60' : '#E9B44C'} />
        </div>
        <div style={{ marginTop:14, padding:'10px 14px', background:'#f0fdfa', borderRadius:8, fontSize:11, color:'#0F766E', border:'.5px solid #6EE7B7' }}>
          ℹ️  <strong>Attribution model:</strong> Lead-Created (first touch). CPL, ROAS and revenue figures are shown as N/A when insufficient data exists — no fabricated numbers.
        </div>
      </div>

      {/* Monthly Trend Chart */}
      <Section title="📈 Monthly Performance Trend">
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={monthly || []} barSize={18}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f3f5f7" />
            <XAxis dataKey="month" tick={{ fontSize:11, fill:'#8aaccc' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize:11, fill:'#8aaccc' }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ fontSize:11, borderRadius:8, border:'.5px solid #e3e8ef' }} />
            <Legend wrapperStyle={{ fontSize:11 }} />
            <Bar dataKey="totalLeads"     name="Leads"     fill="#3b82f6" radius={[3,3,0,0]} />
            <Bar dataKey="qualifiedLeads" name="Qualified" fill="#16A6A1" radius={[3,3,0,0]} />
            <Bar dataKey="convertedLeads" name="Converted" fill="#27ae60" radius={[3,3,0,0]} />
          </BarChart>
        </ResponsiveContainer>
      </Section>

      {/* Spend vs Revenue */}
      <Section title="💰 Marketing Spend vs Revenue (Monthly)">
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={monthly || []}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f3f5f7" />
            <XAxis dataKey="month" tick={{ fontSize:11, fill:'#8aaccc' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize:11, fill:'#8aaccc' }} axisLine={false} tickLine={false}
              tickFormatter={v => v >= 100000 ? `₹${(v/100000).toFixed(1)}L` : `₹${(v/1000).toFixed(0)}k`} />
            <Tooltip contentStyle={{ fontSize:11, borderRadius:8 }}
              formatter={(v, n) => [fmtINR(v), n]} />
            <Legend wrapperStyle={{ fontSize:11 }} />
            <Line type="monotone" dataKey="totalSpend"   name="Spend"   stroke="#e74c3c" strokeWidth={2} dot={{ r:3 }} />
            <Line type="monotone" dataKey="totalRevenue" name="Revenue" stroke="#27ae60" strokeWidth={2} dot={{ r:3 }} />
          </LineChart>
        </ResponsiveContainer>
      </Section>

      {/* Channel Performance */}
      <Section title="📡 Channel Performance Breakdown"
        action={<span style={{ fontSize:11, color:'#5a7a94' }}>Same data as Management Dashboard for identical filters</span>}>
        <ChannelTable channels={channels || []} />
      </Section>

      {/* Campaign + Sources side by side */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14, marginBottom:14 }}>
        {/* Top Campaigns */}
        <div className="mos-card">
          <div style={{ fontSize:14, fontWeight:700, color:'#142B45', marginBottom:14 }}>🏆 Campaign Performance</div>
          {!(campaigns||[]).length
            ? <div style={{ color:'#8aaccc', fontSize:12, textAlign:'center', padding:20 }}>No campaign data</div>
            : <table style={{ width:'100%', borderCollapse:'collapse', fontSize:11 }}>
                <thead>
                  <tr style={{ borderBottom:'.5px solid #e3e8ef' }}>
                    {['Campaign','Leads','Converted','Spend','ROAS'].map(h => (
                      <th key={h} style={{ padding:'6px 8px', color:'#5a7a94', fontWeight:600, textAlign:'left', fontSize:10 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(campaigns||[]).slice(0,8).map((c,i) => (
                    <tr key={c.campaignId||i} style={{ borderBottom:'.5px solid #f3f5f7' }}>
                      <td style={{ padding:'7px 8px', maxWidth:120, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', color:'#283441', fontWeight:500 }}>{c.name}</td>
                      <td style={{ padding:'7px 8px', color:'#283441' }}>{fmtNum(c.totalLeads)}</td>
                      <td style={{ padding:'7px 8px', color:'#27ae60', fontWeight:500 }}>{fmtNum(c.converted)}</td>
                      <td style={{ padding:'7px 8px', color:'#5a7a94' }}>{c.spend > 0 ? fmtINR(c.spend) : '—'}</td>
                      <td style={{ padding:'7px 8px', fontWeight:600, color: c.roas !== 'N/A' && c.roas >= 3 ? '#27ae60' : '#E9B44C' }}>
                        {c.roas !== 'N/A' ? `${c.roas}x` : 'N/A'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
          }
        </div>

        {/* Lead Sources Pie */}
        <div className="mos-card">
          <div style={{ fontSize:14, fontWeight:700, color:'#142B45', marginBottom:14 }}>🎯 Lead Source Distribution</div>
          {!(sources||[]).length
            ? <div style={{ color:'#8aaccc', fontSize:12, textAlign:'center', padding:20 }}>No source data</div>
            : <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                <ResponsiveContainer width={150} height={150}>
                  <PieChart>
                    <Pie data={(sources||[]).slice(0,6)} cx="50%" cy="50%" innerRadius={35} outerRadius={65} dataKey="total" paddingAngle={2}>
                      {(sources||[]).slice(0,6).map((_,i) => <Cell key={i} fill={COLORS[i%COLORS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={{ fontSize:10 }} formatter={(v,n)=>[v,'Leads']} />
                  </PieChart>
                </ResponsiveContainer>
                <div style={{ flex:1 }}>
                  {(sources||[]).slice(0,6).map((s,i) => (
                    <div key={s._id||i} style={{ display:'flex', alignItems:'center', gap:6, marginBottom:6 }}>
                      <span style={{ width:8, height:8, borderRadius:2, background:COLORS[i%COLORS.length], display:'inline-block', flexShrink:0 }}></span>
                      <span style={{ fontSize:11, color:'#5a7a94', flex:1, textTransform:'capitalize' }}>{s._id?.replace(/_/g,' ')||'Unknown'}</span>
                      <span style={{ fontSize:11, fontWeight:600, color:'#283441' }}>{s.total}</span>
                    </div>
                  ))}
                </div>
              </div>
          }
        </div>
      </div>

      {/* Employee Performance */}
      <Section title="👥 Employee Performance">
        {!(employees||[]).length
          ? <div style={{ color:'#8aaccc', fontSize:12, textAlign:'center', padding:20 }}>No employee performance data</div>
          : <table style={{ width:'100%', borderCollapse:'collapse', fontSize:12 }}>
              <thead>
                <tr style={{ background:'#f9fafb', borderBottom:'.5px solid #e3e8ef' }}>
                  {['Employee','Assigned','Contacted','Converted','Lost','Revenue','Conv Rate'].map(h => (
                    <th key={h} style={{ padding:'9px 12px', fontSize:11, color:'#5a7a94', fontWeight:600, textAlign:'left' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(employees||[]).slice(0,10).map((e,i) => (
                  <tr key={e._id||i} style={{ borderBottom:'.5px solid #f3f5f7', background: i%2===0 ? '#fff':'#fafbfc' }}>
                    <td style={{ padding:'9px 12px' }}>
                      <div style={{ display:'flex', alignItems:'center', gap:7 }}>
                        <div style={{ width:28, height:28, borderRadius:'50%', background:'#16A6A1', color:'#fff', fontSize:11, fontWeight:600, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                          {(e.name||'?').charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div style={{ fontSize:12, fontWeight:500, color:'#283441' }}>{e.name||'Unknown'}</div>
                          <div style={{ fontSize:10, color:'#8aaccc' }}>{e.email}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding:'9px 12px', color:'#283441' }}>{fmtNum(e.assigned)}</td>
                    <td style={{ padding:'9px 12px', color:'#283441' }}>{fmtNum(e.contacted)}</td>
                    <td style={{ padding:'9px 12px', color:'#27ae60', fontWeight:600 }}>{fmtNum(e.converted)}</td>
                    <td style={{ padding:'9px 12px', color:'#e74c3c' }}>{fmtNum(e.lost)}</td>
                    <td style={{ padding:'9px 12px', color:'#283441' }}>{e.revenue > 0 ? fmtINR(e.revenue) : '—'}</td>
                    <td style={{ padding:'9px 12px' }}>
                      <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                        <div style={{ flex:1, height:6, background:'#f3f5f7', borderRadius:3, overflow:'hidden' }}>
                          <div style={{ height:'100%', width:`${Math.min(e.convRate||0,100)}%`, background: (e.convRate||0)>=20 ? '#27ae60' : '#16A6A1', borderRadius:3 }}></div>
                        </div>
                        <span style={{ fontSize:11, color:'#283441', fontWeight:600, minWidth:36 }}>{(e.convRate||0).toFixed(1)}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
        }
      </Section>

      {/* Data Quality */}
      <Section title="🛡️ Data Quality Status">
        <div style={{ display:'grid', gridTemplateColumns:'200px 1fr', gap:20, alignItems:'center' }}>
          <div style={{ textAlign:'center' }}>
            <svg viewBox="0 0 100 100" width="120" height="120" style={{ margin:'0 auto', display:'block' }}>
              <circle cx="50" cy="50" r="40" fill="none" stroke="#f3f5f7" strokeWidth="10"/>
              <circle cx="50" cy="50" r="40" fill="none"
                stroke={dataQuality?.accuracy >= 95 ? '#27ae60' : dataQuality?.accuracy >= 80 ? '#E9B44C' : '#e74c3c'}
                strokeWidth="10"
                strokeDasharray={`${((dataQuality?.accuracy||0)/100)*251} 251`}
                strokeDashoffset="63" strokeLinecap="round"/>
              <text x="50" y="46" textAnchor="middle" style={{ fontSize:16, fontWeight:700, fill:'#283441' }}>{dataQuality?.accuracy||0}%</text>
              <text x="50" y="62" textAnchor="middle" style={{ fontSize:9, fill:'#8aaccc' }}>Data Accuracy</text>
            </svg>
            <div style={{ fontSize:12, color:'#5a7a94', marginTop:4 }}>Total: {fmtNum(dataQuality?.total)} leads</div>
          </div>
          <div>
            {(dataQuality?.issues||[]).map((issue, i) => (
              <div key={i} style={{ display:'flex', alignItems:'center', gap:10, marginBottom:10 }}>
                <div style={{ minWidth:200, fontSize:12, color:'#283441' }}>{issue.label}</div>
                <div style={{ flex:1, height:8, background:'#f3f5f7', borderRadius:4, overflow:'hidden' }}>
                  <div style={{ height:'100%', width:`${Math.min(issue.pct * 5, 100)}%`, background: issue.severity==='high' ? '#e74c3c' : issue.severity==='medium' ? '#E9B44C' : '#16A6A1', borderRadius:4 }}></div>
                </div>
                <div style={{ fontSize:12, color:'#5a7a94', minWidth:80, textAlign:'right' }}>{issue.count} ({issue.pct}%)</div>
                <span style={{ fontSize:9, padding:'2px 6px', borderRadius:3, background: issue.severity==='high'?'#FEF2F2': issue.severity==='medium'?'#FFFBEB':'#ECFDF5', color: issue.severity==='high'?'#DC2626': issue.severity==='medium'?'#B45309':'#065F46', fontWeight:600, textTransform:'uppercase' }}>
                  {issue.severity}
                </span>
              </div>
            ))}
          </div>
        </div>
      </Section>
    </div>
  );
}
