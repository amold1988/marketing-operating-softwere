import { useState, useEffect, useCallback } from 'react';
import { emailAPI } from '../../services/api';
import ChannelLayout, { MetricCard } from '../../components/channels/ChannelLayout';
import ChannelDataTable  from '../../components/channels/ChannelDataTable';
import ChannelReportForm from '../../components/channels/ChannelReportForm';
import Pagination from '../../components/common/Pagination';
import toast from 'react-hot-toast';

const EMAIL_CONFIG = {
  title:'Email Campaign',
  fields:[
    {key:'name',           label:'Campaign Name',    type:'text',  group:'General', span:2},
    {key:'subject',        label:'Email Subject',    type:'text',  group:'General', span:2},
    {key:'type',           label:'Campaign Type',    type:'select',group:'General',
      options:[{value:'newsletter',label:'Newsletter'},{value:'promotional',label:'Promotional'},{value:'follow_up',label:'Follow-up'},{value:'drip',label:'Drip'},{value:'transactional',label:'Transactional'}],default:'promotional'},
    {key:'status',         label:'Status',           type:'select',group:'General',
      options:[{value:'draft',label:'Draft'},{value:'scheduled',label:'Scheduled'},{value:'sent',label:'Sent'},{value:'cancelled',label:'Cancelled'}],default:'draft'},
    {key:'scheduledAt',    label:'Scheduled At',     type:'date',  group:'General'},
    {key:'sentAt',         label:'Sent At',          type:'date',  group:'General'},
    {key:'totalRecipients',label:'Total Recipients', type:'number',group:'Delivery',default:0},
    {key:'sent',           label:'Sent',             type:'number',group:'Delivery',default:0},
    {key:'delivered',      label:'Delivered',        type:'number',group:'Delivery',default:0},
    {key:'bounced',        label:'Bounced',          type:'number',group:'Delivery',default:0},
    {key:'opened',         label:'Opened',           type:'number',group:'Engagement',default:0},
    {key:'clicked',        label:'Clicked',          type:'number',group:'Engagement',default:0},
    {key:'unsubscribed',   label:'Unsubscribed',     type:'number',group:'Engagement',default:0},
    {key:'replied',        label:'Replied',          type:'number',group:'Engagement',default:0},
    {key:'enquiries',      label:'Enquiries Generated',type:'number',group:'Conversion',default:0},
    {key:'conversions',    label:'Conversions',      type:'number',group:'Conversion',default:0},
    {key:'utmCampaign',    label:'UTM Campaign',     type:'text',  group:'Tracking'},
    {key:'templateName',   label:'Template Name',    type:'text',  group:'Tracking'},
  ],
};

const COLUMNS=[
  {key:'name',         label:'Campaign',      type:'text'},
  {key:'type',         label:'Type',          type:'text'},
  {key:'status',       label:'Status',        type:'status'},
  {key:'sent',         label:'Sent',          type:'num'},
  {key:'delivered',    label:'Delivered',     type:'num'},
  {key:'openRate',     label:'Open Rate',     type:'pct'},
  {key:'clickRate',    label:'Click Rate',    type:'pct'},
  {key:'bounceRate',   label:'Bounce Rate',   type:'pct'},
  {key:'enquiries',    label:'Enquiries',     type:'num'},
  {key:'conversions',  label:'Conversions',   type:'num'},
];

export default function EmailMarketingPage() {
  const [campaigns,setCampaigns]=useState([]);
  const [summary,  setSummary]  =useState(null);
  const [loading,  setLoading]  =useState(false);
  const [modal,    setModal]    =useState(false);
  const [editing,  setEditing]  =useState(null);
  const [saving,   setSaving]   =useState(false);
  const [page,     setPage]     =useState(1);
  const [total,    setTotal]    =useState(0);
  const [period,   setPeriod]   =useState('last_30_days');

  const load=useCallback(async()=>{
    setLoading(true);
    try{
      const [r,s]=await Promise.all([emailAPI.getAll({page,limit:25}),emailAPI.getSummary()]);
      setCampaigns(r.data.data||[]);setTotal(r.data.pagination?.total||0);setSummary(s.data.data);
    }catch(e){toast.error('Failed to load');}finally{setLoading(false);}
  },[page]);

  useEffect(()=>{load();},[load]);
  const handleSubmit=async(payload)=>{setSaving(true);try{if(editing){await emailAPI.update(editing._id,payload);toast.success('Updated!');}else{await emailAPI.create(payload);toast.success('Campaign created!');}setModal(false);setEditing(null);load();}catch(e){toast.error('Save failed');}finally{setSaving(false);}};
  const handleDelete=async(row)=>{if(!window.confirm('Delete campaign?'))return;try{await emailAPI.delete(row._id);toast.success('Deleted');load();}catch{toast.error('Delete failed');}};

  const S=summary||{};
  const fmtNum=(n)=>typeof n==='number'?n.toLocaleString('en-IN'):'—';
  return (
    <ChannelLayout title="Email Marketing" icon="📧" color="#F59E0B"
      onAdd={()=>{setEditing(null);setModal(true);}} onRefresh={load}
      period={period} startDate="" endDate="" onPeriod={(p)=>{if(p.period)setPeriod(p.period);}}>

      <div style={{display:'grid',gridTemplateColumns:'repeat(6,1fr)',gap:10,marginBottom:14}}>
        <MetricCard label="Campaigns"   value={S.campaigns}        type="num"/>
        <MetricCard label="Total Sent"  value={S.totalSent}        type="num" color="#F59E0B"/>
        <MetricCard label="Delivered"   value={S.totalDelivered}   type="num"/>
        <MetricCard label="Avg Open Rate" value={S.avgOpenRate}    type="pct" color="#16A6A1"/>
        <MetricCard label="Avg Click Rate"value={S.avgClickRate}   type="pct"/>
        <MetricCard label="Enquiries"   value={S.totalEnquiries}   type="num" color="#6C5CE7"/>
      </div>

      <ChannelDataTable columns={COLUMNS} data={campaigns} loading={loading}
        onEdit={(r)=>{setEditing(r);setModal(true);}} onDelete={handleDelete}/>
      <Pagination page={page} pages={Math.ceil(total/25)} total={total} limit={25} onPage={setPage}/>
      {modal&&<ChannelReportForm config={EMAIL_CONFIG} initialData={editing}
        onSubmit={handleSubmit} onClose={()=>{setModal(false);setEditing(null);}} saving={saving}/>}
    </ChannelLayout>
  );
}
