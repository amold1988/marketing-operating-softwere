import { useState, useEffect, useCallback } from 'react';
import { socialAPI } from '../../services/api';
import ChannelLayout, { MetricCard } from '../../components/channels/ChannelLayout';
import ChannelDataTable  from '../../components/channels/ChannelDataTable';
import ChannelReportForm from '../../components/channels/ChannelReportForm';
import Pagination from '../../components/common/Pagination';
import toast from 'react-hot-toast';

const PLATFORM_COLORS={facebook:'#1877F2',instagram:'#E1306C',linkedin:'#0A66C2',youtube:'#FF0000',twitter:'#1DA1F2',pinterest:'#E60023',other:'#6B7280'};

const SOCIAL_CONFIG={
  title:'Social Media Post',
  fields:[
    {key:'platform',label:'Platform',type:'select',group:'General',
      options:[{value:'facebook',label:'Facebook'},{value:'instagram',label:'Instagram'},{value:'linkedin',label:'LinkedIn'},{value:'youtube',label:'YouTube'},{value:'twitter',label:'X/Twitter'},{value:'pinterest',label:'Pinterest'},{value:'other',label:'Other'}],default:'instagram'},
    {key:'type',label:'Post Type',type:'select',group:'General',
      options:[{value:'post',label:'Post'},{value:'reel',label:'Reel'},{value:'story',label:'Story'},{value:'video',label:'Video'},{value:'carousel',label:'Carousel'}],default:'post'},
    {key:'status',label:'Status',type:'select',group:'General',
      options:[{value:'draft',label:'Draft'},{value:'scheduled',label:'Scheduled'},{value:'published',label:'Published'},{value:'failed',label:'Failed'}],default:'published'},
    {key:'publishedAt',label:'Published At',type:'date',group:'General'},
    {key:'caption',label:'Caption',type:'textarea',group:'Content',span:2},
    {key:'postUrl',label:'Post URL',type:'text',group:'Content',span:2},
    {key:'reach',      label:'Reach',          type:'number',group:'Metrics',default:0},
    {key:'impressions',label:'Impressions',    type:'number',group:'Metrics',default:0},
    {key:'likes',      label:'Likes',          type:'number',group:'Metrics',default:0},
    {key:'comments',   label:'Comments',       type:'number',group:'Metrics',default:0},
    {key:'shares',     label:'Shares',         type:'number',group:'Metrics',default:0},
    {key:'saves',      label:'Saves',          type:'number',group:'Metrics',default:0},
    {key:'videoViews', label:'Video Views',    type:'number',group:'Metrics',default:0},
    {key:'linkClicks', label:'Link Clicks',    type:'number',group:'Metrics',default:0},
  ],
};

const COLUMNS=[
  {key:'platform',  label:'Platform', type:'text', render:(r)=>(
    <span style={{display:'flex',alignItems:'center',gap:5}}>
      <span style={{width:8,height:8,borderRadius:'50%',background:PLATFORM_COLORS[r.platform]||'#9ca3af',display:'inline-block'}}></span>
      <span style={{textTransform:'capitalize'}}>{r.platform}</span>
    </span>
  )},
  {key:'type',          label:'Type',          type:'text'},
  {key:'status',        label:'Status',        type:'status'},
  {key:'publishedAt',   label:'Published',     type:'date'},
  {key:'reach',         label:'Reach',         type:'num'},
  {key:'impressions',   label:'Impressions',   type:'num'},
  {key:'likes',         label:'Likes',         type:'num'},
  {key:'comments',      label:'Comments',      type:'num'},
  {key:'shares',        label:'Shares',        type:'num'},
  {key:'engagementRate',label:'Eng Rate %',    type:'pct'},
  {key:'linkClicks',    label:'Link Clicks',   type:'num'},
];

