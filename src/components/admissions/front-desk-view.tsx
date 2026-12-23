"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, LogOut, Plus } from "lucide-react";
import { ADM_TODAY, useAdmissions } from "@/context/admissions-context";
import { useAuth } from "@/context/auth-context";
import { cn } from "@/lib/utils";
import type { AppointmentStatus, VisitorType } from "@/types/admissions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { StatCard } from "@/components/ui/stat-card";

export function FrontDeskView({
  initialTab = "dashboard",
}: {
  initialTab?: "dashboard" | "visitors" | "appointments" | "school_info";
}) {
  const { users, currentUser } = useAuth();
  const {
    visitors,
    appointments,
    schoolInfo,
    checkInVisitor,
    checkOutVisitor,
    createAppointment,
    updateAppointmentStatus,
    updateSchoolInfo,
  } = useAdmissions();

  const [tab, setTab] = useState(initialTab);
  const [visOpen, setVisOpen] = useState(false);
  const [visForm, setVisForm] = useState({ name: "", phone: "", type: "prospective_parent" as VisitorType, purpose: "", personToMeet: "Admissions Desk", remarks: "" });

  const [aptOpen, setAptOpen] = useState(false);
  const [aptForm, setAptForm] = useState({ visitorName: "", phone: "", date: ADM_TODAY, time: "11:00", staffId: "usr-office-01", department: "Admissions Desk", purpose: "" });
  const [aptErr, setAptErr] = useState<string | null>(null);

  const [infoDraft, setInfoDraft] = useState(schoolInfo);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [visErr, setVisErr] = useState<string | null>(null);
  const [visQuery, setVisQuery] = useState("");
  const [visTypeFilter, setVisTypeFilter] = useState<"all" | VisitorType>("all");

  useEffect(() => {
    setInfoDraft(schoolInfo);
  }, [schoolInfo]);

  const filteredVisitors = useMemo(() => {
    const q = visQuery.trim().toLowerCase();
    return visitors.filter((v) => {
      if (visTypeFilter !== "all" && v.type !== visTypeFilter) return false;
      if (!q) return true;
      return (
        v.name.toLowerCase().includes(q) ||
        v.phone.toLowerCase().includes(q) ||
        v.badgeNo.toLowerCase().includes(q)
      );
    });
  }, [visitors, visQuery, visTypeFilter]);

  const staffOptions = users.filter((u) => u.role === "office" || u.role === "principal");
  const currentVisitors = visitors.filter((v) => !v.checkOutTime);
  const isPrincipal = currentUser?.role === "principal";

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-medium text-slate-500">Front Desk Operations · Visitors, Appointments & Official School Info</p>
        <h1 className="mt-0.5 text-xl font-semibold text-slate-900 sm:text-2xl">Front Desk Management</h1>
      </div>

      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-2.5">
        {([
          { id: "dashboard", label: "Front Desk Dashboard" },
          { id: "visitors", label: `Visitors (${currentVisitors.length} inside)` },
          { id: "appointments", label: `Appointments (${appointments.length})` },
          { id: "school_info", label: "School Information" },
        ] as const).map((t) => (
          <button key={t.id} type="button" onClick={() => setTab(t.id)} className={cn("rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer", tab === t.id ? "bg-[#0f2942] text-white" : "border border-slate-200 bg-white text-slate-600")}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === "dashboard" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Current Visitors" value={currentVisitors.length} tone="warning" />
          <StatCard label="Total Visitors Today" value={visitors.length} />
          <StatCard label="Appointments Today" value={appointments.filter((a) => a.date === ADM_TODAY).length} />
          <StatCard label="Confirmed" value={appointments.filter((a) => a.status === "confirmed").length} tone="success" />
        </div>
      ) : null}

      {tab === "visitors" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2 text-xs">
              <input type="search" value={visQuery} onChange={(e) => setVisQuery(e.target.value)} placeholder="Search name, phone, badge..." className="h-9 rounded-lg border border-slate-300 bg-white px-3" />
              <select value={visTypeFilter} onChange={(e) => setVisTypeFilter(e.target.value as "all" | VisitorType)} className="h-9 rounded-lg border border-slate-300 bg-white px-2.5">
                <option value="all">All Types</option>
                <option value="parent">Parent</option>
                <option value="prospective_parent">Prospective Parent</option>
                <option value="student">Student</option>
                <option value="vendor">Vendor</option>
                <option value="staff_visitor">Staff Visitor</option>
                <option value="other">Other</option>
              </select>
            </div>
            <Button size="sm" onClick={() => { setVisErr(null); setVisOpen(true); }}><Plus className="h-4 w-4" />Check In Visitor</Button>
          </div>
          <Card>
            <CardHeader title="Visitor Log" subtitle="Current campus visitors and history (restricted from unauthorized roles)" />
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Badge</th>
                    <th className="px-5 py-3">Visitor</th>
                    <th className="px-5 py-3">Type / Purpose</th>
                    <th className="px-5 py-3">Check-In / Out</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredVisitors.map((v) => (
                    <tr key={v.id}>
                      <td className="px-5 py-3 font-mono text-slate-600">{v.badgeNo}</td>
                      <td className="px-5 py-3"><p className="font-semibold text-slate-900">{v.name}</p><p className="text-[11px] text-slate-500">{v.phone}</p></td>
                      <td className="px-5 py-3"><Badge variant="neutral" className="capitalize">{v.type.replace("_", " ")}</Badge><p className="mt-0.5 text-[11px] text-slate-600">{v.purpose} → {v.personToMeet}</p></td>
                      <td className="px-5 py-3 tabular-nums text-slate-600">In {v.checkInTime} · {v.checkOutTime ? `Out ${v.checkOutTime}` : "On campus"}</td>
                      <td className="px-5 py-3 text-right">
                        {!v.checkOutTime ? (
                          <Button variant="outline" size="sm" onClick={() => checkOutVisitor(v.id)}><LogOut className="h-3.5 w-3.5" />Check Out</Button>
                        ) : <Badge variant="success">Completed</Badge>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      ) : null}

      {tab === "appointments" ? (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button size="sm" onClick={() => { setAptErr(null); setAptOpen(true); }}><Plus className="h-4 w-4" />New Appointment</Button>
          </div>
          <Card>
            <CardHeader title="Appointment Schedule" subtitle="Conflicts for the same staff member at the same date & time are blocked automatically" />
            <div className="divide-y divide-slate-100 text-xs">
              {appointments.map((a) => (
                <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                  <div>
                    <p className="font-semibold text-slate-900">{a.visitorName} — {a.purpose}</p>
                    <p className="text-[11px] text-slate-500">{a.date} · {a.time} · Host: {users.find((u) => u.id === a.staffId)?.fullName ?? a.department}</p>
                  </div>
                  <select
                    value={a.status}
                    onChange={(e) => updateAppointmentStatus(a.id, e.target.value as AppointmentStatus)}
                    className="h-8 rounded border border-slate-300 bg-white px-2 text-xs capitalize"
                  >
                    <option value="scheduled">Scheduled</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                    <option value="missed">Missed</option>
                  </select>
                </div>
              ))}
            </div>
          </Card>
        </div>
      ) : null}

      {tab === "school_info" ? (
        <Card>
          <CardHeader title="Official School Information" subtitle="Used by Front Desk, Ancy (Voice), and Nila (Front Desk) — Principal editable only" />
          <CardBody className="space-y-4 text-xs">
            {infoMsg ? <div className="flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-800"><CheckCircle2 className="h-4 w-4" />{infoMsg}</div> : null}
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label className="font-medium text-slate-700">Phone</label><input disabled={!isPrincipal} value={infoDraft.phone} onChange={(e) => setInfoDraft({ ...infoDraft, phone: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 disabled:bg-slate-50" /></div>
              <div><label className="font-medium text-slate-700">Email</label><input disabled={!isPrincipal} value={infoDraft.email} onChange={(e) => setInfoDraft({ ...infoDraft, email: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 disabled:bg-slate-50" /></div>
              <div className="sm:col-span-2"><label className="font-medium text-slate-700">Office Working Hours</label><input disabled={!isPrincipal} value={infoDraft.workingHours} onChange={(e) => setInfoDraft({ ...infoDraft, workingHours: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 disabled:bg-slate-50" /></div>
              <div className="sm:col-span-2"><label className="font-medium text-slate-700">Admission Overview</label><textarea disabled={!isPrincipal} rows={2} value={infoDraft.admissionOverview} onChange={(e) => setInfoDraft({ ...infoDraft, admissionOverview: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 disabled:bg-slate-50" /></div>
            </div>
            <div>
              <p className="font-semibold text-slate-800">FAQs</p>
              <div className="mt-2 space-y-2">
                {schoolInfo.faqs.map((faq) => (
                  <div key={faq.question} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <p className="font-semibold text-slate-900">{faq.question}</p>
                    <p className="mt-0.5 text-slate-600">{faq.answer}</p>
                  </div>
                ))}
              </div>
            </div>
            {isPrincipal ? (
              <Button size="sm" onClick={() => { updateSchoolInfo(infoDraft); setInfoMsg("Official school information saved."); }}>Save Official Information</Button>
            ) : null}
          </CardBody>
        </Card>
      ) : null}

      <Modal open={visOpen} onClose={() => setVisOpen(false)} title="Visitor Check-In" size="sm">
        <form onSubmit={(e) => {
          e.preventDefault();
          setVisErr(null);
          const res = checkInVisitor({ ...visForm, date: ADM_TODAY, checkInTime: new Date().toTimeString().slice(0, 5) });
          if (!res.ok) { setVisErr(res.error ?? "Check-in failed."); return; }
          setVisOpen(false);
          setVisForm({ ...visForm, name: "", phone: "", purpose: "" });
        }} className="space-y-3 text-xs">
          <div><label className="font-medium text-slate-700">Visitor Name *</label><input required value={visForm.name} onChange={(e) => setVisForm({ ...visForm, name: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" /></div>
          <div><label className="font-medium text-slate-700">Phone *</label><input required value={visForm.phone} onChange={(e) => setVisForm({ ...visForm, phone: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" /></div>
          <div><label className="font-medium text-slate-700">Visitor Type</label><select value={visForm.type} onChange={(e) => setVisForm({ ...visForm, type: e.target.value as VisitorType })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5"><option value="parent">Parent</option><option value="prospective_parent">Prospective Parent</option><option value="student">Student</option><option value="vendor">Vendor</option><option value="staff_visitor">Staff Visitor</option><option value="other">Other</option></select></div>
          <div><label className="font-medium text-slate-700">Purpose *</label><input required value={visForm.purpose} onChange={(e) => setVisForm({ ...visForm, purpose: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" /></div>
          <div><label className="font-medium text-slate-700">Person / Department to Meet</label><input value={visForm.personToMeet} onChange={(e) => setVisForm({ ...visForm, personToMeet: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" /></div>
          {visErr ? <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-rose-700"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /><span>{visErr}</span></div> : null}
          <div className="flex justify-end gap-2 pt-2"><Button variant="outline" size="sm" onClick={() => setVisOpen(false)}>Cancel</Button><Button type="submit" size="sm">Check In</Button></div>
        </form>
      </Modal>

      <Modal open={aptOpen} onClose={() => setAptOpen(false)} title="Schedule Appointment" size="sm">
        <form onSubmit={(e) => { e.preventDefault(); setAptErr(null); const res = createAppointment(aptForm); if (!res.ok) { setAptErr(res.error ?? "Conflict"); return; } setAptOpen(false); }} className="space-y-3 text-xs">
          <div><label className="font-medium text-slate-700">Visitor Name *</label><input required value={aptForm.visitorName} onChange={(e) => setAptForm({ ...aptForm, visitorName: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" /></div>
          <div><label className="font-medium text-slate-700">Phone *</label><input required value={aptForm.phone} onChange={(e) => setAptForm({ ...aptForm, phone: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="font-medium text-slate-700">Date</label><input type="date" required value={aptForm.date} onChange={(e) => setAptForm({ ...aptForm, date: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-2.5" /></div>
            <div><label className="font-medium text-slate-700">Time</label><input type="time" required value={aptForm.time} onChange={(e) => setAptForm({ ...aptForm, time: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-2.5" /></div>
          </div>
          <div><label className="font-medium text-slate-700">Staff Host</label><select value={aptForm.staffId} onChange={(e) => setAptForm({ ...aptForm, staffId: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5">{staffOptions.map((u) => <option key={u.id} value={u.id}>{u.fullName}</option>)}</select></div>
          <div><label className="font-medium text-slate-700">Purpose *</label><input required value={aptForm.purpose} onChange={(e) => setAptForm({ ...aptForm, purpose: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" /></div>
          {aptErr ? <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-rose-700"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /><span>{aptErr}</span></div> : null}
          <div className="flex justify-end gap-2 pt-2"><Button variant="outline" size="sm" onClick={() => setAptOpen(false)}>Cancel</Button><Button type="submit" size="sm">Create Appointment</Button></div>
        </form>
      </Modal>
    </div>
  );
}
