import React, { useId } from 'react';

export const Input = ({
  label,
  error,
  helperText,
  icon = null,
  required = false,
  id: providedId,
  className = '',
  inputClassName = '',
  ...props
}) => {
  const autoId = useId();
  const id = providedId || autoId;
  const errorId = error ? `${id}-error` : undefined;
  const helperId = helperText && !error ? `${id}-helper` : undefined;

  return (
    <div className={`ui-field ${className}`.trim()}>
      {label && (
        <label htmlFor={id} className="ui-field__label">
          {label}
          {required && <span className="ui-field__required" aria-hidden="true">*</span>}
        </label>
      )}
      <div className="ui-input-wrap">
        {icon && <span className="ui-input-icon" aria-hidden="true">{icon}</span>}
        <input
          id={id}
          required={required}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={errorId || helperId}
          className={[
            'ui-input',
            icon ? 'ui-input--with-icon' : '',
            error ? 'ui-input--error' : '',
            inputClassName,
          ]
            .filter(Boolean)
            .join(' ')}
          {...props}
        />
      </div>
      {error && (
        <span id={errorId} className="ui-field__error" role="alert">
          {error}
        </span>
      )}
      {!error && helperText && (
        <span id={helperId} className="ui-field__helper">
          {helperText}
        </span>
      )}
    </div>
  );
};

export const Textarea = ({
  label,
  error,
  helperText,
  required = false,
  id: providedId,
  className = '',
  ...props
}) => {
  const autoId = useId();
  const id = providedId || autoId;
  const errorId = error ? `${id}-error` : undefined;
  const helperId = helperText && !error ? `${id}-helper` : undefined;

  return (
    <div className={`ui-field ${className}`.trim()}>
      {label && (
        <label htmlFor={id} className="ui-field__label">
          {label}
          {required && <span className="ui-field__required" aria-hidden="true">*</span>}
        </label>
      )}
      <textarea
        id={id}
        required={required}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={errorId || helperId}
        className={`ui-input ui-textarea ${error ? 'ui-input--error' : ''}`.trim()}
        {...props}
      />
      {error && (
        <span id={errorId} className="ui-field__error" role="alert">
          {error}
        </span>
      )}
      {!error && helperText && (
        <span id={helperId} className="ui-field__helper">
          {helperText}
        </span>
      )}
    </div>
  );
};

export const Select = ({
  label,
  error,
  helperText,
  required = false,
  id: providedId,
  className = '',
  children,
  ...props
}) => {
  const autoId = useId();
  const id = providedId || autoId;
  const errorId = error ? `${id}-error` : undefined;
  const helperId = helperText && !error ? `${id}-helper` : undefined;

  return (
    <div className={`ui-field ${className}`.trim()}>
      {label && (
        <label htmlFor={id} className="ui-field__label">
          {label}
          {required && <span className="ui-field__required" aria-hidden="true">*</span>}
        </label>
      )}
      <select
        id={id}
        required={required}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={errorId || helperId}
        className={`ui-input ${error ? 'ui-input--error' : ''}`.trim()}
        {...props}
      >
        {children}
      </select>
      {error && (
        <span id={errorId} className="ui-field__error" role="alert">
          {error}
        </span>
      )}
      {!error && helperText && (
        <span id={helperId} className="ui-field__helper">
          {helperText}
        </span>
      )}
    </div>
  );
};

export default Input;
