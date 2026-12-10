import { useState, useEffect, useCallback } from 'react';
import { metaAdsAPI } from '../../services/api';
import ChannelLayout, { MetricCard } from '../../components/channels/ChannelLayout';
import ChannelDataTable from '../../components/channels/ChannelDataTable';
import ChannelReportForm from '../../components/channels/ChannelReportForm';
import Pagination from '../../components/common/Pagination';
import toast from 'react-hot-toast';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';

const META_CONFIG = {
  title: 'Meta Ads',
  fields: [
    { key:'reportDate',    label:'Report Date',      type:'date',   group:'General', span:1 },
    { key:'campaignName',  label:'Campaign Name',     type:'text',   group:'General', span:1 },
    { key:'adSet',         label:'Ad Set',            type:'text',   group:'General', span:1 },
    { key:'adName',        label:'Ad Name',           type:'text',   group:'General', span:1 },
    { key:'status',        label:'Status',            type:'select', group:'General', span:1,
      options:[{value:'active',label:'Active'},{value:'paused',label:'Paused'},{value:'archived',label:'Archived'}], default:'active' },
    { key:'objective',     label:'Objective',         type:'text',   group:'General', span:1 },
    { key:'dailyBudget',   label:'Daily Budget (₹)',   type:'number', group:'Budget', default:0 },
    { key:'totalBudget',   label:'Total Budget (₹)',   type:'number', group:'Budget', default:0 },
    { key:'amountSpent',   label:'Amount Spent (₹)',   type:'number', group:'Budget', default:0 },
    { key:'impressions',   label:'Impressions',       type:'number', group:'Reach',  default:0 },
    { key:'reach',         label:'Reach',             type:'number', group:'Reach',  default:0 },
    { key:'frequency',     label:'Frequency',         type:'number', group:'Reach',  default:0 },
    { key:'linkClicks',    label:'Link Clicks',       type:'number', group:'Clicks', default:0 },
    { key:'ctr',           label:'CTR (%)',           type:'number', group:'Clicks', default:0 },
    { key:'cpc',           label:'CPC (₹)',           type:'number', group:'Clicks', default:0 },
    { key:'cpm',           label:'CPM (₹)',           type:'number', group:'Clicks', default:0 },
    { key:'leads',         label:'Leads',             type:'number', group:'Conversions', default:0 },
    { key:'conversions',   label:'Conversions',       type:'number', group:'Conversions', default:0 },
    { key:'costPerLead',   label:'Cost Per Lead (₹)', type:'number', group:'Conversions', default:0 },
    { key:'targetLocation',label:'Target Location',   type:'text',   group:'Audience', span:1 },
    { key:'targetAudience',label:'Target Audience',   type:'text',   group:'Audience', span:1 },
    { key:'placement',     label:'Placement',         type:'text',   group:'Audience', span:1 },
  ],
};

const COLUMNS = [
  { key:'reportDate',  label:'Date',         type:'date' },
  { key:'campaignName',label:'Campaign',     type:'text' },
  { key:'adSet',       label:'Ad Set',       type:'text' },
  { key:'status',      label:'Status',       type:'status' },
  { key:'amountSpent', label:'Spend (₹)',    type:'inr' },
  { key:'impressions', label:'Impressions',  type:'num' },
  { key:'linkClicks',  label:'Clicks',       type:'num' },
  { key:'ctr',         label:'CTR %',        type:'pct' },
  { key:'cpc',         label:'CPC (₹)',      type:'inr' },
  { key:'leads',       label:'Leads',        type:'num' },
  { key:'costPerLead', label:'CPL (₹)',      type:'inr' },
  { key:'conversions', label:'Conversions',  type:'num' },
];

