"use client";

import React, { useState } from "react";
import { KeyRound, ShieldCheck } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import type { UserProfile } from "@/types/auth";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";

export function CredentialResetModal({
  open,
  onClose,
  targetUser,
}: {
  open: boolean;
  onClose: () => void;
  targetUser: UserProfile | null;
}) {
  const { requestCredentialReset } = useAuth();
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!targetUser) return null;

  const handleConfirm = () => {
    setError(null);
    const res = requestCredentialReset(targetUser.id);
    if (!res.success) {
      setError(res.error ?? "Unable to initiate credential reset.");
      return;
    }
    setCompleted(true);
  };

  const handleClose = () => {
    setCompleted(false);
    setError(null);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Initiate Secure Credential Reset"
      subtitle={`Account: ${targetUser.fullName} (${targetUser.email})`}
      size="sm"
    >
      {completed ? (
        <div className="space-y-4">
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800">
            <div className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <div>
                <p className="font-semibold">Reset Flag Recorded (Phase 1 Preview)</p>
                <p className="mt-1 leading-relaxed">
                  The account is now marked as requiring a credential reset. In Phase 2, the backend auth service will email a signed, time-limited one-time reset link to{" "}
                  <strong>{targetUser.email}</strong> — administrators never view or type plaintext user passwords.
                </p>
              </div>
            </div>
          </div>
          <div className="flex justify-end">
            <Button onClick={handleClose}>Close</Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600">
            <div className="flex items-start gap-2">
              <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-[#0f2942]" />
              <p>
                This action flags <strong>{targetUser.fullName}</strong>&apos;s account for a secure password reset workflow. No email is sent in Phase 1 because external mail services and backend auth tokens are not yet connected.
              </p>
            </div>
          </div>

          {error ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          ) : null}

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button onClick={handleConfirm}>Flag Reset Workflow</Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
