import { useState, useEffect, useCallback } from 'react';
import { googleAdsAPI } from '../../services/api';
import ChannelLayout, { MetricCard } from '../../components/channels/ChannelLayout';
import ChannelDataTable  from '../../components/channels/ChannelDataTable';
import ChannelReportForm from '../../components/channels/ChannelReportForm';
import Pagination from '../../components/common/Pagination';
import toast from 'react-hot-toast';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';

const GOOGLE_CONFIG = {
  title: 'Google Ads',
  fields: [
    { key:'reportDate',       label:'Report Date',         type:'date',   group:'General' },
    { key:'campaignName',     label:'Campaign Name',       type:'text',   group:'General' },
    { key:'campaignType',     label:'Campaign Type',       type:'select', group:'General',
      options:[{value:'search',label:'Search'},{value:'display',label:'Display'},{value:'pmax',label:'Performance Max'},{value:'video',label:'Video'},{value:'shopping',label:'Shopping'},{value:'demand_gen',label:'Demand Gen'},{value:'other',label:'Other'}], default:'search' },
    { key:'status',           label:'Status',              type:'select', group:'General',
      options:[{value:'enabled',label:'Enabled'},{value:'paused',label:'Paused'},{value:'removed',label:'Removed'}], default:'enabled' },
    { key:'budget',           label:'Budget (₹)',          type:'number', group:'Budget', default:0 },
    { key:'amountSpent',      label:'Amount Spent (₹)',    type:'number', group:'Budget', default:0 },
    { key:'impressions',      label:'Impressions',         type:'number', group:'Performance', default:0 },
    { key:'clicks',           label:'Clicks',              type:'number', group:'Performance', default:0 },
    { key:'ctr',              label:'CTR (%)',             type:'number', group:'Performance', default:0 },
    { key:'avgCpc',           label:'Avg CPC (₹)',         type:'number', group:'Performance', default:0 },
    { key:'conversions',      label:'Conversions',         type:'number', group:'Conversions', default:0 },
    { key:'conversionRate',   label:'Conv Rate (%)',       type:'number', group:'Conversions', default:0 },
    { key:'costPerConversion',label:'Cost/Conversion (₹)', type:'number', group:'Conversions', default:0 },
    { key:'searchImprShare',  label:'Search Impr. Share (%)',type:'number',group:'Conversions', default:0 },
    { key:'qualityScore',     label:'Quality Score',       type:'number', group:'Conversions' },
  ],
};

const COLUMNS = [
  { key:'reportDate',       label:'Date',         type:'date' },
  { key:'campaignName',     label:'Campaign',     type:'text' },
  { key:'campaignType',     label:'Type',         type:'text' },
  { key:'status',           label:'Status',       type:'status' },
  { key:'amountSpent',      label:'Spend (₹)',    type:'inr' },
  { key:'impressions',      label:'Impressions',  type:'num' },
  { key:'clicks',           label:'Clicks',       type:'num' },
  { key:'ctr',              label:'CTR %',        type:'pct' },
  { key:'avgCpc',           label:'Avg CPC (₹)',  type:'inr' },
  { key:'conversions',      label:'Conversions',  type:'num' },
  { key:'costPerConversion',label:'CPA (₹)',      type:'inr' },
];

