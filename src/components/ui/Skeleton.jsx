import React from 'react';

export const Skeleton = ({ width = '100%', height = '1rem', borderRadius, className = '', style = {} }) => (
  <div
    className={`ui-skeleton ${className}`.trim()}
    aria-hidden="true"
    style={{ width, height, borderRadius, ...style }}
  />
);

export const EventCardSkeleton = () => (
  <div className="ui-card ui-card--glass ui-card--pad-none" style={{ overflow: 'hidden' }} aria-hidden="true">
    <Skeleton height="150px" borderRadius="0" />
    <div style={{ padding: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      <Skeleton width="35%" height="0.75rem" />
      <Skeleton width="85%" height="1.2rem" />
      <Skeleton width="65%" height="0.85rem" />
      <Skeleton width="55%" height="0.85rem" />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.5rem' }}>
        <Skeleton width="28%" height="1.3rem" />
        <Skeleton width="38%" height="2.2rem" borderRadius="10px" />
      </div>
    </div>
  </div>
);

export default Skeleton;
