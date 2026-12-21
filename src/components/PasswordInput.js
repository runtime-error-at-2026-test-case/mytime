import React from 'react';
import { Eye, EyeOff } from 'lucide-react';

// Password field with an eye button that shows or hides what was typed.
// `shown` and `onToggle` come from the page, so several fields can share one switch.
const PasswordInput = ({ shown, onToggle, className = '', ...inputProps }) => (
  <div className="relative">
    <input
      {...inputProps}
      type={shown ? 'text' : 'password'}
      className={`${className} pr-11`}
    />
    <button
      type="button"
      onClick={onToggle}
      className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-nebula-200 focus:outline-none focus-visible:text-nebula-200"
      aria-label={shown ? 'Hide password' : 'Show password'}
      aria-pressed={shown}
      title={shown ? 'Hide password' : 'Show password'}
    >
      {shown ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
    </button>
  </div>
);

export default PasswordInput;
