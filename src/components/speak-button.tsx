"use client";

import { Volume2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SpeakButtonProps {
  text: string;
  audioUrl?: string | null;
  onSpeak: (text: string, audioUrl?: string | null) => void;
  className?: string;
  label?: string;
}

export function SpeakButton({ text, audioUrl, onSpeak, className, label }: SpeakButtonProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn("text-slate-500 hover:text-slate-950", className)}
      aria-label={label ?? `朗读 ${text}`}
      title={label ?? `朗读 ${text}`}
      onClick={(event) => {
        event.stopPropagation();
        onSpeak(text, audioUrl);
      }}
    >
      <Volume2 aria-hidden="true" />
    </Button>
  );
}

