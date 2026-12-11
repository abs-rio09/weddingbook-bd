type SkeletonProps = { label: string; lines?: number; className?: string };

export function Skeleton({ label, lines = 3, className = "" }: SkeletonProps) {
  if (!Number.isInteger(lines) || lines < 1 || lines > 8) throw new RangeError("Skeleton lines must be 1..8");
  return (
    <div role="status" aria-busy="true" className={`space-y-3 ${className}`}>
      <span className="sr-only">{label}</span>
      {Array.from({ length: lines }, (_, index) => (
        <div key={index} aria-hidden="true" className="h-4 animate-pulse rounded-sm bg-border motion-reduce:animate-none" />
      ))}
    </div>
  );
}
