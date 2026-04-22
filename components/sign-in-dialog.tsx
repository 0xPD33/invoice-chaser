"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type Status =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "sent" }
  | { kind: "error"; message: string };

export function SignInDialog({ open, onOpenChange }: Props) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus({ kind: "sending" });
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) {
        setStatus({ kind: "error", message: error.message });
        return;
      }
      setStatus({ kind: "sent" });
    } catch (err) {
      setStatus({
        kind: "error",
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) {
          setStatus({ kind: "idle" });
          setEmail("");
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Sign in</DialogTitle>
          <DialogDescription>
            We will email you a magic link. No password required.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={send} className="space-y-3 pt-1">
          <div>
            <Label htmlFor="email" className="mb-1.5 block text-xs text-muted-foreground">
              Email
            </Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              disabled={status.kind === "sending" || status.kind === "sent"}
            />
          </div>
          <Button
            type="submit"
            className="w-full"
            disabled={
              !email.trim() ||
              status.kind === "sending" ||
              status.kind === "sent"
            }
          >
            {status.kind === "sending" ? "Sending..." : "Send magic link"}
          </Button>

          {status.kind === "sent" && (
            <p className="text-xs text-muted-foreground">
              Check your inbox. The link will sign you in.
            </p>
          )}
          {status.kind === "error" && (
            <p className="text-xs text-destructive">{status.message}</p>
          )}
        </form>
      </DialogContent>
    </Dialog>
  );
}
