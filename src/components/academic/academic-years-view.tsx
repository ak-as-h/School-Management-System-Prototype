"use client";

import React, { useState } from "react";
import { Calendar, CheckCircle2, Plus } from "lucide-react";
import { useAcademic } from "@/context/academic-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";

export function AcademicYearsView() {
  const { academicYears, createAcademicYear, setActiveAcademicYear } = useAcademic();
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState("2027–28");
  const [startDate, setStartDate] = useState("2027-06-01");
  const [endDate, setEndDate] = useState("2028-04-30");
  const [term1Name, setTerm1Name] = useState("Term 1");
  const [term2Name, setTerm2Name] = useState("Term 2");
  const [error, setError] = useState<string | null>(null);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = createAcademicYear({
      label,
      startDate,
      endDate,
      terms: [
        { name: term1Name, startDate, endDate: startDate },
        { name: term2Name, startDate: endDate, endDate },
      ],
    });
    if (!res.ok) {
      setError(res.error ?? "Unable to create academic year.");
      return;
    }
    setOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" onClick={() => { setError(null); setOpen(true); }}>
          <Plus className="h-4 w-4" />
          New Academic Year
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {academicYears.map((ay) => (
          <Card key={ay.id}>
            <CardHeader
              title={`Academic Year ${ay.label}`}
              subtitle={`${ay.startDate} to ${ay.endDate}`}
              action={
                ay.isActive ? (
                  <Badge variant="success">
                    <CheckCircle2 className="h-3 w-3" />
                    Active
                  </Badge>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setActiveAcademicYear(ay.id)}
                  >
                    Set Active
                  </Button>
                )
              }
            />
            <CardBody className="space-y-2.5 text-xs">
              <p className="flex items-center gap-1.5 font-semibold text-slate-700">
                <Calendar className="h-3.5 w-3.5 text-[#0f2942]" />
                Configured Terms / Semesters
              </p>
              <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                {ay.terms.map((t) => (
                  <div key={t.id} className="flex items-center justify-between px-3.5 py-2">
                    <span className="font-medium text-slate-900">{t.name}</span>
                    <span className="text-[11px] text-slate-500">
                      {t.startDate} → {t.endDate}
                    </span>
                  </div>
                ))}
              </div>
              {!ay.isActive ? (
                <p className="text-[11px] text-slate-500">
                  Historical records are safely preserved and never overwritten when activating a new year.
                </p>
              ) : null}
            </CardBody>
          </Card>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Create Academic Year" subtitle="Preserves all previous academic years and records." size="sm">
        <form onSubmit={handleCreate} className="space-y-3 text-xs">
          <div>
            <label className="font-medium text-slate-700">Year Label *</label>
            <input required value={label} onChange={(e) => setLabel(e.target.value)} placeholder="2027–28" className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-medium text-slate-700">Start Date</label>
              <input type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-2.5" />
            </div>
            <div>
              <label className="font-medium text-slate-700">End Date</label>
              <input type="date" required value={endDate} onChange={(e) => setEndDate(e.target.value)} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-2.5" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-medium text-slate-700">First Term Name</label>
              <input value={term1Name} onChange={(e) => setTerm1Name(e.target.value)} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" />
            </div>
            <div>
              <label className="font-medium text-slate-700">Second Term Name</label>
              <input value={term2Name} onChange={(e) => setTerm2Name(e.target.value)} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" />
            </div>
          </div>
          {error ? <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700">{error}</p> : null}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm">Create Year</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
