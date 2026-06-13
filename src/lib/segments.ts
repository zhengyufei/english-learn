import { cn } from "@/lib/utils";
import type { Segment, SegmentType } from "@/lib/types";

export const TYPE_LABEL: Record<SegmentType, string> = {
  prefix: "前缀",
  root: "词根",
  suffix: "后缀",
  connector: "连接",
};

export function getTypeLabel(type: SegmentType) {
  return TYPE_LABEL[type];
}

export function joinSegments(segments: Segment[]) {
  return segments.map((segment) => segment.text).join("·");
}

export function buildRootIndexMap(segments: Segment[]) {
  const map: Record<number, number> = {};
  let rootIndex = 0;
  segments.forEach((segment, index) => {
    if (segment.type === "root") {
      map[index] = rootIndex;
      rootIndex += 1;
    }
  });
  return map;
}

export function getSegmentClassName(segment: Segment, index: number, segments: Segment[]) {
  if (segment.type === "root") {
    const rootIndex = buildRootIndexMap(segments)[index] ?? 0;
    return cn("segment-token", `text-root-${rootIndex % 4}`, `border-root-${rootIndex % 4}`);
  }

  return cn("segment-token", `text-${segment.type}`, `border-${segment.type}`);
}