export default function SocialMediaPage() {
  const [posts,   setPosts]  =useState([]);
  const [summary, setSummary]=useState([]);
  const [loading, setLoading]=useState(false);
  const [modal,   setModal]  =useState(false);
  const [editing, setEditing]=useState(null);
  const [saving,  setSaving] =useState(false);
  const [page,    setPage]   =useState(1);
  const [total,   setTotal]  =useState(0);
  const [platform,setPlatform]=useState('');

  const load=useCallback(async()=>{
    setLoading(true);
    try{
      const [r,s]=await Promise.all([socialAPI.getAll({page,limit:25,...(platform?{platform}:{})}),socialAPI.getSummary()]);
      setPosts(r.data.data||[]);setTotal(r.data.pagination?.total||0);setSummary(s.data.data?.summary||[]);
    }catch(e){toast.error('Failed to load');}finally{setLoading(false);}
  },[page,platform]);

  useEffect(()=>{load();},[load]);
  const handleSubmit=async(payload)=>{setSaving(true);try{if(editing){await socialAPI.update(editing._id,payload);toast.success('Updated!');}else{await socialAPI.create(payload);toast.success('Post added!');}setModal(false);setEditing(null);load();}catch{toast.error('Save failed');}finally{setSaving(false);}};
  const handleDelete=async(row)=>{if(!window.confirm('Delete post?'))return;try{await socialAPI.delete(row._id);toast.success('Deleted');load();}catch{toast.error('Delete failed');}};

  const totalPosts  =summary.reduce((s,p)=>s+p.posts,0);
  const totalReach  =summary.reduce((s,p)=>s+p.reach,0);
  const totalEngmt  =summary.reduce((s,p)=>s+p.likes+p.comments+p.shares,0);
  const fmtNum=(n)=>typeof n==='number'?n.toLocaleString('en-IN'):'—';

  return (
    <ChannelLayout title="Social Media" icon="📱" color="#8B5CF6"
      onAdd={()=>{setEditing(null);setModal(true);}} onRefresh={load}
      period="last_30_days" startDate="" endDate="" onPeriod={()=>{}}>

      <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:10,marginBottom:14}}>
        <MetricCard label="Total Posts"  value={totalPosts}  type="num" color="#8B5CF6"/>
        <MetricCard label="Total Reach"  value={totalReach}  type="num"/>
        <MetricCard label="Engagements"  value={totalEngmt}  type="num" color="#16A6A1"/>
        <MetricCard label="Platforms"    value={summary.length} type="num"/>
      </div>

      {/* Platform breakdown */}
      {summary.length > 0 && (
        <div className="mos-card" style={{marginBottom:14}}>
          <div style={{fontSize:13,fontWeight:700,color:'#142B45',marginBottom:12}}>Platform Performance</div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))',gap:10}}>
            {summary.map(p=>(
              <div key={p._id} style={{background:'#f9fafb',border:`.5px solid ${PLATFORM_COLORS[p._id]||'#e3e8ef'}33`,borderRadius:8,padding:'10px 12px'}}>
                <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:6}}>
                  <span style={{width:10,height:10,borderRadius:'50%',background:PLATFORM_COLORS[p._id]||'#9ca3af',display:'inline-block'}}></span>
                  <span style={{fontSize:11,fontWeight:600,color:'#283441',textTransform:'capitalize'}}>{p._id}</span>
                </div>
                <div style={{fontSize:16,fontWeight:700,color:'#142B45'}}>{fmtNum(p.posts)}</div>
                <div style={{fontSize:10,color:'#5a7a94'}}>posts · Reach: {fmtNum(p.reach)}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter by platform */}
      <div style={{display:'flex',gap:8,marginBottom:12,flexWrap:'wrap'}}>
        {['','facebook','instagram','linkedin','youtube','twitter','pinterest'].map(p=>(
          <button key={p||'all'} onClick={()=>setPlatform(p)}
            style={{border:`.5px solid ${platform===p?'#8B5CF6':'#dde3ea'}`,background:platform===p?'#F5F3FF':'#fff',borderRadius:6,padding:'5px 12px',fontSize:11,color:platform===p?'#6D28D9':'#5a7a94',cursor:'pointer',textTransform:'capitalize'}}>
            {p||'All Platforms'}
          </button>
        ))}
      </div>

      <ChannelDataTable columns={COLUMNS} data={posts} loading={loading}
        onEdit={(r)=>{setEditing(r);setModal(true);}} onDelete={handleDelete}/>
      <Pagination page={page} pages={Math.ceil(total/25)} total={total} limit={25} onPage={setPage}/>
      {modal&&<ChannelReportForm config={SOCIAL_CONFIG} initialData={editing}
        onSubmit={handleSubmit} onClose={()=>{setModal(false);setEditing(null);}} saving={saving}/>}
    </ChannelLayout>
  );
}
