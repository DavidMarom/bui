import { CopyButton } from "./copy-button";

export function CodeBlock({
  label,
  code,
  prose = false,
}: {
  label: string;
  code: string;
  /** For text that is not code: wraps long lines instead of scrolling sideways. */
  prose?: boolean;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="flex items-center justify-between border-b border-line py-1.5 pr-2 pl-5">
        <span className="font-mono text-sm text-muted">{label}</span>
        <CopyButton text={code} label={label} />
      </div>
      <pre
        className={`overflow-auto p-5 font-mono text-sm leading-6 ${
          prose ? "max-h-72 wrap-anywhere whitespace-pre-wrap" : "max-h-128"
        }`}
        role="region"
        aria-label={prose ? label : `${label} code`}
        tabIndex={0}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}
