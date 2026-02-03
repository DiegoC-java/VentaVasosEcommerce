'use client';

interface FormInputProps {
  id: string;
  label: string;
  type?: string;
  name: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  required?: boolean;
}

export function FormInput({
  id,
  label,
  type = 'text',
  name,
  value,
  onChange,
  placeholder,
  required = true,
}: FormInputProps) {
  return (
    <div className="auth-group">
      <label htmlFor={id} className="auth-label">
        {label}
      </label>
      <input
        id={id}
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        required={required}
        className="auth-input"
        placeholder={placeholder}
      />
    </div>
  );
}
