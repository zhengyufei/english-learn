import { describe, expect, it } from "vitest";

import {
  buildRootIndexMap,
  getSegmentClassName,
  getTypeLabel,
  joinSegments,
} from "@/lib/segments";
import type { Segment } from "@/lib/types";

const morningSegments: Segment[] = [
  { text: "morn", type: "root", phon: "mɔːrn", meaning: "早晨；黎明" },
  { text: "ing", type: "suffix", phon: "ɪŋ", meaning: "名词后缀" },
];

describe("segment helpers", () => {
  it("joins segment text with the middle dot used by the UI", () => {
    expect(joinSegments(morningSegments)).toBe("morn·ing");
  });

  it("indexes only root segments so multiple roots receive alternating colors", () => {
    const segments: Segment[] = [
      { text: "bio", type: "root", phon: "baɪ", meaning: "生命" },
      { text: "graph", type: "root", phon: "ɡræf", meaning: "写" },
      { text: "y", type: "suffix", phon: "i", meaning: "名词后缀" },
    ];

    expect(buildRootIndexMap(segments)).toEqual({ 0: 0, 1: 1 });
    expect(getSegmentClassName(segments[0], 0, segments)).toContain("text-root-0");
    expect(getSegmentClassName(segments[1], 1, segments)).toContain("text-root-1");
    expect(getSegmentClassName(segments[2], 2, segments)).toContain("text-suffix");
  });

  it("uses learner-friendly Chinese labels for segment types", () => {
    expect(getTypeLabel("prefix")).toBe("前缀");
    expect(getTypeLabel("root")).toBe("词根");
    expect(getTypeLabel("suffix")).toBe("后缀");
    expect(getTypeLabel("connector")).toBe("连接");
  });
});
