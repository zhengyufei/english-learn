"use client";

import { RotateCcw, Search } from "lucide-react";
import * as Tabs from "@radix-ui/react-tabs";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { SegmentType, WordStatus } from "@/lib/types";
import { useWordFilters } from "@/store/use-word-filters";

const TYPE_OPTIONS: Array<{ value: "" | SegmentType; label: string }> = [
  { value: "", label: "全部类型" },
  { value: "prefix", label: "含前缀" },
  { value: "root", label: "含词根" },
  { value: "suffix", label: "含后缀" },
  { value: "connector", label: "含连接" },
];

const STATUS_OPTIONS: Array<{ value: WordStatus; label: string }> = [
  { value: "all", label: "全部" },
  { value: "done", label: "已拆解" },
  { value: "pending", label: "待拆解" },
];

export function FilterToolbar() {
  const q = useWordFilters((state) => state.q);
  const frag = useWordFilters((state) => state.frag);
  const type = useWordFilters((state) => state.type);
  const status = useWordFilters((state) => state.status);
  const setQuery = useWordFilters((state) => state.setQuery);
  const setFragment = useWordFilters((state) => state.setFragment);
  const setType = useWordFilters((state) => state.setType);
  const setStatus = useWordFilters((state) => state.setStatus);
  const reset = useWordFilters((state) => state.reset);

  return (
    <div className="grid gap-3 border-y border-slate-200 bg-white/80 px-4 py-3 backdrop-blur md:grid-cols-[minmax(180px,1.1fr)_minmax(180px,1fr)_auto_auto_auto] md:items-center lg:px-6">
      <label className="relative block">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
        <Input
          value={q}
          onChange={(event) => setQuery(event.target.value.trim())}
          placeholder="搜单词"
          className="pl-9"
          aria-label="搜单词"
        />
      </label>

      <Input
        value={frag}
        onChange={(event) => setFragment(event.target.value.trim())}
        placeholder="按片段过滤，如 port"
        aria-label="按片段过滤"
      />

      <Select value={type || "all"} onValueChange={(value) => setType(value === "all" ? "" : (value as SegmentType))}>
        <SelectTrigger aria-label="选择词根类型">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {TYPE_OPTIONS.map((option) => (
            <SelectItem key={option.value || "all"} value={option.value || "all"}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Tabs.Root value={status} onValueChange={(value) => setStatus(value as WordStatus)}>
        <Tabs.List
          aria-label="拆解状态"
          className="inline-flex h-10 rounded-md border border-slate-200 bg-slate-50 p-1"
        >
          {STATUS_OPTIONS.map((option) => (
            <Tabs.Trigger
              key={option.value}
              value={option.value}
              className="rounded-sm px-3 text-sm font-medium text-slate-600 transition data-[state=active]:bg-white data-[state=active]:text-slate-950 data-[state=active]:shadow-sm"
            >
              {option.label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
      </Tabs.Root>

      <Button type="button" variant="ghost" onClick={reset} aria-label="清除筛选">
        <RotateCcw aria-hidden="true" />
        清除
      </Button>
    </div>
  );
}

