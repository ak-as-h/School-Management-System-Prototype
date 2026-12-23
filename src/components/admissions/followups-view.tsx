"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle2, Plus } from "lucide-react";
import { ADM_TODAY, useAdmissions } from "@/context/admissions-context";
import { useAuth } from "@/context/auth-context";
import type { FollowUpOutcome } from "@/types/admissions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";

const OUTCOMES: { id: FollowUpOutcome; label: string }[] = [
  { id: "interested", label: "Interested" },
  { id: "requested_info", label: "Requested More Information" },
  { id: "call_back_later", label: "Call Back Later" },
  { id: "no_response", label: "No Response" },
  { id: "not_interested", label: "Not Interested" },
  { id: "application_started", label: "Application Started" },
  { id: "admission_confirmed", label: "Admission Confirmed" },
];

export function FollowUpsView() {
  const { users } = useAuth();
  const { enquiries, followUps, scheduleFollowUp, completeFollowUp, rescheduleFollowUp } = useAdmissions();
  const staff = useMemo(() => users.filter((u) => u.role === "office" || u.role === "principal"), [users]);

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    enquiryId: enquiries[0]?.id ?? "",
    scheduledDate: ADM_TODAY,
    assignedStaffId: "usr-office-01",
    notes: "",
  });
  const [completingId, setCompletingId] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<FollowUpOutcome>("interested");
  const [outcomeNotes, setOutcomeNotes] = useState("");

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" />
          Schedule Follow-up
        </Button>
      </div>

      <Card>
        <CardHeader title="Follow-Up Management" subtitle={`Reference date: ${ADM_TODAY} · Overdue items highlighted`} />
        <div className="divide-y divide-slate-100">
          {followUps.map((f) => {
            const enq = enquiries.find((e) => e.id === f.enquiryId);
            const overdue = f.status === "pending" && f.scheduledDate < ADM_TODAY;
            return (
              <div key={f.id} className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center text-xs">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">{enq?.studentName ?? f.enquiryId}</span>
                    <Badge variant={f.status === "completed" ? "success" : overdue ? "danger" : "warning"}>
                      {f.status === "completed" ? "Completed" : overdue ? "Overdue" : "Pending"}
                    </Badge>
                    {f.outcome ? <Badge variant="info">{f.outcome.replaceAll("_", " ")}</Badge> : null}
                  </div>
                  <p className="text-slate-600">{f.notes}</p>
                  <p className="text-[11px] text-slate-400">
                    Scheduled: {f.scheduledDate} · Assigned: {users.find((u) => u.id === f.assignedStaffId)?.fullName ?? "—"}
                  </p>
                </div>

                {f.status === "pending" ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="date"
                      aria-label="Reschedule date"
                      defaultValue={f.scheduledDate}
                      onChange={(e) => rescheduleFollowUp(f.id, e.target.value)}
                      className="h-8 rounded border border-slate-300 bg-white px-2 text-[11px]"
                    />
                    <Button variant="outline" size="sm" onClick={() => { setCompletingId(f.id); setOutcomeNotes(f.notes); }}>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Record Outcome
                    </Button>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Schedule Follow-up" size="sm">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            scheduleFollowUp(form);
            setOpen(false);
            setForm({ ...form, notes: "" });
          }}
          className="space-y-3 text-xs"
        >
          <div>
            <label className="font-medium text-slate-700">Enquiry</label>
            <select value={form.enquiryId} onChange={(e) => setForm({ ...form, enquiryId: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5">
              {enquiries.map((enq) => <option key={enq.id} value={enq.id}>{enq.studentName} ({enq.enquiryCode})</option>)}
            </select>
          </div>
          <div>
            <label className="font-medium text-slate-700">Date</label>
            <input type="date" required value={form.scheduledDate} onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" />
          </div>
          <div>
            <label className="font-medium text-slate-700">Assigned Staff</label>
            <select value={form.assignedStaffId} onChange={(e) => setForm({ ...form, assignedStaffId: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5">
              {staff.map((u) => <option key={u.id} value={u.id}>{u.fullName}</option>)}
            </select>
          </div>
          <div>
            <label className="font-medium text-slate-700">Notes *</label>
            <textarea required rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm">Schedule</Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(completingId)} onClose={() => setCompletingId(null)} title="Complete Follow-up" size="sm">
        <div className="space-y-3 text-xs">
          <div>
            <label className="font-medium text-slate-700">Outcome</label>
            <select value={outcome} onChange={(e) => setOutcome(e.target.value as FollowUpOutcome)} className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5">
              {OUTCOMES.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
            </select>
          </div>
          <div>
            <label className="font-medium text-slate-700">Call Outcome Notes</label>
            <textarea rows={2} value={outcomeNotes} onChange={(e) => setOutcomeNotes(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" size="sm" onClick={() => setCompletingId(null)}>Cancel</Button>
            <Button
              size="sm"
              onClick={() => {
                if (completingId) completeFollowUp(completingId, outcome, outcomeNotes);
                setCompletingId(null);
              }}
            >
              Mark Completed
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
