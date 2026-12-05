"use client";

import { useRef, useState } from "react";
import {
  BellRing,
  Database,
  Download,
  RefreshCw,
  Trash2,
  Upload,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CURRENCIES } from "@/lib/finance";
import { messages } from "@/lib/i18n";
import { REGIONS, REGION_PRESETS } from "@/lib/regional";
import { parseBackup } from "@/lib/backup";
import { pushConfigured, subscribeToPush } from "@/lib/push";
import type { NomadState } from "@/lib/data-store";
import type {
  CurrencyCode,
  Language,
  Nationality,
  Region,
  Settings,
} from "@/lib/types";

interface SettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  settings: Settings;
  onSave: (settings: Settings) => void;
  onExportBackup: () => void;
  onRestoreBackup: (state: NomadState) => Promise<void>;
  onResetDemo: () => Promise<void>;
  onClearSampleData: () => Promise<void>;
  sampleCount: number;
  deleteAccountEnabled: boolean;
  onDeleteAccount: () => Promise<boolean>;
  language: Language;
  accessToken?: string | null;
}

export function SettingsDialog({
  open,
  onOpenChange,
  settings,
  onSave,
  onExportBackup,
  onRestoreBackup,
  onResetDemo,
  onClearSampleData,
  sampleCount,
  deleteAccountEnabled,
  onDeleteAccount,
  language,
  accessToken,
}: SettingsDialogProps) {
  const ui = messages(language);
  const [form, setForm] = useState<Settings>(() => ({ ...settings }));
  const [error, setError] = useState("");
  const [backupStatus, setBackupStatus] = useState<
    "idle" | "restored" | "error"
  >("idle");
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);
  const [demoAction, setDemoAction] = useState<
    "idle" | "reset-confirm" | "clear-confirm" | "working"
  >("idle");
  const [pushStatus, setPushStatus] = useState<
    "idle" | "enabled" | "not-configured" | "permission-denied" | "failed"
  >("idle");
  const restoreInputRef = useRef<HTMLInputElement>(null);

  function update<K extends keyof Settings>(key: K, value: Settings[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function applyRegionTemplate(region: Region) {
    const preset = REGION_PRESETS[region];
    setForm((current) => ({
      ...current,
      region,
      defaultCurrency: preset.defaultCurrency,
      displayTimezone: preset.displayTimezone,
      language: preset.defaultLanguage,
    }));
  }

  function handleSave() {
    if (!form.displayTimezone.trim()) {
      setError(ui.required);
      return;
    }
    onSave({ ...form, displayTimezone: form.displayTimezone.trim() });
  }

  async function handleRestoreFile(file: File | undefined) {
    if (!file) return;
    try {
      const text = await file.text();
      const state = parseBackup(text);
      await onRestoreBackup(state);
      setBackupStatus("restored");
    } catch {
      setBackupStatus("error");
    } finally {
      if (restoreInputRef.current) restoreInputRef.current.value = "";
    }
  }

  async function handleDeleteAccount() {
    const ok = await onDeleteAccount();
    if (ok) setConfirmDeleteAccount(false);
  }

  async function handleDemoAction(action: "reset" | "clear") {
    setDemoAction("working");
    if (action === "reset") {
      await onResetDemo();
    } else {
      await onClearSampleData();
    }
    setDemoAction("idle");
  }

  async function handleEnablePush() {
    const result = await subscribeToPush(accessToken ?? undefined);
    if (result.ok) {
      setPushStatus("enabled");
    } else if (result.code === "NOT_CONFIGURED") {
      setPushStatus("not-configured");
    } else if (result.code === "PERMISSION_DENIED") {
      setPushStatus("permission-denied");
    } else {
      setPushStatus("failed");
    }
  }

  const regionLabels: Record<Region, string> = {
    global: ui.regionGlobal,
    us: ui.regionUS,
    eu: ui.regionEU,
    jp: ui.regionJP,
  };

  const nationalityLabels: Record<Nationality, string> = {
    US: ui.nationalityUS,
    EU: ui.nationalityEU,
    GB: ui.nationalityGB,
    other: ui.nationalityOther,
  };

  const languageLabels: Record<Language, string> = {
    en: "English",
    zh: "中文",
    ja: "日本語",
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{ui.settings}</DialogTitle>
          <DialogDescription>{ui.settingsDescription}</DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="settings-region">{ui.region}</Label>
            <Select
              value={form.region}
              onValueChange={(value) => update("region", value as Region)}
            >
              <SelectTrigger id="settings-region">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REGIONS.map((region) => (
                  <SelectItem key={region} value={region}>
                    {regionLabels[region]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="settings-language">{ui.language}</Label>
            <Select
              value={form.language}
              onValueChange={(value) => update("language", value as Language)}
            >
              <SelectTrigger id="settings-language">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(["en", "ja", "zh"] as Language[]).map((item) => (
                  <SelectItem key={item} value={item}>
                    {languageLabels[item]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="settings-nationality">
              {ui.nationalityLabel}
            </Label>
            <Select
              value={form.nationality ?? "other"}
              onValueChange={(value) =>
                update("nationality", value as Nationality)
              }
            >
              <SelectTrigger id="settings-nationality">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(
                  ["US", "EU", "GB", "other"] as Nationality[]
                ).map((item) => (
                  <SelectItem key={item} value={item}>
                    {nationalityLabels[item]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {ui.nationalityHint}
            </p>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="settings-currency">{ui.budgetCurrency}</Label>
            <Select
              value={form.defaultCurrency}
              onValueChange={(value) =>
                update("defaultCurrency", value as CurrencyCode)
              }
            >
              <SelectTrigger id="settings-currency">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CURRENCIES.map((currency) => (
                  <SelectItem key={currency} value={currency}>
                    {currency}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="settings-timezone">{ui.timezone}</Label>
            <Input
              id="settings-timezone"
              value={form.displayTimezone}
              onChange={(event) =>
                update("displayTimezone", event.target.value)
              }
              list="timezone-options"
              placeholder="UTC"
            />
            <datalist id="timezone-options">
              <option value="UTC" />
              <option value="America/New_York" />
              <option value="Europe/Brussels" />
              <option value="Asia/Tokyo" />
            </datalist>
            <div className="min-h-4 text-xs">
              {error && <p className="text-destructive">{error}</p>}
            </div>
          </div>

          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="settings-reminder-email">{ui.reminderEmail}</Label>
            <Input
              id="settings-reminder-email"
              type="email"
              value={form.reminderEmail ?? ""}
              onChange={(event) =>
                update("reminderEmail", event.target.value.trim())
              }
              placeholder="you@example.com"
            />
          </div>

          <div className="sm:col-span-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => applyRegionTemplate(form.region)}
            >
              {ui.applyTemplate}
            </Button>
          </div>
        </div>

        <div className="rounded-md border border-border bg-muted/40 p-3">
          <div className="flex items-start gap-2">
            <Database className="mt-0.5 size-4 text-muted-foreground" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-foreground">
                {ui.demoWorkspace}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                {ui.demoWorkspaceHint}
              </p>
              <p className="mt-1 text-[11px] font-medium text-foreground">
                {sampleCount} {ui.sampleRecords}
              </p>
            </div>
          </div>

          {demoAction === "reset-confirm" ? (
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                size="sm"
                onClick={() => void handleDemoAction("reset")}
              >
                <RefreshCw className="size-4" />
                {ui.resetDemoConfirm}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDemoAction("idle")}
              >
                {ui.cancel}
              </Button>
            </div>
          ) : demoAction === "clear-confirm" ? (
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                variant="destructive"
                size="sm"
                onClick={() => void handleDemoAction("clear")}
              >
                <Trash2 className="size-4" />
                {ui.clearSampleDataConfirm}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDemoAction("idle")}
              >
                {ui.cancel}
              </Button>
            </div>
          ) : (
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={demoAction === "working" || sampleCount === 0}
                onClick={() => setDemoAction("reset-confirm")}
              >
                <RefreshCw className="size-4" />
                {ui.resetDemoWorkspace}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={demoAction === "working" || sampleCount === 0}
                onClick={() => setDemoAction("clear-confirm")}
              >
                <Trash2 className="size-4" />
                {ui.clearSampleData}
              </Button>
            </div>
          )}
          <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
            {ui.clearSampleDataHint}
          </p>
        </div>

        <div className="rounded-md border border-border bg-muted/40 p-3">
          <div className="flex items-start gap-2">
            <BellRing className="mt-0.5 size-4 text-muted-foreground" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-foreground">
                {ui.pushNotifications}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                {ui.pushNotificationsHint}
              </p>
            </div>
          </div>
          {pushConfigured() ? (
            <div className="mt-2 flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => void handleEnablePush()}
              >
                {ui.enableNotifications}
              </Button>
              {pushStatus === "enabled" && (
                <span className="text-xs font-medium text-emerald-700">
                  {ui.notificationsEnabled}
                </span>
              )}
              {pushStatus === "permission-denied" && (
                <span className="text-xs text-destructive">
                  {ui.notificationsPermissionDenied}
                </span>
              )}
            </div>
          ) : (
            <p className="mt-2 text-xs text-muted-foreground">
              {ui.notificationsNotConfigured}
            </p>
          )}
        </div>

        <div className="rounded-md border border-border bg-muted/40 p-3">
          <p className="text-xs font-medium text-muted-foreground">
            {ui.backup}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <input
              ref={restoreInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(event) => void handleRestoreFile(event.target.files?.[0])}
            />
            <Button variant="outline" size="sm" onClick={onExportBackup}>
              <Download className="size-4" />
              {ui.exportBackup}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => restoreInputRef.current?.click()}
            >
              <Upload className="size-4" />
              {ui.restoreBackup}
            </Button>
          </div>
          <div className="mt-2 min-h-4 text-xs">
            {backupStatus === "restored" && (
              <p className="font-medium text-emerald-700">
                {ui.backupRestored}
              </p>
            )}
            {backupStatus === "error" && (
              <p className="text-destructive">{ui.backupRestoredError}</p>
            )}
          </div>
        </div>

        {deleteAccountEnabled && (
          <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3">
            <p className="text-xs font-medium text-destructive">
              {ui.deleteAccount}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {ui.deleteAccountHint}
            </p>
            {confirmDeleteAccount ? (
              <div className="mt-2 flex flex-wrap gap-2">
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => void handleDeleteAccount()}
                >
                  {ui.deleteAccountConfirm}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setConfirmDeleteAccount(false)}
                >
                  {ui.cancel}
                </Button>
              </div>
            ) : (
              <Button
                variant="outline"
                size="sm"
                className="mt-2 text-destructive"
                onClick={() => setConfirmDeleteAccount(true)}
              >
                {ui.deleteAccount}
              </Button>
            )}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {ui.cancel}
          </Button>
          <Button onClick={handleSave}>{ui.save}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
