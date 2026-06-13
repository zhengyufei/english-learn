import { getSegmentClassName } from "@/lib/segments";
import type { Segment } from "@/lib/types";
import { cn } from "@/lib/utils";

interface SegmentedWordProps {
  word: string;
  segments?: Segment[];
  size?: "sm" | "md" | "lg";
  showPlainWhenMissing?: boolean;
  className?: string;
}

const sizeClass = {
  sm: "text-sm",
  md: "text-base",
  lg: "text-4xl md:text-5xl",
};

export function SegmentedWord({
  word,
  segments = [],
  size = "md",
  showPlainWhenMissing = true,
  className,
}: SegmentedWordProps) {
  if (!segments.length && showPlainWhenMissing) {
    return <span className={cn("font-semibold text-slate-950", sizeClass[size], className)}>{word}</span>;
  }

  return (
    <span className={cn("inline-flex flex-wrap items-baseline font-semibold leading-tight", sizeClass[size], className)}>
      {segments.map((segment, index) => (
        <span key={`${segment.text}-${index}`} className="inline-flex items-baseline">
          <span className={getSegmentClassName(segment, index, segments)}>{segment.text}</span>
          {index < segments.length - 1 ? <span className="segment-separator">·</span> : null}
        </span>
      ))}
    </span>
  );
}

