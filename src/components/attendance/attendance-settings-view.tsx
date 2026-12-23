"use client";

import React, { useState } from "react";
import { AlertTriangle, CheckCircle2, Lock, MessageSquare } from "lucide-react";
import { useAttendance } from "@/context/attendance-context";
import { renderAttendanceTemplate } from "@/lib/whatsapp-adapter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";

export function AttendanceSettingsView() {
  const { settings, updateSettings, updateTemplate } = useAttendance();
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const flash = (msg: string) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(null), 3000);
  };

  return (
    <div className="space-y-5">
      {/* Honest WhatsApp Integration Status Banner */}
      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-xs text-amber-900">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <div className="leading-relaxed">
          <p className="font-semibold">
            WhatsApp Business Platform Not Connected (Reusing Existing Zoya Agent)
          </p>
          <p className="mt-0.5">
            No <code className="rounded bg-amber-100 px-1 py-0.5">WHATSAPP_ACCESS_TOKEN</code> or <code className="rounded bg-amber-100 px-1 py-0.5">WHATSAPP_PHONE_NUMBER_ID</code> is configured on the server. Notification events are queued and tracked with unique event IDs, but messages honestly fail with <code className="rounded bg-amber-100 px-1 py-0.5">WHATSAPP_NOT_CONNECTED</code> instead of simulating delivery. Attendance saving is never blocked.
          </p>
        </div>
      </div>

      {savedNotice ? (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          {savedNotice}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Zoya Attendance Notification Rules"
            subtitle="Principal-only controls for WhatsApp parent alerts"
          />
          <CardBody className="space-y-3 text-xs">
            <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.notificationsEnabled}
                onChange={(e) => {
                  updateSettings({ notificationsEnabled: e.target.checked });
                  flash("Master notification toggle updated.");
                }}
                className="mt-0.5"
              />
              <span>
                <strong className="text-slate-900">Enable Attendance WhatsApp Notifications</strong>
                <span className="mt-0.5 block text-[11px] text-slate-500">
                  Triggers only after submitted attendance is committed (never on drafts).
                </span>
              </span>
            </label>

            <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 px-3.5 py-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.notifyOnAbsence}
                onChange={(e) => {
                  updateSettings({ notifyOnAbsence: e.target.checked });
                  flash("Absence alert rule updated.");
                }}
                className="mt-0.5"
              />
              <span>
                <strong className="text-slate-900">Absence Notifications</strong>
                <span className="mt-0.5 block text-[11px] text-slate-500">Notify guardians when marked Absent.</span>
              </span>
            </label>

            <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 px-3.5 py-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.notifyOnLate}
                onChange={(e) => {
                  updateSettings({ notifyOnLate: e.target.checked });
                  flash("Late arrival alert rule updated.");
                }}
                className="mt-0.5"
              />
              <span>
                <strong className="text-slate-900">Late Arrival Notifications</strong>
                <span className="mt-0.5 block text-[11px] text-slate-500">Separate optional rule for Late status.</span>
              </span>
            </label>

            <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 px-3.5 py-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.notifyOnCorrection}
                onChange={(e) => {
                  updateSettings({ notifyOnCorrection: e.target.checked });
                  flash("Correction alert rule updated.");
                }}
                className="mt-0.5"
              />
              <span>
                <strong className="text-slate-900">Attendance Correction Notifications</strong>
                <span className="mt-0.5 block text-[11px] text-slate-500">
                  Sends update when Absent/Late is corrected (e.g., to Present).
                </span>
              </span>
            </label>

            <div className="space-y-1.5 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3.5 py-2.5 text-[11px] text-slate-500">
              <div className="flex items-center gap-1.5 font-semibold text-slate-700">
                <Lock className="h-3.5 w-3.5" />
                Future-Compatible Zoya Slots (Not Implemented in Phase 5)
              </div>
              <p>• Fee payment reminders — deferred to Phase 7</p>
              <p>• School announcements — deferred to future phase</p>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Attendance Policy & Retry Controls"
            subtitle="Correction window, low attendance threshold, and delivery retries"
          />
          <CardBody className="space-y-4 text-xs">
            <div>
              <label className="font-medium text-slate-700">Teacher Correction Window (days)</label>
              <input
                type="number"
                min={0}
                max={30}
                value={settings.correctionWindowDays}
                onChange={(e) => updateSettings({ correctionWindowDays: Math.max(0, Number(e.target.value) || 0) })}
                className="mt-1 h-9 w-28 rounded-lg border border-slate-300 px-3 tabular-nums"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Edits older than this window are restricted to the Principal.
              </p>
            </div>
            <div>
              <label className="font-medium text-slate-700">Low Attendance Threshold (%)</label>
              <input
                type="number"
                min={50}
                max={100}
                value={settings.lowAttendanceThresholdPct}
                onChange={(e) => updateSettings({ lowAttendanceThresholdPct: Math.max(50, Math.min(100, Number(e.target.value) || 85)) })}
                className="mt-1 h-9 w-28 rounded-lg border border-slate-300 px-3 tabular-nums"
              />
            </div>
            <div>
              <label className="font-medium text-slate-700">Notification Max Retry Attempts</label>
              <input
                type="number"
                min={1}
                max={5}
                value={settings.maxRetries}
                onChange={(e) => updateSettings({ maxRetries: Math.max(1, Math.min(5, Number(e.target.value) || 3)) })}
                className="mt-1 h-9 w-28 rounded-lg border border-slate-300 px-3 tabular-nums"
              />
            </div>
            <Button size="sm" variant="outline" onClick={() => flash("Policy parameters saved.")}>
              Save Policy Settings
            </Button>
          </CardBody>
        </Card>
      </div>

      {/* Dynamic Templates */}
      <Card>
        <CardHeader
          title="WhatsApp Message Templates (Zoya)"
          subtitle="Dynamic placeholders: [Student Name], [Class/Section], [Date], [Status]"
        />
        <CardBody className="space-y-4 text-xs">
          {(["absence", "late", "correction"] as const).map((type) => (
            <div key={type} className="space-y-1.5 rounded-lg border border-slate-200 p-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-semibold capitalize text-slate-900">
                  <MessageSquare className="h-3.5 w-3.5 text-[#0f2942]" />
                  {type} Notification Template
                </span>
                <Badge variant="neutral">Dynamic</Badge>
              </div>
              <textarea
                rows={2}
                value={settings.templates[type]}
                onChange={(e) => updateTemplate(type, e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <p className="rounded bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-600">
                <strong>Preview:</strong>{" "}
                {renderAttendanceTemplate(settings.templates[type], {
                  studentName: "Aarav Sharma",
                  classLabel: "Grade 8-A",
                  date: "2026-12-23",
                  status: "Present",
                })}
              </p>
            </div>
          ))}
        </CardBody>
      </Card>
    </div>
  );
}
