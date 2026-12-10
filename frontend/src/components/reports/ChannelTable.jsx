import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

const CHANNEL_LABELS = {
  meta_ads:'Meta Ads', google_ads:'Google Ads', linkedin_ads:'LinkedIn Ads',
  email_marketing:'Email Marketing', social_media:'Social Media',
  seo:'SEO', google_business:'Google Business', direct:'Direct', other:'Other',
};
const CHANNEL_COLORS = {
  meta_ads:'#3b82f6', google_ads:'#ef4444', linkedin_ads:'#0a66c2',
  email_marketing:'#f59e0b', social_media:'#8b5cf6', seo:'#10b981',
  google_business:'#f97316', direct:'#6b7280', other:'#9ca3af',
};

const fmtINR = (n) => typeof n === 'number' ? `₹${n.toLocaleString('en-IN')}` : '—';
const fmtNum = (n) => typeof n === 'number' ? n.toLocaleString('en-IN') : '—';

const Cell = ({ val, type = 'text' }) => {
  if (val === 'N/A' || val === null || val === undefined) return <span style={{ color:'#aab8c8', fontSize:11 }}>N/A</span>;
  if (type === 'inr')  return <span style={{ fontSize:12, color:'#283441' }}>{fmtINR(val)}</span>;
  if (type === 'pct')  return <span style={{ fontSize:12, color:'#283441' }}>{val}%</span>;
  if (type === 'roas') return <span style={{ fontSize:12, fontWeight:600, color: val >= 3 ? '#16A6A1' : val >= 1 ? '#E9B44C' : '#e74c3c' }}>{val}x</span>;
  return <span style={{ fontSize:12, color:'#283441' }}>{fmtNum(val)}</span>;
};

export default function ChannelTable({ channels = [] }) {
  if (!channels.length) return (
    <div style={{ padding:'40px 20px', textAlign:'center', color:'#8aaccc', fontSize:12 }}>
      No channel data available for this period
    </div>
  );

  const maxLeads = Math.max(...channels.map(c => c.totalLeads || 0), 1);

  return (
    <div style={{ overflowX:'auto' }}>
      <table style={{ width:'100%', borderCollapse:'collapse', fontSize:12 }}>
        <thead>
          <tr style={{ background:'#f9fafb', borderBottom:'.5px solid #e3e8ef' }}>
            {['Channel','Leads','Lead Bar','Qualified','Converted','Spend','CPL','ROAS','Conv Rate'].map(h => (
              <th key={h} style={{ padding:'10px 12px', fontSize:11, fontWeight:600, color:'#5a7a94', textAlign:'left', whiteSpace:'nowrap' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {channels.map((ch, i) => (
            <tr key={ch.channel} style={{ borderBottom:'.5px solid #f3f5f7', background: i%2===0 ? '#fff' : '#fafbfc' }}>
              <td style={{ padding:'10px 12px', whiteSpace:'nowrap' }}>
                <div style={{ display:'flex', alignItems:'center', gap:7 }}>
                  <span style={{ width:10, height:10, borderRadius:2, background: CHANNEL_COLORS[ch.channel]||'#9ca3af', display:'inline-block', flexShrink:0 }}></span>
                  <span style={{ fontSize:12, fontWeight:500, color:'#283441' }}>{CHANNEL_LABELS[ch.channel]||ch.channel}</span>
                </div>
              </td>
              <td style={{ padding:'10px 12px' }}><Cell val={ch.totalLeads}/></td>
              <td style={{ padding:'10px 12px', minWidth:100 }}>
                <div style={{ height:8, background:'#f3f5f7', borderRadius:4, overflow:'hidden' }}>
                  <div style={{ height:'100%', width:`${((ch.totalLeads||0)/maxLeads)*100}%`, background: CHANNEL_COLORS[ch.channel]||'#9ca3af', borderRadius:4 }}></div>
                </div>
              </td>
              <td style={{ padding:'10px 12px' }}><Cell val={ch.qualifiedLeads}/></td>
              <td style={{ padding:'10px 12px' }}><Cell val={ch.convertedLeads}/></td>
              <td style={{ padding:'10px 12px' }}><Cell val={ch.totalSpend} type="inr"/></td>
              <td style={{ padding:'10px 12px' }}><Cell val={ch.cpl !== 'N/A' ? ch.cpl : null} type="inr"/></td>
              <td style={{ padding:'10px 12px' }}><Cell val={ch.roas !== 'N/A' ? ch.roas : null} type="roas"/></td>
              <td style={{ padding:'10px 12px' }}><Cell val={ch.conversionRate !== 'N/A' ? ch.conversionRate : null} type="pct"/></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
