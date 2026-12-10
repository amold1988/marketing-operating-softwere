import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
dayjs.extend(relativeTime);

export const fmtDate    = (d, fmt = 'DD MMM YYYY') => d ? dayjs(d).format(fmt) : '—';
export const fmtDT      = (d) => d ? dayjs(d).format('DD MMM YYYY, hh:mm A') : '—';
export const fmtRelative= (d) => d ? dayjs(d).fromNow() : '—';
export const fmtINR     = (n) => typeof n === 'number' ? `₹${n.toLocaleString('en-IN')}` : '—';
export const fmtNum     = (n) => typeof n === 'number' ? n.toLocaleString('en-IN') : '—';

export const SOURCE_LABELS = {
  website:'Website', contact_form:'Contact Form', meta_ads:'Meta Ads',
  instagram:'Instagram', google_ads:'Google Ads', linkedin:'LinkedIn',
  indiamart:'IndiaMART', exportersindia:'ExportersIndia', whatsapp:'WhatsApp',
  email:'Email', phone:'Phone Call', social_media:'Social Media',
  google_business:'Google Business', seo_organic:'SEO/Organic',
  referral:'Referral', walk_in:'Walk-in', manual:'Manual Entry',
  csv_import:'CSV Import', other:'Other',
};

export const CHANNEL_LABELS = {
  meta_ads:'Meta Ads', google_ads:'Google Ads', linkedin_ads:'LinkedIn Ads',
  email_marketing:'Email Marketing', social_media:'Social Media',
  seo:'SEO', google_business:'Google Business', direct:'Direct', other:'Other',
};

export const STATUS_LABELS = {
  new:'New', verified:'Verified', assigned:'Assigned', contacted:'Contacted',
  follow_up_pending:'Follow-up Pending', qualified:'Qualified',
  requirement_received:'Requirement Received', quotation_preparation:'Quotation Prep',
  quotation_sent:'Quotation Sent', negotiation:'Negotiation',
  converted:'Converted', lost:'Lost', on_hold:'On Hold',
};

export const PRIORITY_COLORS = {
  low:'#6B7280', medium:'#2563EB', high:'#D97706', urgent:'#DC2626',
};

export const STATUS_COLORS = {
  new:'#1D4ED8', verified:'#6D28D9', assigned:'#4338CA', contacted:'#B45309',
  follow_up_pending:'#C2410C', qualified:'#065F46', requirement_received:'#0F766E',
  quotation_preparation:'#0369A1', quotation_sent:'#5B21B6',
  negotiation:'#BE123C', converted:'#166534', lost:'#DC2626', on_hold:'#4B5563',
};

export const STATUS_BG = {
  new:'#EFF6FF', verified:'#F5F3FF', assigned:'#EEF2FF', contacted:'#FFFBEB',
  follow_up_pending:'#FFF7ED', qualified:'#ECFDF5', requirement_received:'#F0FDFA',
  quotation_preparation:'#E0F2FE', quotation_sent:'#EDE9FE',
  negotiation:'#FFF1F2', converted:'#DCFCE7', lost:'#FEF2F2', on_hold:'#F9FAFB',
};
