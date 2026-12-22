import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { textarea, type TextareaVariants } from './textarea.variants';

export interface TextareaProps extends ComponentPropsWithoutRef<'textarea'>, TextareaVariants {}

/**
 * Long-form intake with the same printed-border grammar as Input.
 * @summary Accepts multiple lines of text.
 */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ resize, className, ...props }, ref) => (
    <textarea
      ref={ref}
      data-live-bind="field"
      className={cn(textarea({ resize }), className)}
      {...props}
    />
  ),
);

Textarea.displayName = 'Textarea';
