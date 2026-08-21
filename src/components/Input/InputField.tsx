import React from 'react';
import './InputField.scss';

interface InputFieldProps {
  label: string;
  type?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  error?: string;
  helperText?: string;
  className?: string;
  id?: string;
  name?: string;
}

const InputField: React.FC<InputFieldProps> = ({
  label,
  type = 'text',
  value,
  onChange,
  placeholder = '',
  required = false,
  disabled = false,
  error = '',
  helperText = '',
  className = '',
  id,
  name
}) => {
  const inputId = id || `input-${label.toLowerCase().replace(/\s+/g, '-')}`;
  
  return (
    <div className={`input-field ${className}`}>
      <label 
        htmlFor={inputId} 
        className="input-label"
      >
        {label}
        {required && <span className="required-mark">*</span>}
      </label>
      
      <input
        id={inputId}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        name={name}
        className={`input ${error ? 'error' : ''} ${disabled ? 'disabled' : ''}`}
      />
      
      {error && (
        <p className="error-message">
          {error}
        </p>
      )}
      
      {helperText && !error && (
        <p className="helper-text">
          {helperText}
        </p>
      )}
    </div>
  );
};

export default InputField;