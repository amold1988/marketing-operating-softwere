import { useState, useEffect, useCallback } from 'react';
import { seoAPI } from '../../services/api';
import ChannelLayout, { MetricCard } from '../../components/channels/ChannelLayout';
import ChannelDataTable from '../../components/channels/ChannelDataTable';
import Pagination from '../../components/common/Pagination';
import toast from 'react-hot-toast';
import { X, Plus, TrendingUp, TrendingDown, Minus } from 'lucide-react';

const RANK_COLOR=(r)=> !r?'#aab8c8': r<=3?'#27ae60': r<=10?'#16A6A1': r<=20?'#E9B44C': r<=50?'#e17055':'#e74c3c';

const KW_COLUMNS=[
  {key:'keyword',       label:'Keyword',      type:'text'},
  {key:'targetUrl',     label:'Target URL',   type:'text'},
  {key:'currentRanking',label:'Current Rank', type:'text', render:r=>(
    <span style={{fontWeight:700, color:RANK_COLOR(r.currentRanking)}}>
      {r.currentRanking ? `#${r.currentRanking}` : 'Not tracked'}
    </span>
  )},
  {key:'previousRanking',label:'Previous',    type:'text', render:r=>(
    r.currentRanking && r.previousRanking ? (
      <span style={{display:'flex',alignItems:'center',gap:3,fontSize:11}}>
        #{r.previousRanking}
        {r.currentRanking < r.previousRanking ? <TrendingUp size={11} style={{color:'#27ae60'}}/> :
         r.currentRanking > r.previousRanking ? <TrendingDown size={11} style={{color:'#e74c3c'}}/> :
         <Minus size={11} style={{color:'#8aaccc'}}/>}
      </span>
    ) : <span style={{color:'#aab8c8'}}>—</span>
  )},
  {key:'searchVolume',  label:'Volume',       type:'num'},
  {key:'difficulty',    label:'Difficulty',   type:'num'},
  {key:'searchIntent',  label:'Intent',       type:'text', render:r=>(
    <span style={{fontSize:11,padding:'2px 7px',borderRadius:99,
      background:{informational:'#EFF6FF',transactional:'#ECFDF5',commercial:'#FFF7ED',navigational:'#F5F3FF'}[r.searchIntent]||'#f3f4f6',
      color:{informational:'#1D4ED8',transactional:'#065F46',commercial:'#92400E',navigational:'#5B21B6'}[r.searchIntent]||'#6B7280'}}>
      {r.searchIntent}
    </span>
  )},
  {key:'status',        label:'Status',       type:'status'},
  {key:'lastUpdated',   label:'Last Updated', type:'date'},
];

