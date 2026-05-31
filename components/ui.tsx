import { ReactNode } from "react";

/**
 * Terminal-style command prompt header above content blocks.
 * Example: $ cat /etc/asn/info
 */
export function TerminalPrompt({ command }: { command: string }) {
  return (
    <div className="flex items-center gap-2 text-xs text-muted mb-3 font-mono">
      <span className="text-accent">$</span>
      <span>{command}</span>
    </div>
  );
}

/**
 * Card / panel with subtle border
 */
export function Panel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`bg-panel border border-border rounded-lg p-6 ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Large KPI / stat block
 */
export function Stat({
  value,
  label,
  accent = false,
}: {
  value: string;
  label: string;
  accent?: boolean;
}) {
  return (
    <Panel className="text-center">
      <div
        className={`text-4xl font-bold mb-1 ${
          accent ? "text-accent" : "text-white"
        }`}
      >
        {value}
      </div>
      <div className="text-xs text-muted tracking-widest">{label}</div>
    </Panel>
  );
}

/**
 * Section heading with spacing below
 */
export function SectionHeading({
  children,
  subtitle,
}: {
  children: ReactNode;
  subtitle?: string;
}) {
  return (
    <div className="mb-6">
      <h1 className="text-3xl md:text-4xl font-bold text-white tracking-tight">
        {children}
      </h1>
      {subtitle && (
        <p className="text-muted text-sm mt-2">{subtitle}</p>
      )}
    </div>
  );
}
