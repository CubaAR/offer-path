import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Input } from '../../components/ui/Input';

export function PasswordField({
  id,
  name,
  label,
  value,
  onChange,
  error,
  autoComplete,
  minLength,
  showLabel,
  hideLabel,
}) {
  const [visible, setVisible] = useState(false);

  return (
    <Input
      id={id}
      name={name}
      label={label}
      type={visible ? 'text' : 'password'}
      autoComplete={autoComplete}
      value={value}
      onChange={onChange}
      error={error}
      minLength={minLength}
      required
      endAdornment={
        <button
          className="grid h-7 w-7 cursor-pointer place-items-center rounded text-slate-500 transition hover:text-slate-800"
          type="button"
          aria-label={visible ? hideLabel : showLabel}
          aria-pressed={visible}
          onClick={() => setVisible((prev) => !prev)}
        >
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      }
    />
  );
}
