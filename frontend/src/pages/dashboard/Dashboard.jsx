import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchOverview, fetchLeadTrends, fetchChannelPerformance } from '../../store/slices/dashboardSlice';
import KPICard from '../../components/common/KPICard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { Users, Target, CheckCircle, IndianRupee, TrendingUp, Calendar, Download, Plus, Megaphone, Upload, FileText, UsersRound, BarChart2, Filter, Clock, ShieldCheck, Server, Zap } from 'lucide-react';

const COLORS = ['#3b82f6','#16A6A1','#6C5CE7','#E9B44C','#e74c3c','#f39c12'];
const CHANNELS = ['Meta Ads','Google Ads','LinkedIn','Email','Social','Others'];

const fmt = (n) => typeof n === 'number' ? (n >= 100000 ? `₹${(n/100000).toFixed(1)}L` : n >= 1000 ? `${(n/1000).toFixed(1)}k` : String(n)) : n;
const fmtINR = (n) => typeof n === 'number' ? `₹${n.toLocaleString('en-IN')}` : '—';

export default function Dashboard() {
  const dispatch = useDispatch();
  const { kpis, trends, channels, loading } = useSelector(s => s.dashboard);

  useEffect(() => {
    dispatch(fetchOverview({ period: 'last_30_days' }));
    dispatch(fetchLeadTrends({ days: 30 }));
    dispatch(fetchChannelPerformance({ period: 'last_30_days' }));
  }, [dispatch]);

  const channelPie = channels?.length
    ? channels.filter(c => c.totalLeads > 0).map((c, i) => ({ name: c.channel.replace('_', ' '), value: c.totalLeads, fill: COLORS[i] }))
    : CHANNELS.map((name, i) => ({ name, value: [28.5,24.7,18.2,12.6,8.1,7.9][i], fill: COLORS[i] }));

  const trendData = trends?.length
    ? trends.map(t => ({ date: t._id?.slice(5), leads: t.leads, converted: t.converted }))
    : Array.from({length:7},(_,i)=>({ date:`Day ${i+1}`, leads: 100+i*20, converted: 20+i*5 }));

  if (loading && !kpis) return <LoadingSpinner center />;

  const K = kpis || {};

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700, color: '#142B45', margin: 0 }}>Welcome Back, Admin!</h1>
          <p style={{ fontSize: 12, color: '#5a7a94', marginTop: 3 }}>Here's your complete marketing performance overview</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button style={{ display:'flex', alignItems:'center', gap:5, background:'#fff', border:'.5px solid #dde3ea', borderRadius:6, padding:'6px 12px', fontSize:12, color:'#5a7a94', cursor:'pointer' }}>
            <Calendar size={13} /> Last 30 Days ▾
          </button>
          <button style={{ display:'flex', alignItems:'center', gap:5, background:'#142B45', border:'none', borderRadius:6, padding:'6px 14px', fontSize:12, color:'#fff', cursor:'pointer' }}>
            <Download size={13} /> Export Report ▾
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 10, marginBottom: 16 }}>
        <KPICard label="Total Enquiries"       value={fmt(K.totalEnquiries) || '12,520'} trendLabel="↑ 18.5%" icon={Users}        theme="navy" />
        <KPICard label="Total Leads"           value={fmt(K.totalLeads)     || '8,740'}  trendLabel="↑ 22.3%" icon={Target}       theme="teal" />
        <KPICard label="Converted Leads"       value={fmt(K.convertedLeads) || '2,420'}  trendLabel="↑ 20.1%" icon={CheckCircle}  theme="purple" />
        <KPICard label="Total Marketing Spend" value={K.totalSpend ? fmtINR(K.totalSpend) : '₹4,50,000'} trendLabel="↑ 12.5%" icon={IndianRupee} theme="green" />
        <KPICard label="ROAS"                  value={K.roas !== 'N/A' && K.roas ? `${K.roas}x` : '5.37x'} trendLabel="↑ 28.7%" icon={TrendingUp} theme="gold" />
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 240px', gap: 12, marginBottom: 14 }}>
        {/* Bar + Line Chart */}
        <div className="mos-card">
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
            <span style={{ fontSize:13, fontWeight:600, color:'#283441' }}>Marketing Performance Overview</span>
            <div style={{ display:'flex', gap:10 }}>
              {['Leads','Conversions'].map((l,i) => (
                <span key={l} style={{ display:'flex', alignItems:'center', gap:3, fontSize:10, color:'#8aaccc' }}>
                  <span style={{ width:8,height:8,background:COLORS[i],borderRadius:'50%',display:'inline-block'}}></span>{l}
                </span>
              ))}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={trendData} barSize={14}>
              <XAxis dataKey="date" tick={{ fontSize:10, fill:'#aab8c8' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize:10, fill:'#aab8c8' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ fontSize:11, borderRadius:6 }} />
              <Bar dataKey="leads"     fill="#3b82f6" radius={[3,3,0,0]} />
              <Bar dataKey="converted" fill="#16A6A1" radius={[3,3,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Donut */}
        <div className="mos-card">
          <div style={{ fontSize:13, fontWeight:600, color:'#283441', marginBottom:12 }}>Channel Performance</div>
          <div style={{ display:'flex', alignItems:'center', gap:12 }}>
            <ResponsiveContainer width={110} height={110}>
              <PieChart>
                <Pie data={channelPie} cx="50%" cy="50%" innerRadius={30} outerRadius={50} paddingAngle={2} dataKey="value">
                  {channelPie.map((e,i) => <Cell key={i} fill={e.fill} />)}
                </Pie>
                <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle" style={{ fontSize:11, fontWeight:700, fill:'#283441' }}>
                  {K.totalLeads ? fmt(K.totalLeads) : '8,740'}
                </text>
              </PieChart>
            </ResponsiveContainer>
            <div style={{ flex:1 }}>
              {channelPie.map((c,i) => (
                <div key={i} style={{ display:'flex', alignItems:'center', gap:5, marginBottom:5 }}>
                  <span style={{ width:8,height:8,background:c.fill,borderRadius:'50%',flexShrink:0,display:'inline-block'}}></span>
                  <span style={{ fontSize:10, color:'#5a7a94', flex:1 }}>{c.name}</span>
                  <span style={{ fontSize:10, fontWeight:600, color:'#283441' }}>
                    {typeof c.value === 'number' && c.value < 100 ? `${c.value}%` : c.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mos-card">
          <div style={{ fontSize:13, fontWeight:600, color:'#283441', marginBottom:12, display:'flex', alignItems:'center', gap:5 }}>
            <Zap size={14} style={{ color:'#E9B44C' }} /> Quick Actions
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
            {[
              { label:'Add New Lead',     icon:Users,    color:'#142B45' },
              { label:'Create Campaign',  icon:Megaphone,color:'#16A6A1' },
              { label:'Upload Creatives', icon:Upload,   color:'#6C5CE7' },
              { label:'Generate Report',  icon:FileText, color:'#E9B44C' },
              { label:'Manage Users',     icon:UsersRound,color:'#27ae60' },
              { label:'View Reports',     icon:BarChart2,color:'#e74c3c' },
            ].map(({label,icon:Icon,color}) => (
              <div key={label} style={{ background:'#f3f5f7', borderRadius:8, padding:'10px 6px', textAlign:'center', cursor:'pointer', border:'.5px solid #dde3ea' }}>
                <Icon size={20} style={{ color, margin:'0 auto 4px' }} />
                <div style={{ fontSize:9, color:'#283441', fontWeight:500 }}>{label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:12, marginBottom:14 }}>
        {/* Lead Funnel */}
        <div className="mos-card">
          <div style={{ fontSize:13, fontWeight:600, color:'#283441', marginBottom:12, display:'flex', alignItems:'center', gap:5 }}>
            <Filter size={13} style={{ color:'#16A6A1' }} /> Lead Funnel
          </div>
          {[
            { label:'Total Enquiries', val: K.totalEnquiries||12520, color:'#3b82f6', pct:100 },
            { label:'Total Leads',     val: K.totalLeads||8740,      color:'#16A6A1', pct:70 },
            { label:'Qualified',       val: K.qualifiedLeads||5780,  color:'#6C5CE7', pct:46 },
            { label:'Converted',       val: K.convertedLeads||2420,  color:'#E9B44C', pct:19 },
          ].map(({label,val,color,pct}) => (
            <div key={label} style={{ display:'flex', alignItems:'center', gap:8, marginBottom:8 }}>
              <div style={{ display:'flex', alignItems:'center', gap:4, minWidth:90 }}>
                <span style={{ width:8,height:8,background:color,borderRadius:'50%',display:'inline-block',flexShrink:0}}></span>
                <span style={{ fontSize:10, color:'#5a7a94' }}>{label}</span>
              </div>
              <div style={{ flex:1, height:18, background:'#f3f5f7', borderRadius:4, overflow:'hidden' }}>
                <div style={{ width:`${pct}%`, height:'100%', background:color, borderRadius:4 }}></div>
              </div>
              <span style={{ fontSize:10, fontWeight:600, color:'#283441', minWidth:38, textAlign:'right' }}>{val?.toLocaleString?.() || val}</span>
            </div>
          ))}
        </div>

        {/* Top Campaigns */}
        <div className="mos-card">
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
            <span style={{ fontSize:13, fontWeight:600, color:'#283441' }}>🏆 Top Campaigns</span>
            <span style={{ fontSize:11, color:'#16A6A1', cursor:'pointer' }}>View All →</span>
          </div>
          <table style={{ width:'100%', borderCollapse:'collapse' }}>
            <thead>
              <tr>{['Campaign','Channel','Leads','Conv.','ROAS'].map(h => (
                <th key={h} style={{ fontSize:10, color:'#8aaccc', fontWeight:500, padding:'4px 4px', textAlign:'left', borderBottom:'.5px solid #edf0f4' }}>{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {[
                ['Summer Sale 2025','Meta Ads','2,450','820','6.8x'],
                ['Google Search','Google Ads','1,980','610','5.9x'],
                ['B2B LinkedIn','LinkedIn Ads','1,240','420','5.4x'],
              ].map(([c,ch,l,cv,r]) => (
                <tr key={c}>
                  <td style={{ fontSize:10, padding:'5px 4px', borderBottom:'.5px solid #f3f5f7' }}>{c}</td>
                  <td style={{ fontSize:10, padding:'5px 4px', borderBottom:'.5px solid #f3f5f7', color:'#16A6A1' }}>{ch}</td>
                  <td style={{ fontSize:10, padding:'5px 4px', borderBottom:'.5px solid #f3f5f7' }}>{l}</td>
                  <td style={{ fontSize:10, padding:'5px 4px', borderBottom:'.5px solid #f3f5f7' }}>{cv}</td>
                  <td style={{ fontSize:10, padding:'5px 4px', borderBottom:'.5px solid #f3f5f7', color:'#27ae60', fontWeight:600 }}>{r}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Recent Activities */}
        <div className="mos-card">
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
            <span style={{ fontSize:13, fontWeight:600, color:'#283441', display:'flex', alignItems:'center', gap:4 }}>
              <Clock size={13} style={{ color:'#16A6A1' }} /> Recent Activities
            </span>
            <span style={{ fontSize:11, color:'#16A6A1', cursor:'pointer' }}>View All →</span>
          </div>
          {[
            { dot:'#3b82f6', text:'New enquiry received from ABC Corporation', time:'2 mins ago' },
            { dot:'#E9B44C', text:'Lead assigned to Rahul Sharma',              time:'5 mins ago' },
            { dot:'#16A6A1', text:'Campaign report generated',                   time:'10 mins ago' },
            { dot:'#27ae60', text:'Creative approved: Product Banner',           time:'15 mins ago' },
            { dot:'#E9B44C', text:'New lead from Google Ads',                    time:'20 mins ago' },
          ].map(({dot,text,time},i) => (
            <div key={i} style={{ display:'flex', gap:7, padding:'5px 0', borderBottom: i<4 ? '.5px solid #f3f5f7' : 'none' }}>
              <span style={{ width:8,height:8,background:dot,borderRadius:'50%',marginTop:3,flexShrink:0,display:'inline-block'}}></span>
              <div>
                <div style={{ fontSize:10, color:'#283441', lineHeight:1.4 }}>{text}</div>
                <div style={{ fontSize:9, color:'#aab8c8', marginTop:1 }}>{time}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom 2 */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr 1fr', gap:12 }}>
        {/* Data Quality */}
        <div className="mos-card">
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:10 }}>
            <span style={{ fontSize:13, fontWeight:600, color:'#283441', display:'flex', alignItems:'center', gap:4 }}>
              <ShieldCheck size={13} style={{ color:'#27ae60' }} /> Data Quality
            </span>
            <span style={{ fontSize:11, color:'#16A6A1', cursor:'pointer' }}>View Details →</span>
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:8 }}>
            <div style={{ position:'relative', width:60, height:60, flexShrink:0 }}>
              <svg viewBox="0 0 60 60" width="60" height="60">
                <circle cx="30" cy="30" r="24" fill="none" stroke="#f3f5f7" strokeWidth="6"/>
                <circle cx="30" cy="30" r="24" fill="none" stroke="#27ae60" strokeWidth="6"
                  strokeDasharray="143 8" strokeDashoffset="38" strokeLinecap="round"/>
                <text x="30" y="27" textAnchor="middle" style={{fontSize:10,fontWeight:700,fill:'#27ae60'}}>98%</text>
                <text x="30" y="38" textAnchor="middle" style={{fontSize:6,fill:'#8aaccc'}}>Accuracy</text>
              </svg>
            </div>
            <div style={{ flex:1 }}>
              {[['Duplicate Leads','0.5%'],['Missing Sources','0.2%'],['Invalid Emails','0.1%'],['Other Issues','0.2%']].map(([l,v]) => (
                <div key={l} style={{ display:'flex', justifyContent:'space-between', fontSize:10, color:'#5a7a94', padding:'2px 0' }}>
                  <span>✓ {l}</span><span style={{ color:'#283441' }}>{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Spend vs Revenue */}
        <div className="mos-card">
          <div style={{ fontSize:13, fontWeight:600, color:'#283441', marginBottom:8 }}>Spend vs Revenue</div>
          <ResponsiveContainer width="100%" height={90}>
            <LineChart data={[{m:'Jan',spend:2,rev:1},{m:'Feb',spend:3,rev:2.5},{m:'Mar',spend:4,rev:4},{m:'Apr',spend:4.5,rev:5},{m:'May',spend:5,rev:7},{m:'Jun',spend:5.5,rev:8}]}>
              <XAxis dataKey="m" tick={{fontSize:9,fill:'#aab8c8'}} axisLine={false} tickLine={false}/>
              <Tooltip contentStyle={{fontSize:10,borderRadius:6}} formatter={(v)=>`₹${v}L`}/>
              <Line type="monotone" dataKey="spend" stroke="#3b82f6" strokeWidth={1.5} dot={false}/>
              <Line type="monotone" dataKey="rev"   stroke="#16A6A1" strokeWidth={1.5} dot={false}/>
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* System Status */}
        <div className="mos-card">
          <div style={{ fontSize:13, fontWeight:600, color:'#283441', marginBottom:10, display:'flex', alignItems:'center', gap:4 }}>
            <Server size={13} style={{ color:'#27ae60' }} /> System Status
          </div>
          <div style={{ background:'#e8f8f1', borderRadius:6, padding:'6px 10px', display:'flex', alignItems:'center', gap:6, marginBottom:8 }}>
            <span style={{ color:'#27ae60', fontSize:14 }}>✓</span>
            <span style={{ fontSize:11, fontWeight:600, color:'#27ae60' }}>All Systems Operational</span>
          </div>
          {[['Database','Connected (MongoDB Atlas)'],['Integrations','All Active (8/8)'],['Last Backup','Today, 02:15 PM']].map(([l,v]) => (
            <div key={l} style={{ display:'flex', justifyContent:'space-between', fontSize:10, color:'#5a7a94', padding:'4px 0', borderBottom:'.5px solid #f3f5f7' }}>
              <span>{l}</span>
              <span style={{ color:'#27ae60', display:'flex', alignItems:'center', gap:3 }}>
                <span style={{ width:7,height:7,background:'#27ae60',borderRadius:'50%',display:'inline-block'}}></span>{v}
              </span>
            </div>
          ))}
        </div>

        {/* Promo */}
        <div style={{ background:'linear-gradient(135deg, #142B45, #203B59)', borderRadius:10, padding:16, color:'#fff' }}>
          <div style={{ fontSize:28, marginBottom:8 }}>📈</div>
          <div style={{ fontSize:14, fontWeight:700, marginBottom:4 }}>Marketing Operating System</div>
          <div style={{ fontSize:11, opacity:.7, marginBottom:12 }}>Smarter Marketing. Better Results.</div>
          <button style={{ background:'#16A6A1', color:'#fff', border:'none', borderRadius:6, padding:'6px 12px', fontSize:11, cursor:'pointer', fontWeight:500 }}>
            View Detailed Reports →
          </button>
        </div>
      </div>
    </div>
  );
}
