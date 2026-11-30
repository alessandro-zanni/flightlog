// Pictograms on a 24-unit grid: the solid plane, and rounded line icons.
type Props = Readonly<{ className?: string }>;

export function Plane({ className }: Props) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" />
    </svg>
  );
}

export function Arrow({ className }: Props) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
      <path d="M4 12h15M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Chevron({ className }: Props) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
      <path d="M9 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Plus({ className }: Props) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2.25} aria-hidden="true">
      <path d="M12 5v14M5 12h14" strokeLinecap="round" />
    </svg>
  );
}

// The mark: a white plane in a leaf-green circle.
export function Plate({
  children,
  className = "size-14",
  tone = "bg-leaf",
}: Readonly<{ children: React.ReactNode; className?: string; tone?: string }>) {
  return <span className={`flex shrink-0 items-center justify-center rounded-full text-white ${tone} ${className}`}>{children}</span>;
}

// "BLQ → BCN" with the drawn arrow, read aloud as "BLQ to BCN".
export function Route({ from, to, sep }: Readonly<{ from: string; to: string; sep: string }>) {
  return (
    <>
      {from}
      <Arrow className="mx-[0.25em] inline size-[0.8em] align-[-0.1em] text-muted" />
      <span className="sr-only"> {sep} </span>
      {to}
    </>
  );
}

// A route: "BLQ ····(plane)···· BCN", the plane flying toward the destination; dim for a cancelled leg.
export function RouteLine({
  from,
  to,
  sep,
  plate = "size-10",
  dim = false,
}: Readonly<{ from: string; to: string; sep: string; plate?: string; dim?: boolean }>) {
  const dots = <span className={`h-0 min-w-3 flex-1 border-t-2 border-dotted ${dim ? "border-muted/35" : "border-leaf/45"}`} />;
  return (
    <span className="flex items-center gap-[0.3em]">
      <span>{from}</span>
      <span aria-hidden className="flex flex-1 items-center gap-[0.2em]">
        {dots}
        <Plate className={plate} tone={dim ? "bg-muted/45" : "bg-leaf"}>
          <Plane className="size-[55%] rotate-90" />
        </Plate>
        {dots}
      </span>
      <span className="sr-only"> {sep} </span>
      <span>{to}</span>
    </span>
  );
}