export default function SEOPage() {
  const [projects,  setProjects] =useState([]);
  const [keywords,  setKeywords] =useState([]);
  const [kwStats,   setKwStats]  =useState(null);
  const [loading,   setLoading]  =useState(false);
  const [tab,       setTab]      =useState('keywords');
  const [page,      setPage]     =useState(1);
  const [total,     setTotal]    =useState(0);
  const [selProject,setSelProject]=useState('');
  const [kwModal,   setKwModal]  =useState(false);
  const [kwForm,    setKwForm]   =useState({keyword:'',targetUrl:'',searchVolume:'',difficulty:'',searchIntent:'informational',status:'tracking'});

  const load=useCallback(async()=>{
    setLoading(true);
    try{
      const [pr,kw,ks]=await Promise.all([
        seoAPI.getProjects(),
        seoAPI.getKeywords({page,limit:50,...(selProject?{project:selProject}:{})}),
        seoAPI.getKeywordStats(),
      ]);
      setProjects(pr.data.data?.projects||[]);
      setKeywords(kw.data.data||[]);setTotal(kw.data.pagination?.total||0);
      setKwStats(ks.data.data);
    }catch(e){toast.error('Failed to load SEO data');}finally{setLoading(false);}
  },[page,selProject]);

  useEffect(()=>{load();},[load]);

  const saveKeyword=async()=>{
    if(!kwForm.keyword.trim()){toast.error('Keyword is required');return;}
    try{
      await seoAPI.createKeyword({...kwForm,searchVolume:Number(kwForm.searchVolume)||undefined,difficulty:Number(kwForm.difficulty)||undefined,...(selProject?{project:selProject}:{})});
      toast.success('Keyword added!');setKwModal(false);
      setKwForm({keyword:'',targetUrl:'',searchVolume:'',difficulty:'',searchIntent:'informational',status:'tracking'});
      load();
    }catch{toast.error('Save failed');}
  };

  const deleteKeyword=async(row)=>{
    if(!window.confirm(`Delete keyword "${row.keyword}"?`))return;
    try{await seoAPI.deleteKeyword(row._id);toast.success('Deleted');load();}catch{toast.error('Delete failed');}
  };

  const ks=kwStats||{};
  const byStatus=ks.stats||[];
  const get=(status)=>byStatus.find(s=>s._id===status)?.count||0;
  const fmtNum=(n)=>typeof n==='number'?n.toLocaleString('en-IN'):'—';

  return (
    <ChannelLayout title="SEO Management" icon="🔎" color="#10B981"
      onAdd={()=>setKwModal(true)} onRefresh={load}
      period="last_30_days" startDate="" endDate="" onPeriod={()=>{}}>

      {/* Stats */}
      <div style={{display:'grid',gridTemplateColumns:'repeat(5,1fr)',gap:10,marginBottom:14}}>
        <MetricCard label="Tracking"    value={get('tracking')}  type="num"/>
        <MetricCard label="Improved"    value={get('improved')}  type="num" color="#27ae60"/>
        <MetricCard label="Declined"    value={get('declined')}  type="num" color="#e74c3c"/>
        <MetricCard label="Top 10"      value={(ks.top10||[]).length} type="num" color="#16A6A1"/>
        <MetricCard label="Total Keywords" value={total}         type="num" color="#10B981"/>
      </div>

      {/* Top 10 Keywords */}
      {(ks.top10||[]).length>0&&(
        <div className="mos-card" style={{marginBottom:14}}>
          <div style={{fontSize:13,fontWeight:700,color:'#142B45',marginBottom:12}}>🏆 Top 10 Ranking Keywords</div>
          <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
            {ks.top10.map((kw,i)=>(
              <div key={kw._id} style={{background:'#f0fdfa',border:'.5px solid #6EE7B7',borderRadius:8,padding:'8px 12px',display:'flex',alignItems:'center',gap:8}}>
                <span style={{width:22,height:22,background:'#16A6A1',borderRadius:'50%',color:'#fff',fontSize:10,fontWeight:700,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>#{kw.currentRanking}</span>
                <div>
                  <div style={{fontSize:11,fontWeight:600,color:'#142B45'}}>{kw.keyword}</div>
                  <div style={{fontSize:10,color:'#5a7a94'}}>Vol: {fmtNum(kw.searchVolume)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Project filter */}
      <div style={{display:'flex',gap:8,marginBottom:12,alignItems:'center',flexWrap:'wrap'}}>
        <span style={{fontSize:11,color:'#5a7a94'}}>Project:</span>
        <button onClick={()=>setSelProject('')}
          style={{border:`.5px solid ${!selProject?'#10B981':'#dde3ea'}`,background:!selProject?'#ECFDF5':'#fff',borderRadius:6,padding:'4px 10px',fontSize:11,color:!selProject?'#065F46':'#5a7a94',cursor:'pointer'}}>
          All Projects
        </button>
        {projects.map(p=>(
          <button key={p._id} onClick={()=>setSelProject(p._id)}
            style={{border:`.5px solid ${selProject===p._id?'#10B981':'#dde3ea'}`,background:selProject===p._id?'#ECFDF5':'#fff',borderRadius:6,padding:'4px 10px',fontSize:11,color:selProject===p._id?'#065F46':'#5a7a94',cursor:'pointer'}}>
            {p.name}
          </button>
        ))}
      </div>

      <div style={{background:'#ECFDF5',border:'.5px solid #6EE7B7',borderRadius:8,padding:'10px 14px',fontSize:11,color:'#065F46',marginBottom:12}}>
        ℹ️ <strong>Live Rankings:</strong> Connect Google Search Console in <strong>Settings → Integrations</strong> for automatic rank tracking. Manual entry available until API is configured.
      </div>

      <ChannelDataTable columns={KW_COLUMNS} data={keywords} loading={loading}
        onEdit={(r)=>{}} onDelete={deleteKeyword}/>
      <Pagination page={page} pages={Math.ceil(total/50)} total={total} limit={50} onPage={setPage}/>

      {/* Add Keyword Modal */}
      {kwModal&&(
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.5)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center',padding:16}}>
          <div style={{background:'#fff',borderRadius:12,width:460,boxShadow:'0 20px 60px rgba(0,0,0,0.2)'}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'14px 18px',borderBottom:'.5px solid #e3e8ef'}}>
              <div style={{fontSize:14,fontWeight:700,color:'#142B45'}}>Add Keyword</div>
              <button onClick={()=>setKwModal(false)} style={{background:'none',border:'none',cursor:'pointer',color:'#5a7a94'}}><X size={16}/></button>
            </div>
            <div style={{padding:18,display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
              {[
                {k:'keyword',      l:'Keyword *',          t:'text',      span:2},
                {k:'targetUrl',    l:'Target URL',         t:'text',      span:2},
                {k:'searchVolume', l:'Search Volume',      t:'number',    span:1},
                {k:'difficulty',   l:'Difficulty (0-100)', t:'number',    span:1},
              ].map(f=>(
                <div key={f.k} style={{gridColumn:`span ${f.span}`}}>
                  <label style={{fontSize:11,color:'#5a7a94',display:'block',marginBottom:3}}>{f.l}</label>
                  <input type={f.t} value={kwForm[f.k]} onChange={e=>setKwForm(p=>({...p,[f.k]:e.target.value}))}
                    style={{width:'100%',border:'.5px solid #dde3ea',borderRadius:6,padding:'7px 10px',fontSize:12,outline:'none'}}/>
                </div>
              ))}
              <div>
                <label style={{fontSize:11,color:'#5a7a94',display:'block',marginBottom:3}}>Search Intent</label>
                <select value={kwForm.searchIntent} onChange={e=>setKwForm(p=>({...p,searchIntent:e.target.value}))}
                  style={{width:'100%',border:'.5px solid #dde3ea',borderRadius:6,padding:'7px 10px',fontSize:12,outline:'none',background:'#fff'}}>
                  {['informational','navigational','transactional','commercial'].map(v=><option key={v} value={v}>{v}</option>)}
                </select>
              </div>
              <div>
                <label style={{fontSize:11,color:'#5a7a94',display:'block',marginBottom:3}}>Current Rank</label>
                <input type="number" value={kwForm.currentRanking||''} onChange={e=>setKwForm(p=>({...p,currentRanking:e.target.value}))}
                  style={{width:'100%',border:'.5px solid #dde3ea',borderRadius:6,padding:'7px 10px',fontSize:12,outline:'none'}} placeholder="e.g. 5"/>
              </div>
            </div>
            <div style={{display:'flex',justifyContent:'flex-end',gap:8,padding:'12px 18px',borderTop:'.5px solid #e3e8ef'}}>
              <button onClick={()=>setKwModal(false)} style={{border:'.5px solid #dde3ea',background:'#fff',borderRadius:6,padding:'7px 16px',fontSize:12,color:'#5a7a94',cursor:'pointer'}}>Cancel</button>
              <button onClick={saveKeyword} style={{background:'#10B981',border:'none',borderRadius:6,padding:'7px 20px',fontSize:12,fontWeight:600,color:'#fff',cursor:'pointer'}}>Add Keyword</button>
            </div>
          </div>
        </div>
      )}
    </ChannelLayout>
  );
}