export default function GoogleAdsPage() {
  const [reports,setReports]=useState([]);
  const [summary,setSummary]=useState(null);
  const [trend,  setTrend]  =useState([]);
  const [loading,setLoading]=useState(false);
  const [modal,  setModal]  =useState(false);
  const [editing,setEditing]=useState(null);
  const [saving, setSaving] =useState(false);
  const [page,   setPage]   =useState(1);
  const [total,  setTotal]  =useState(0);
  const [period, setPeriod] =useState('last_30_days');
  const [sDate,  setSDate]  =useState('');
  const [eDate,  setEDate]  =useState('');

  const params = { period, ...(period==='custom'?{startDate:sDate,endDate:eDate}:{}) };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [r,s,t] = await Promise.all([
        googleAdsAPI.getAll({...params,page,limit:25}),
        googleAdsAPI.getSummary(params),
        googleAdsAPI.getTrend(params),
      ]);
      setReports(r.data.data||[]); setTotal(r.data.pagination?.total||0);
      setSummary(s.data.data); setTrend(t.data.data?.trend||[]);
    } catch(e) { toast.error('Failed to load Google Ads data'); }
    finally { setLoading(false); }
  }, [period,sDate,eDate,page]);

  useEffect(()=>{load();},[load]);

  const handlePeriod=(p)=>{if(p.period)setPeriod(p.period);if(p.startDate!==undefined)setSDate(p.startDate);if(p.endDate!==undefined)setEDate(p.endDate);};

  const handleSubmit=async(payload)=>{
    setSaving(true);
    try {
      if(editing){await googleAdsAPI.update(editing._id,payload);toast.success('Report updated!');}
      else{await googleAdsAPI.create(payload);toast.success('Report added!');}
      setModal(false);setEditing(null);load();
    }catch(e){toast.error(e.message||'Save failed');}finally{setSaving(false);}
  };

  const handleDelete=async(row)=>{
    if(!window.confirm('Delete this report?'))return;
    try{await googleAdsAPI.delete(row._id);toast.success('Deleted');load();}catch(e){toast.error('Delete failed');}
  };

  const S=summary||{};
  return (
    <ChannelLayout title="Google Ads" icon="🔍" color="#4285F4"
      onAdd={()=>{setEditing(null);setModal(true);}} onRefresh={load}
      period={period} startDate={sDate} endDate={eDate} onPeriod={handlePeriod}
      exportParams={{...params,type:'channel'}}>

      <div style={{display:'grid',gridTemplateColumns:'repeat(6,1fr)',gap:10,marginBottom:14}}>
        <MetricCard label="Total Spend"   value={S.totalSpend}       type="inr" color="#4285F4"/>
        <MetricCard label="Impressions"   value={S.totalImpressions} type="num"/>
        <MetricCard label="Clicks"        value={S.totalClicks}      type="num"/>
        <MetricCard label="CTR"           value={S.ctr}              type="pct"/>
        <MetricCard label="CPC (₹)"       value={S.cpc}              type="inr"/>
        <MetricCard label="Conversions"   value={S.totalConversions} type="num" color="#16A6A1"/>
      </div>

      {trend.length>0&&(
        <div className="mos-card" style={{marginBottom:14}}>
          <div style={{fontSize:13,fontWeight:700,color:'#142B45',marginBottom:12}}>📈 Monthly Google Ads Trend</div>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f5f7"/>
              <XAxis dataKey="_id" tick={{fontSize:10,fill:'#8aaccc'}} axisLine={false} tickLine={false}/>
              <YAxis tick={{fontSize:10,fill:'#8aaccc'}} axisLine={false} tickLine={false}/>
              <Tooltip contentStyle={{fontSize:11,borderRadius:8}}/>
              <Legend wrapperStyle={{fontSize:11}}/>
              <Line type="monotone" dataKey="clicks"  name="Clicks"  stroke="#4285F4" strokeWidth={2} dot={{r:3}}/>
              <Line type="monotone" dataKey="leads"   name="Leads"   stroke="#16A6A1" strokeWidth={2} dot={{r:3}}/>
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <div style={{background:'#FFF7ED',border:'.5px solid #FDE68A',borderRadius:8,padding:'10px 14px',fontSize:11,color:'#92400E',marginBottom:12}}>
        ℹ️ <strong>Integration Note:</strong> Live Google Ads data requires Google Ads API credentials. Currently showing manually entered / CSV-imported data. Configure in <strong>Settings → Integrations</strong>.
      </div>

      <ChannelDataTable columns={COLUMNS} data={reports} loading={loading}
        onEdit={(r)=>{setEditing(r);setModal(true);}} onDelete={handleDelete}/>
      <Pagination page={page} pages={Math.ceil(total/25)} total={total} limit={25} onPage={setPage}/>
      {modal&&<ChannelReportForm config={GOOGLE_CONFIG} initialData={editing}
        onSubmit={handleSubmit} onClose={()=>{setModal(false);setEditing(null);}} saving={saving}/>}
    </ChannelLayout>
  );
}
