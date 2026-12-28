import { CopyButton } from "./copy-button";

export function CodeBlock({ label, code }: { label: string; code: string }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="flex items-center justify-between border-b border-line py-1.5 pr-2 pl-5">
        <span className="font-mono text-sm text-muted">{label}</span>
        <CopyButton text={code} label={label} />
      </div>
      <pre
        className="max-h-128 overflow-auto p-5 font-mono text-sm leading-6"
        role="region"
        aria-label={`${label} code`}
        tabIndex={0}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}
