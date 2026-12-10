import { TrendingUp, TrendingDown } from 'lucide-react';

const THEMES = {
  navy:   { bg: '#142B45', text: '#fff', icon: '#7ab4d4' },
  teal:   { bg: '#16A6A1', text: '#fff', icon: '#7de0db' },
  purple: { bg: '#6C5CE7', text: '#fff', icon: '#b8adf5' },
  green:  { bg: '#27ae60', text: '#fff', icon: '#7de0a4' },
  gold:   { bg: '#E9B44C', text: '#142B45', icon: '#8a6520' },
};

export default function KPICard({ label, value, trend, trendLabel, icon: Icon, theme = 'navy' }) {
  const t = THEMES[theme] || THEMES.navy;
  const isUp = typeof trend === 'number' ? trend >= 0 : true;

  return (
    <div style={{ background: t.bg, borderRadius: 10, padding: '14px 16px', color: t.text, position: 'relative', overflow: 'hidden', minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, opacity: .85, marginBottom: 8 }}>
        {Icon && <Icon size={15} style={{ color: t.icon }} />}
        {label}
      </div>
      <div style={{ fontSize: 24, fontWeight: 700, lineHeight: 1, marginBottom: 6 }}>{value}</div>
      {trendLabel && (
        <div style={{ fontSize: 11, display: 'flex', alignItems: 'center', gap: 3, opacity: .9 }}>
          {isUp ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
          {trendLabel}
        </div>
      )}
      <div style={{ position: 'absolute', bottom: -10, right: -10, opacity: .08, fontSize: 72, lineHeight: 1 }}>
        {Icon && <Icon size={72} />}
      </div>
    </div>
  );
}
