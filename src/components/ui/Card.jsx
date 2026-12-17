import React from 'react';

export const Card = ({
  children,
  variant = 'glass',
  padding = 'md',
  interactive = false,
  as: Component = 'div',
  className = '',
  ...props
}) => {
  const classes = [
    'ui-card',
    `ui-card--${variant}`,
    `ui-card--pad-${padding}`,
    interactive ? 'ui-card--interactive' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Component className={classes} {...props}>
      {children}
    </Component>
  );
};

export default Card;
