"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  CreditCard,
  IndianRupee,
  Receipt,
  Wallet,
} from "lucide-react";
import { ACCOUNTANT_DATA } from "@/data/dashboard-data";
import { useAuth } from "@/context/auth-context";
import { cn, formatCurrencyINR } from "@/lib/utils";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MiniBarChart, ProgressBar } from "@/components/ui/progress-bar";

type FeeFilter = "All" | "Overdue" | "Pending";

export function AccountantDashboard() {
  const { currentUser } = useAuth();
  const { metrics } = ACCOUNTANT_DATA;
  const [chartView, setChartView] = useState<"monthly" | "class">("monthly");
  const [feeFilter, setFeeFilter] = useState<FeeFilter>("All");

  const collectedPct = Math.round((metrics.totalCollected / metrics.totalTarget) * 1000) / 10;
  const filteredOutstanding = useMemo(() => {
    if (feeFilter === "All") return ACCOUNTANT_DATA.outstandingList;
    return ACCOUNTANT_DATA.outstandingList.filter((o) => o.status === feeFilter);
  }, [feeFilter]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-slate-500">
          Finance & Accounts Workspace · Academic Year 2026–27
        </p>
        <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
          Welcome, {currentUser?.fullName ?? "Accountant"}
        </h1>
      </div>

      {/* Overview KPIs — clickable */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Total Fee Collection"
          value={formatCurrencyINR(metrics.totalCollected)}
          meta={`${collectedPct}% of ${formatCurrencyINR(metrics.totalTarget)} target`}
          icon={<IndianRupee className="h-4 w-4" />}
          tone="success"
          href="/accountant/fees"
        />
        <StatCard
          label="Today's Collection"
          value={formatCurrencyINR(metrics.todayCollection)}
          meta="Receipts logged today"
          icon={<Receipt className="h-4 w-4" />}
          tone="success"
          href="/accountant/payments"
        />
        <StatCard
          label="Pending Fee Payments"
          value={formatCurrencyINR(metrics.pendingFees)}
          meta="Upcoming scheduled installments"
          icon={<CreditCard className="h-4 w-4" />}
          tone="warning"
          href="/accountant/outstanding"
        />
        <StatCard
          label="Overdue Payments"
          value={formatCurrencyINR(metrics.overdueFees)}
          meta="Past due date — follow-up required"
          icon={<AlertCircle className="h-4 w-4" />}
          tone="danger"
          href="/accountant/outstanding"
        />
        <StatCard
          label="Verification Queue"
          value={metrics.verificationQueue}
          meta={`${ACCOUNTANT_DATA.recentTransactions.length} recent transactions shown`}
          icon={<BarChart3 className="h-4 w-4" />}
          href="/accountant/payments"
        />
        <StatCard
          label="Monthly Expenses (MTD)"
          value={formatCurrencyINR(metrics.expensesThisMonth)}
          meta="Authorized operational spend"
          icon={<Wallet className="h-4 w-4" />}
          href="/accountant/expenses"
        />
      </div>

      {/* Fee Collection (toggleable) + Outstanding Fees (filterable) */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader
            title="Fee Collection"
            subtitle="Switch between monthly trend and class-wise progress"
            action={
              <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setChartView("monthly")}
                  className={cn(
                    "rounded px-2 py-1 font-medium cursor-pointer",
                    chartView === "monthly"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  )}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setChartView("class")}
                  className={cn(
                    "rounded px-2 py-1 font-medium cursor-pointer",
                    chartView === "class"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  )}
                >
                  By Class
                </button>
              </div>
            }
          />
          <CardBody>
            <MiniBarChart
              data={
                chartView === "monthly"
                  ? ACCOUNTANT_DATA.collectionTrend
                  : ACCOUNTANT_DATA.classWiseCollection
              }
              barColorClass="bg-amber-600"
              maxOverride={100}
            />
            <div className="mt-4 space-y-1 border-t border-slate-100 pt-3">
              <div className="flex justify-between text-xs text-slate-600">
                <span>Overall Target Realization</span>
                <span className="font-semibold text-slate-900 tabular-nums">{collectedPct}%</span>
              </div>
              <ProgressBar value={collectedPct} barClassName="bg-emerald-600" />
            </div>
          </CardBody>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader
            title="Outstanding Fees"
            subtitle="Pending and overdue student dues (academic/HR data restricted)"
            action={
              <div className="flex gap-1">
                {(["All", "Overdue", "Pending"] as FeeFilter[]).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setFeeFilter(tab)}
                    className={cn(
                      "rounded-md px-2 py-1 text-[11px] font-medium cursor-pointer",
                      feeFilter === tab
                        ? "bg-[#0f2942] text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    )}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            }
          />
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Student Ref</th>
                  <th className="px-5 py-3">Grade</th>
                  <th className="px-5 py-3">Due Date</th>
                  <th className="px-5 py-3 text-right">Balance</th>
                  <th className="px-5 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOutstanding.map((row) => (
                  <tr key={row.ref} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-700">{row.ref}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">{row.grade}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">{row.dueDate}</td>
                    <td className="px-5 py-3.5 text-right text-xs font-semibold text-slate-900 tabular-nums">
                      {formatCurrencyINR(row.amount)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Badge variant={row.status === "Overdue" ? "danger" : "warning"}>
                        {row.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* Transactions + Financial Reports & Expenses */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title="Transactions"
            subtitle="Recent fee payments and verification status"
            action={
              <Link
                href="/accountant/payments"
                className="text-xs font-medium text-[#0f2942] hover:underline"
              >
                All Payments →
              </Link>
            }
          />
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Receipt</th>
                  <th className="px-5 py-3">Student Ref</th>
                  <th className="px-5 py-3">Mode</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                  <th className="px-5 py-3 text-right">Verification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ACCOUNTANT_DATA.recentTransactions.map((tx) => (
                  <tr key={tx.receipt} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5">
                      <p className="font-mono text-xs font-medium text-slate-900">{tx.receipt}</p>
                      <p className="text-[11px] text-slate-400">{tx.date}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-mono text-xs text-slate-700">{tx.studentRef}</p>
                      <p className="text-[11px] text-slate-500">{tx.grade}</p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">{tx.mode}</td>
                    <td className="px-5 py-3.5 text-right text-xs font-semibold text-slate-900 tabular-nums">
                      {formatCurrencyINR(tx.amount)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Badge variant={tx.status === "Verified" ? "success" : "warning"}>
                        {tx.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader
            title="Financial Reports & Expenses"
            subtitle="Summaries and authorized expense breakdown"
          />
          <CardBody className="space-y-4">
            <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
              {ACCOUNTANT_DATA.reportSummaries.map((rep) => (
                <Link
                  key={rep.title}
                  href={rep.href}
                  className="group flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs transition-colors hover:bg-slate-50"
                >
                  <div>
                    <p className="font-semibold text-slate-900 group-hover:text-[#0f2942]">
                      {rep.title}
                    </p>
                    <p className="text-[11px] text-slate-500">{rep.status}</p>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-300 group-hover:text-[#0f2942]" />
                </Link>
              ))}
            </div>
            <div className="space-y-2.5 pt-1">
              {ACCOUNTANT_DATA.expenseSummary.map((exp) => (
                <div key={exp.category} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-700">{exp.category}</span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {formatCurrencyINR(exp.amount)}
                    </span>
                  </div>
                  <ProgressBar value={exp.share} barClassName="bg-[#0f2942]" />
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
