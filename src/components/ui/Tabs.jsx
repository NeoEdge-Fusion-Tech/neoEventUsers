import React from 'react';

export const Tabs = ({ tabs = [], activeKey, onChange, ariaLabel = 'Section tabs', className = '' }) => {
  return (
    <div className={`ui-tabs ${className}`.trim()} role="tablist" aria-label={ariaLabel}>
      {tabs.map((tab) => {
        const isActive = tab.key === activeKey;
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={isActive}
            className={`ui-tab ${isActive ? 'ui-tab--active' : ''}`.trim()}
            onClick={() => onChange?.(tab.key)}
          >
            {tab.icon}
            <span>{tab.label}</span>
            {tab.count !== undefined && <span className="ui-tab__count">{tab.count}</span>}
          </button>
        );
      })}
    </div>
  );
};

export default Tabs;
