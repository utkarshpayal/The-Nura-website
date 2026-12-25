import loader from '../assets/images/nura-loader.svg';

export default function PageLoader() {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg)',
        zIndex: 999,
      }}
    >
      <img src={loader} alt="Loading" width={66} height={80} />
    </div>
  );
}