export default function MetaAdsPage() {
  const [reports, setReports] = useState([]);
  const [summary, setSummary] = useState(null);
  const [trend,   setTrend]   = useState([]);
  const [loading, setLoading] = useState(false);
  const [modal,   setModal]   = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving,  setSaving]  = useState(false);
  const [page,    setPage]    = useState(1);
  const [total,   setTotal]   = useState(0);
  const [period,  setPeriod]  = useState('last_30_days');
  const [sDate,   setSDate]   = useState('');
  const [eDate,   setEDate]   = useState('');

  const params = { period, ...(period==='custom'?{startDate:sDate,endDate:eDate}:{}) };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [r, s, t] = await Promise.all([
        metaAdsAPI.getAll({ ...params, page, limit:25 }),
        metaAdsAPI.getSummary(params),
        metaAdsAPI.getTrend(params),
      ]);
      setReports(r.data.data||[]);
      setTotal(r.data.pagination?.total||0);
      setSummary(s.data.data);
      setTrend(t.data.data?.trend||[]);
    } catch(e) { toast.error('Failed to load Meta Ads data'); }
    finally { setLoading(false); }
  }, [period, sDate, eDate, page]);

  useEffect(() => { load(); }, [load]);

  const handlePeriod = (p) => {
    if(p.period) setPeriod(p.period);
    if(p.startDate!==undefined) setSDate(p.startDate);
    if(p.endDate!==undefined)   setEDate(p.endDate);
  };

  const handleSubmit = async (payload) => {
    setSaving(true);
    try {
      if (editing) { await metaAdsAPI.update(editing._id, payload); toast.success('Report updated!'); }
      else         { await metaAdsAPI.create(payload);              toast.success('Report added!'); }
      setModal(false); setEditing(null); load();
    } catch(e) { toast.error(e.message||'Save failed'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (row) => {
    if (!window.confirm(`Delete this report?`)) return;
    try { await metaAdsAPI.delete(row._id); toast.success('Deleted'); load(); }
    catch(e) { toast.error('Delete failed'); }
  };

  const S = summary || {};
  const fmtINR = (n) => typeof n==='number'?`₹${n.toLocaleString('en-IN')}`:'—';

  return (
    <ChannelLayout title="Meta Ads" icon="📘" color="#1877F2"
      onAdd={() => { setEditing(null); setModal(true); }}
      onRefresh={load}
      period={period} startDate={sDate} endDate={eDate} onPeriod={handlePeriod}
      exportParams={{ ...params, type:'channel' }}>

      {/* Summary Metrics */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(6,1fr)', gap:10, marginBottom:14 }}>
        <MetricCard label="Total Spend"   value={S.totalSpend}       type="inr" color="#1877F2"/>
        <MetricCard label="Impressions"   value={S.totalImpressions} type="num"/>
        <MetricCard label="Link Clicks"   value={S.totalClicks}      type="num"/>
        <MetricCard label="CTR"           value={S.ctr}              type="pct"/>
        <MetricCard label="Leads"         value={S.totalLeads}       type="num" color="#16A6A1"/>
        <MetricCard label="CPL (₹)"       value={S.cpl}              type="inr"/>
      </div>

      {/* Trend Chart */}
      {trend.length > 0 && (
        <div className="mos-card" style={{ marginBottom:14 }}>
          <div style={{ fontSize:13, fontWeight:700, color:'#142B45', marginBottom:12 }}>📊 Monthly Meta Ads Performance</div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f5f7"/>
              <XAxis dataKey="_id" tick={{fontSize:10,fill:'#8aaccc'}} axisLine={false} tickLine={false}/>
              <YAxis tick={{fontSize:10,fill:'#8aaccc'}} axisLine={false} tickLine={false}/>
              <Tooltip contentStyle={{fontSize:11,borderRadius:8}} formatter={(v,n)=>[n.includes('spend')?fmtINR(v):v.toLocaleString(), n]}/>
              <Legend wrapperStyle={{fontSize:11}}/>
              <Bar dataKey="spend"  name="Spend (₹)" fill="#1877F2" radius={[3,3,0,0]}/>
              <Bar dataKey="leads"  name="Leads"      fill="#16A6A1" radius={[3,3,0,0]}/>
              <Bar dataKey="clicks" name="Clicks"     fill="#E9B44C" radius={[3,3,0,0]}/>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Data Notice */}
      <div style={{ background:'#EFF6FF', border:'.5px solid #BFDBFE', borderRadius:8, padding:'10px 14px', fontSize:11, color:'#1D4ED8', marginBottom:12 }}>
        ℹ️ <strong>Integration Note:</strong> Live Meta Ads data requires Meta Marketing API credentials. Currently showing manually entered / CSV-imported data. Configure API in <strong>Settings → Integrations</strong>.
      </div>

      {/* Table */}
      <ChannelDataTable
        columns={COLUMNS} data={reports} loading={loading}
        onEdit={(r) => { setEditing(r); setModal(true); }}
        onDelete={handleDelete}/>

      <Pagination page={page} pages={Math.ceil(total/25)} total={total} limit={25} onPage={setPage}/>

      {modal && (
        <ChannelReportForm config={META_CONFIG} initialData={editing}
          onSubmit={handleSubmit} onClose={() => { setModal(false); setEditing(null); }} saving={saving}/>
      )}
    </ChannelLayout>
  );
}
