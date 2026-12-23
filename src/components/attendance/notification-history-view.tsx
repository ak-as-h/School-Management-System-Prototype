"use client";

import React, { useState } from "react";
import { RotateCw } from "lucide-react";
import { useAttendance } from "@/context/attendance-context";
import { formatShortDate } from "@/lib/utils";
import type { WhatsAppMessageStatus } from "@/types/attendance";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";

export function NotificationHistoryView() {
  const { notifications, retryNotification } = useAttendance();
  const [statusFilter, setStatusFilter] = useState<"all" | WhatsAppMessageStatus>("all");
  const [notice, setNotice] = useState<string | null>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);

  const visibleNotifications =
    statusFilter === "all"
      ? notifications
      : notifications.filter((n) => n.deliveryStatus === statusFilter);

  const handleRetry = async (id: string) => {
    setRetryingId(id);
    const res = await retryNotification(id);
    setRetryingId(null);
    setNotice(res.ok ? "Retry dispatched." : res.error ?? "Retry failed honestly.");
  };

  return (
    <div className="space-y-4">
      {notice ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900">
          {notice}
        </div>
      ) : null}

      <Card>
        <CardHeader
          title="Zoya WhatsApp Notification Queue & Delivery History"
          subtitle="Unique event keys prevent duplicate messages. Failed deliveries can be retried safely without affecting saved attendance."
          action={
            <select
              aria-label="Filter notification status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "all" | WhatsAppMessageStatus)}
              className="h-8 rounded-md border border-slate-300 bg-white px-2.5 text-xs"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="queued">Queued</option>
              <option value="sent">Sent</option>
              <option value="delivered">Delivered</option>
              <option value="read">Read</option>
              <option value="failed">Failed</option>
            </select>
          }
        />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Student / Event Key</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Recipient</th>
                <th className="px-5 py-3">Status & Reason</th>
                <th className="px-5 py-3">Attempts</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleNotifications.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                    No attendance notifications match the selected filter.
                  </td>
                </tr>
              ) : (
                visibleNotifications.map((evt) => (
                  <tr key={evt.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5">
                      <p className="whitespace-nowrap font-semibold text-slate-900">
                        {evt.studentName} ({evt.classLabel})
                      </p>
                      <p
                        title={evt.eventKey}
                        className="max-w-[260px] truncate font-mono text-[10px] text-slate-400"
                      >
                        {evt.eventKey}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">{formatShortDate(evt.createdAt)}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant="navy" className="capitalize">{evt.type}</Badge>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 font-mono text-[11px] text-slate-700">
                      {evt.recipientPhone}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge
                          variant={
                            evt.deliveryStatus === "sent" || evt.deliveryStatus === "delivered" || evt.deliveryStatus === "read"
                              ? "success"
                              : evt.deliveryStatus === "failed"
                              ? "danger"
                              : "warning"
                          }
                          className="capitalize"
                        >
                          {evt.deliveryStatus}
                        </Badge>
                        {evt.lastError?.includes("not connected") ? (
                          <span className="rounded bg-rose-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-rose-700 border border-rose-200">
                            WHATSAPP_NOT_CONNECTED
                          </span>
                        ) : null}
                      </div>
                      {evt.lastError ? (
                        <p className="mt-1 max-w-xs text-[10px] leading-snug text-rose-700">
                          {evt.lastError}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-5 py-3.5 tabular-nums text-slate-700">
                      {evt.attempts} / {evt.maxRetries}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {evt.deliveryStatus === "failed" && evt.attempts < evt.maxRetries ? (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={retryingId === evt.id}
                          onClick={() => handleRetry(evt.id)}
                        >
                          <RotateCw className="h-3.5 w-3.5" />
                          Retry
                        </Button>
                      ) : (
                        <span className="text-[11px] text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
