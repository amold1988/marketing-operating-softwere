const STATUS_STYLES = {
  new:                 { bg:'#EFF6FF', color:'#1D4ED8' },
  verified:            { bg:'#F5F3FF', color:'#6D28D9' },
  assigned:            { bg:'#EEF2FF', color:'#4338CA' },
  contacted:           { bg:'#FFFBEB', color:'#B45309' },
  follow_up_pending:   { bg:'#FFF7ED', color:'#C2410C' },
  qualified:           { bg:'#ECFDF5', color:'#065F46' },
  requirement_received:{ bg:'#F0FDFA', color:'#0F766E' },
  quotation_preparation:{ bg:'#E0F2FE', color:'#0369A1' },
  quotation_sent:      { bg:'#EDE9FE', color:'#5B21B6' },
  negotiation:         { bg:'#FFF1F2', color:'#BE123C' },
  converted:           { bg:'#DCFCE7', color:'#166534' },
  lost:                { bg:'#FEF2F2', color:'#DC2626' },
  on_hold:             { bg:'#F9FAFB', color:'#4B5563' },
};

export default function StatusBadge({ status }) {
  const s = STATUS_STYLES[status] || { bg: '#F3F4F6', color: '#6B7280' };
  return (
    <span style={{ background: s.bg, color: s.color, padding: '2px 8px', borderRadius: 99, fontSize: 11, fontWeight: 500, whiteSpace: 'nowrap' }}>
      {status?.replace(/_/g, ' ')}
    </span>
  );
}
