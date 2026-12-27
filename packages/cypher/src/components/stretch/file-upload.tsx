// TODO(token): allow 3px — component-specific geometry or concrete data has no semantic token equivalent.
import {
  forwardRef,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type DragEvent,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/cn';
import { Progress } from '../ui/progress';

export interface UploadedFile {
  name: string;
  size: number;
  /** 0–100; omit when complete. */
  progress?: number;
  error?: string;
}

export interface FileUploadProps extends Omit<ComponentPropsWithoutRef<'div'>, 'onDrop'> {
  onFiles: (files: File[]) => void;
  files?: UploadedFile[];
  onRemove?: (name: string) => void;
  accept?: string;
  multiple?: boolean;
  hint?: ReactNode;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

function acceptsFile(file: File, accept?: string): boolean {
  if (!accept) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return accept.split(',').some((entry) => {
    const rule = entry.trim().toLowerCase();
    if (rule.startsWith('.')) return name.endsWith(rule);
    if (rule.endsWith('/*')) return type.startsWith(rule.slice(0, -1));
    return type === rule;
  });
}

/** Evidence intake: drop zone, file ledger, per-file progress. */
export const FileUpload = forwardRef<HTMLDivElement, FileUploadProps>(
  ({ onFiles, files = [], onRemove, accept, multiple = true, hint, className, ...props }, ref) => {
    const inputRef = useRef<HTMLInputElement>(null);
    const [dragging, setDragging] = useState(false);

    const selectFiles = (selection: FileList | readonly File[]) => {
      const accepted = Array.from(selection).filter((file) => acceptsFile(file, accept));
      onFiles(multiple ? accepted : accepted.slice(0, 1));
    };

    const onDrop = (event: DragEvent) => {
      event.preventDefault();
      setDragging(false);
      selectFiles(event.dataTransfer.files);
    };

    return (
      <div ref={ref} className={cn('flex w-full flex-col gap-3', className)} {...props}>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            'flex w-full cursor-pointer flex-col items-center gap-1.5 rounded-surface border border-dashed border-line-strong bg-paper px-6 py-8',
            'transition-colors duration-[var(--cy-dur-fast)] ease-cy hover:border-ink',
            dragging && 'border-accent bg-accent-soft/40',
          )}
        >
          <span className="font-body text-[length:var(--cy-type-compact-size,0.95rem)] leading-[var(--cy-type-compact-leading,inherit)] pointer-coarse:min-h-[1.425rem] text-ink">
            Drop files here, or{' '}
            <span className="text-accent underline underline-offset-[3px]">browse</span>
          </span>
          <span className="font-mono text-[0.66rem] tracking-[0.08em] text-ink-faint uppercase">
            {hint ?? (accept ? accept.replaceAll(',', ' · ') : 'any file type')}
          </span>
        </button>
        <input
          ref={inputRef}
          type="file"
          hidden
          accept={accept}
          multiple={multiple}
          aria-label="Choose files"
          onChange={(event) => {
            selectFiles(event.target.files ?? []);
            event.target.value = '';
          }}
        />
        {files.length > 0 && (
          <ul className="m-0 flex list-none flex-col divide-y divide-line rounded-surface border border-line bg-paper-raised p-0">
            {files.map((file) => (
              <li key={file.name} className="flex items-center gap-3 px-3.5 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="m-0 flex items-baseline gap-3 font-mono text-[0.78rem] text-ink">
                    <span className="truncate">{file.name}</span>
                    <span className="ml-auto shrink-0 text-[0.64rem] text-ink-faint tabular-nums">
                      {formatSize(file.size)}
                    </span>
                  </p>
                  {file.error ? (
                    <p className="m-0 mt-0.5 font-mono text-[0.66rem] text-flag">⚑ {file.error}</p>
                  ) : (
                    file.progress !== undefined && (
                      <Progress
                        value={file.progress}
                        aria-label={`${file.name} upload`}
                        className="mt-1.5"
                      />
                    )
                  )}
                </div>
                {onRemove && (
                  <button
                    type="button"
                    aria-label={`Remove ${file.name}`}
                    onClick={() => onRemove(file.name)}
                    className="cy-tap-target cursor-pointer border-0 bg-transparent p-1 font-mono text-[0.8rem] text-ink-faint hover:text-ink"
                  >
                    ×
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  },
);

FileUpload.displayName = 'FileUpload';
