export default function LoadingSpinner({ size = 32, center = false }) {
  const spinner = (
    <div style={{ width: size, height: size, border: `3px solid #e3e8ef`, borderTop: `3px solid #16A6A1`, borderRadius: '50%', animation: 'spin 0.8s linear infinite' }}>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
  if (center) return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: 40 }}>{spinner}</div>;
  return spinner;
}
