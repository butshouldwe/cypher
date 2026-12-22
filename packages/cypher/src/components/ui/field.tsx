import { createContext, useContext, useId, useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Label } from './label';

export interface FieldState {
  value: string;
  touched: boolean;
  error: string | null;
}

export interface UseFieldOptions {
  initial?: string;
  required?: boolean;
  /** Return an error string, or null when valid. */
  validate?: (value: string) => string | null;
}

/**
 * Framework-level field validation state — value, touched, error. The
 * reusable spine under any Cypher form; pair with <Field> for the labeled,
 * error-announcing markup. (The relax app additionally drives live CSS
 * validity via prop-for-that's field binding.)
 */
export function useField({ initial = '', required, validate }: UseFieldOptions = {}) {
  const [value, setValue] = useState(initial);
  const [touched, setTouched] = useState(false);
  const check = (v: string): string | null => {
    if (required && !v.trim()) return 'Required.';
    return validate?.(v) ?? null;
  };
  const error = touched ? check(value) : null;
  return {
    value,
    touched,
    error,
    valid: check(value) === null,
    setValue,
    props: {
      value,
      onChange: (event: { target: { value: string } }) => setValue(event.target.value),
      onBlur: () => setTouched(true),
      'aria-invalid': Boolean(error),
      'aria-required': required || undefined,
    },
    markTouched: () => setTouched(true),
    reset: () => {
      setValue(initial);
      setTouched(false);
    },
  };
}

interface FieldContextValue {
  id: string;
  errorId: string;
  error: string | null;
}
const FieldContext = createContext<FieldContextValue | null>(null);
export const useFieldContext = () => useContext(FieldContext);

export interface FieldProps {
  label: ReactNode;
  required?: boolean;
  error?: string | null;
  hint?: ReactNode;
  children: (ctx: { id: string; describedBy: string | undefined }) => ReactNode;
  className?: string;
}

/**
 * A labeled field with an announced error message and optional hint.
 * @summary Associates a form control with its label, hint and validation feedback.
 */
export function Field({ label, required, error, hint, children, className }: FieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  return (
    <FieldContext.Provider value={{ id, errorId, error: error ?? null }}>
      <div className={cn('flex flex-col gap-1.5', className)}>
        <Label htmlFor={id} {...(required !== undefined && { required })}>
          {label}
        </Label>
        {children({
          id,
          describedBy:
            [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined,
        })}
        {hint && !error && (
          <p id={hintId} className="m-0 font-mono text-[0.66rem] tracking-[0.04em] text-ink-faint">
            {hint}
          </p>
        )}
        {error && (
          <p
            id={errorId}
            role="alert"
            className="m-0 flex items-center gap-1.5 font-mono text-[0.66rem] tracking-[0.04em] text-flag"
          >
            <span aria-hidden="true">⚑</span>
            {error}
          </p>
        )}
      </div>
    </FieldContext.Provider>
  );
}
