import { useState, useEffect, useCallback } from 'react';
import { linkedinAdsAPI } from '../../services/api';
import ChannelLayout, { MetricCard } from '../../components/channels/ChannelLayout';
import ChannelDataTable  from '../../components/channels/ChannelDataTable';
import ChannelReportForm from '../../components/channels/ChannelReportForm';
import Pagination from '../../components/common/Pagination';
import toast from 'react-hot-toast';

const LI_CONFIG = {
  title:'LinkedIn Ads',
  fields:[
    {key:'reportDate',      label:'Report Date',       type:'date',  group:'General'},
    {key:'campaignName',    label:'Campaign Name',     type:'text',  group:'General'},
    {key:'campaignGroup',   label:'Campaign Group',    type:'text',  group:'General'},
    {key:'objective',       label:'Objective',         type:'text',  group:'General'},
    {key:'targetIndustry',  label:'Target Industry',   type:'text',  group:'Targeting'},
    {key:'jobTitles',       label:'Job Titles',        type:'text',  group:'Targeting'},
    {key:'companySize',     label:'Company Size',      type:'text',  group:'Targeting'},
    {key:'location',        label:'Location',          type:'text',  group:'Targeting'},
    {key:'budget',          label:'Budget (₹)',        type:'number',group:'Budget',default:0},
    {key:'amountSpent',     label:'Amount Spent (₹)',  type:'number',group:'Budget',default:0},
    {key:'impressions',     label:'Impressions',       type:'number',group:'Performance',default:0},
    {key:'clicks',          label:'Clicks',            type:'number',group:'Performance',default:0},
    {key:'ctr',             label:'CTR (%)',           type:'number',group:'Performance',default:0},
    {key:'cpc',             label:'CPC (₹)',           type:'number',group:'Performance',default:0},
    {key:'leads',           label:'Leads',             type:'number',group:'Conversions',default:0},
    {key:'leadFormSubmits', label:'Lead Form Submits', type:'number',group:'Conversions',default:0},
    {key:'cpl',             label:'CPL (₹)',           type:'number',group:'Conversions',default:0},
    {key:'conversionRate',  label:'Conv Rate (%)',     type:'number',group:'Conversions',default:0},
  ],
};

const COLUMNS=[
  {key:'reportDate',    label:'Date',          type:'date'},
  {key:'campaignName',  label:'Campaign',      type:'text'},
  {key:'targetIndustry',label:'Industry',      type:'text'},
  {key:'amountSpent',   label:'Spend (₹)',     type:'inr'},
  {key:'impressions',   label:'Impressions',   type:'num'},
  {key:'clicks',        label:'Clicks',        type:'num'},
  {key:'ctr',           label:'CTR %',         type:'pct'},
  {key:'leads',         label:'Leads',         type:'num'},
  {key:'leadFormSubmits',label:'Form Submits', type:'num'},
  {key:'cpl',           label:'CPL (₹)',       type:'inr'},
];

export default function LinkedInAdsPage() {
  const [reports,setReports]=useState([]);
  const [summary,setSummary]=useState(null);
  const [loading,setLoading]=useState(false);
  const [modal,  setModal]  =useState(false);
  const [editing,setEditing]=useState(null);
  const [saving, setSaving] =useState(false);
  const [page,   setPage]   =useState(1);
  const [total,  setTotal]  =useState(0);
  const [period, setPeriod] =useState('last_30_days');
  const [sDate,  setSDate]  =useState('');
  const [eDate,  setEDate]  =useState('');

  const params={period,...(period==='custom'?{startDate:sDate,endDate:eDate}:{})};

  const load=useCallback(async()=>{
    setLoading(true);
    try{
      const [r,s]=await Promise.all([linkedinAdsAPI.getAll({...params,page,limit:25}),linkedinAdsAPI.getSummary(params)]);
      setReports(r.data.data||[]);setTotal(r.data.pagination?.total||0);setSummary(s.data.data);
    }catch(e){toast.error('Failed to load LinkedIn Ads data');}finally{setLoading(false);}
  },[period,sDate,eDate,page]);

  useEffect(()=>{load();},[load]);
  const handlePeriod=(p)=>{if(p.period)setPeriod(p.period);if(p.startDate!==undefined)setSDate(p.startDate);if(p.endDate!==undefined)setEDate(p.endDate);};
  const handleSubmit=async(payload)=>{setSaving(true);try{if(editing){await linkedinAdsAPI.update(editing._id,payload);toast.success('Updated!');}else{await linkedinAdsAPI.create(payload);toast.success('Added!');}setModal(false);setEditing(null);load();}catch(e){toast.error('Save failed');}finally{setSaving(false);}};
  const handleDelete=async(row)=>{if(!window.confirm('Delete?'))return;try{await linkedinAdsAPI.delete(row._id);toast.success('Deleted');load();}catch(e){toast.error('Delete failed');}};

  const S=summary||{};
  return (
    <ChannelLayout title="LinkedIn Ads" icon="💼" color="#0A66C2"
      onAdd={()=>{setEditing(null);setModal(true);}} onRefresh={load}
      period={period} startDate={sDate} endDate={eDate} onPeriod={handlePeriod}
      exportParams={{...params,type:'channel'}}>

      <div style={{display:'grid',gridTemplateColumns:'repeat(5,1fr)',gap:10,marginBottom:14}}>
        <MetricCard label="Total Spend"   value={S.totalSpend}       type="inr" color="#0A66C2"/>
        <MetricCard label="Impressions"   value={S.totalImpressions} type="num"/>
        <MetricCard label="Clicks"        value={S.totalClicks}      type="num"/>
        <MetricCard label="Leads"         value={S.totalLeads}       type="num" color="#16A6A1"/>
        <MetricCard label="CPL (₹)"       value={S.cpl}              type="inr"/>
      </div>

      <div style={{background:'#EEF2FF',border:'.5px solid #A5B4FC',borderRadius:8,padding:'10px 14px',fontSize:11,color:'#3730A3',marginBottom:12}}>
        ℹ️ <strong>B2B Focus:</strong> LinkedIn Ads are ideal for targeting decision-makers. CPL is typically higher but lead quality is superior. Configure LinkedIn API in <strong>Settings → Integrations</strong> for live sync.
      </div>

      <ChannelDataTable columns={COLUMNS} data={reports} loading={loading}
        onEdit={(r)=>{setEditing(r);setModal(true);}} onDelete={handleDelete}/>
      <Pagination page={page} pages={Math.ceil(total/25)} total={total} limit={25} onPage={setPage}/>
      {modal&&<ChannelReportForm config={LI_CONFIG} initialData={editing}
        onSubmit={handleSubmit} onClose={()=>{setModal(false);setEditing(null);}} saving={saving}/>}
    </ChannelLayout>
  );
}
