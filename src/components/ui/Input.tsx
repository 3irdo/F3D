import React, { useId } from 'react';

interface InputProps {
  type?: string;
  placeholder?: string;
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  label?: string;
  name?: string;
  id?: string;
  required?: boolean;
  className?: string;
  disabled?: boolean;
  autoComplete?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  spellCheck?: boolean;
  error?: string | null;
  min?: string | number;
  step?: string | number;
  maxLength?: number;
}

export const Input: React.FC<InputProps> = ({
  type = 'text',
  placeholder,
  value,
  onChange,
  label,
  name,
  id,
  required = false,
  className = '',
  disabled = false,
  autoComplete,
  inputMode,
  spellCheck,
  error,
  min,
  step,
  maxLength,
}) => {
  const generatedId = useId();
  const inputId = id ?? name ?? `input-${generatedId}`;
  const errorId = `${inputId}-error`;

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-text-primary">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      <input
        id={inputId}
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        name={name}
        required={required}
        disabled={disabled}
        autoComplete={autoComplete}
        inputMode={inputMode}
        spellCheck={spellCheck}
        min={min}
        step={step}
        maxLength={maxLength}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`input-field disabled:bg-gray-100 disabled:cursor-not-allowed ${
          error ? 'border-red-400 focus:ring-red-400' : ''
        }`}
      />
      {error && (
        <p id={errorId} className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
};
