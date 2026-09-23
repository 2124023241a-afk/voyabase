"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { track } from "@/lib/analytics";
import { messages } from "@/lib/i18n";
import {
  encodeToolShareState,
  TOOL_SHARE_PARAM,
  type ToolShareState,
} from "@/lib/tool-share";
import type { Language } from "@/lib/types";

interface ToolShareButtonProps {
  language: Language;
  state: ToolShareState;
  disabled?: boolean;
}

type CopyStatus = "idle" | "copied" | "error";

export function ToolShareButton({
  language,
  state,
  disabled = false,
}: ToolShareButtonProps) {
  const ui = messages(language);
  const [status, setStatus] = useState<CopyStatus>("idle");

  useEffect(() => {
    if (status === "idle") return;
    const timer = window.setTimeout(() => setStatus("idle"), 1600);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function copyShareLink() {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set(TOOL_SHARE_PARAM, encodeToolShareState(state));
      await navigator.clipboard.writeText(url.toString());
      setStatus("copied");
      track("tool_share_link", { tool: state.tool });
    } catch {
      setStatus("error");
    }
  }

  const label =
    status === "copied"
      ? ui.toolShareLinkCopied
      : status === "error"
        ? ui.toolShareLinkCopyFailed
        : ui.toolCopyShareLink;

  return (
    <div className="mt-3">
      <Button
        type="button"
        variant="outline"
        className="w-full"
        disabled={disabled}
        onClick={() => void copyShareLink()}
      >
        {status === "copied" ? (
          <Check className="size-4" />
        ) : (
          <Copy className="size-4" />
        )}
        {label}
      </Button>
      <p className="mt-2 text-center text-[11px] leading-relaxed text-muted-foreground">
        {ui.toolShareLinkHint}
      </p>
    </div>
  );
}
