"use client";

import { useRef, useState } from "react";
import { CalendarPlus, FileUp } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDate } from "@/lib/format";
import { messages } from "@/lib/i18n";
import {
  guessStayFromEvent,
  parseIcsEvents,
  type ParsedIcsEvent,
} from "@/lib/ics-import";
import { FREE_STAY_LIMIT } from "@/lib/plan-limits";
import type { Plan } from "@/lib/plan";
import { createId } from "@/lib/utils";
import type { Language, Stay } from "@/lib/types";

interface Candidate {
  event: ParsedIcsEvent;
  city: string;
  country: string;
  countryCode: string;
  selected: boolean;
}

export function ImportCalendarDialog({
  open,
  onOpenChange,
  language,
  plan = "free",
  existingStays,
  onImport,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  language: Language;
  plan?: Plan;
  existingStays: number;
  onImport: (stays: Stay[]) => void;
}) {
  const ui = messages(language);
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState("");
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [importedCount, setImportedCount] = useState<number | null>(null);

  const remaining =
    plan === "pro" ? Infinity : Math.max(0, FREE_STAY_LIMIT - existingStays);
  const selected = candidates.filter((item) => item.selected);
  const importable =
    remaining === Infinity ? selected : selected.slice(0, remaining);
  const limited = selected.length > importable.length;

  async function handleFile(file: File | undefined) {
    if (!file) return;
    const text = await file.text();
    setFileName(file.name);
    setImportedCount(null);
    const events = parseIcsEvents(text);
    setCandidates(
      events.map((event) => {
        const guess = guessStayFromEvent(event);
        return {
          event,
          city: guess?.city ?? "",
          country: guess?.country ?? "",
          countryCode: guess?.countryCode ?? "",
          selected: Boolean(guess),
        };
      }),
    );
  }

  function toggle(uid: string) {
    setCandidates((current) =>
      current.map((item) =>
        item.event.uid === uid ? { ...item, selected: !item.selected } : item,
      ),
    );
  }

  function handleImport() {
    if (importable.length === 0) return;
    const stays: Stay[] = importable.map((item) => ({
      id: createId("stay"),
      city: item.city,
      country: item.country,
      countryCode: item.countryCode,
      startDate: item.event.startDate,
      endDate: item.event.endDate,
      visaType: "tourist",
      visaDaysLeft: 30,
      budgetCurrency: "USD",
      budgetAmount: 0,
      notes: item.event.summary,
    }));
    onImport(stays);
    setImportedCount(stays.length);
    setCandidates([]);
    setFileName("");
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{ui.importCalendar}</DialogTitle>
          <DialogDescription>{ui.importCalendarHint}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <input
            ref={inputRef}
            type="file"
            accept=".ics,text/calendar"
            className="hidden"
            onChange={(event) => void handleFile(event.target.files?.[0])}
          />
          <Button
            variant="outline"
            className="w-full"
            onClick={() => inputRef.current?.click()}
          >
            <FileUp className="size-4" />
            {fileName || ui.importCalendarChoose}
          </Button>

          {fileName && candidates.length === 0 && importedCount == null && (
            <p className="text-sm text-muted-foreground">
              {ui.importCalendarNone}
            </p>
          )}

          {candidates.length > 0 && (
            <div>
              <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>
                  {ui.importCalendarFound}: {candidates.length}
                </span>
                <span>{ui.importCalendarUnmatched}</span>
              </div>
              <ul className="mt-2 max-h-64 divide-y divide-border overflow-y-auto rounded-md border border-border">
                {candidates.map((item) => (
                  <li key={item.event.uid || item.event.startDate}>
                    <label className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm">
                      <input
                        type="checkbox"
                        checked={item.selected}
                        onChange={() => toggle(item.event.uid)}
                        disabled={!item.city}
                        className="size-4 shrink-0"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">
                          {item.event.summary || item.event.location || "-"}
                        </span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          {formatDate(item.event.startDate, language)} –{" "}
                          {formatDate(item.event.endDate, language)}
                        </span>
                      </span>
                      {item.city ? (
                        <Badge variant="active">
                          {item.city}
                          {item.countryCode ? ` · ${item.countryCode}` : ""}
                        </Badge>
                      ) : (
                        <Badge variant="outline">
                          {ui.importCalendarUnknown}
                        </Badge>
                      )}
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {importedCount != null && (
            <p className="text-sm font-medium text-emerald-700">
              {ui.importCalendarSuccess}: {importedCount}
            </p>
          )}

          {limited && (
            <p className="text-xs text-destructive">{ui.planLimitStays}</p>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {ui.cancel}
          </Button>
          <Button
            disabled={importable.length === 0}
            onClick={handleImport}
          >
            <CalendarPlus className="size-4" />
            {ui.importCalendarImport} ({importable.length})
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}