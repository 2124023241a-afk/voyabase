"use client";

import { useState } from "react";
import { Loader2, LogIn, LogOut, Mail } from "lucide-react";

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
import { messages } from "@/lib/i18n";
import { useSupabaseAuth } from "@/hooks/use-supabase-auth";
import type { Language } from "@/lib/types";

export function AccountControl({ language }: { language: Language }) {
  const ui = messages(language);
  const { user, signInWithEmail, signOut } = useSupabaseAuth();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<
    | "idle"
    | "sending"
    | "sent"
    | "failed"
    | "rate-limited"
    | "not-configured"
  >("idle");
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSend() {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setStatus("failed");
      return;
    }
    setStatus("sending");
    const result = await signInWithEmail(email);
    if (result.ok) {
      setStatus("sent");
    } else if (result.code === "NOT_CONFIGURED") {
      setStatus("not-configured");
    } else if (result.code === "RATE_LIMITED") {
      setStatus("rate-limited");
    } else {
      setStatus("failed");
      setErrorMessage(result.message || "");
    }
  }

  if (user) {
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={() => void signOut()}
        className="sm:min-w-24 sm:justify-center"
        title={ui.signOut}
      >
        <LogOut className="size-4" />
        <span className="hidden sm:inline">{ui.signOut}</span>
      </Button>
    );
  }

  return (
    <>
      <Button
        variant="outline"
        size="icon"
        className="sm:min-w-24 sm:justify-center sm:px-3"
        onClick={() => setOpen(true)}
        title={ui.signIn}
        aria-label={ui.signIn}
      >
        <LogIn className="size-4" />
        <span className="hidden sm:inline">{ui.signIn}</span>
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{ui.signIn}</DialogTitle>
            <DialogDescription>{ui.account}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="auth-email">{ui.authEmail}</Label>
            <Input
              id="auth-email"
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setErrorMessage("");
                setStatus("idle");
              }}
              placeholder="you@example.com"
            />
            <div className="min-h-4 text-xs" aria-live="polite">
              {status === "sent" && (
                <p className="font-medium text-emerald-700">
                  {ui.checkEmail}
                </p>
              )}
              {status === "failed" && (
                <p className="text-destructive">
                  {errorMessage || ui.authSendFailed}
                </p>
              )}
              {status === "rate-limited" && (
                <p className="text-destructive">{ui.authRateLimited}</p>
              )}
              {status === "not-configured" && (
                <p className="text-muted-foreground">
                  {ui.authNotConfigured}
                </p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              {ui.cancel}
            </Button>
            <Button
              onClick={() => void handleSend()}
              disabled={status === "sending"}
            >
              {status === "sending" ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Mail className="size-4" />
              )}
              {ui.sendMagicLink}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
