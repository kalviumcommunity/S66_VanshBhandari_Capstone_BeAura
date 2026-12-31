import { useEffect, useState } from 'react';

export default function LoadingStatus({ children, cards = 4 }) {
  const [showSkeleton, setShowSkeleton] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setShowSkeleton(true), 300);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div aria-busy="true">
      <p role="status" className="be-loading">{children}</p>
      {showSkeleton && <div className="be-loading-grid" aria-hidden="true">
        {Array.from({ length: cards }, (_, index) => (
          <div className="be-loading-card" key={index}><div /><span /><span /></div>
        ))}
      </div>}
    </div>
  );
}
