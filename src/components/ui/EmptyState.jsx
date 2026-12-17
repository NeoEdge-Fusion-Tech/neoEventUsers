import React from 'react';

export const EmptyState = ({
  icon = null,
  title = 'Nothing here yet',
  description = '',
  action = null,
  className = '',
}) => {
  return (
    <div className={`ui-empty ${className}`.trim()}>
      {icon && <div className="ui-empty__icon" aria-hidden="true">{icon}</div>}
      <h3 className="ui-empty__title">{title}</h3>
      {description && <p className="ui-empty__description">{description}</p>}
      {action}
    </div>
  );
};

export default EmptyState;
