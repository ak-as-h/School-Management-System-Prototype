"use client";

import React from "react";
import { Calendar, Megaphone, User } from "lucide-react";
import type { AnnouncementItem } from "@/data/dashboard-data";
import { Modal } from "@/components/ui/modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function AnnouncementModal({
  announcement,
  onClose,
}: {
  announcement: AnnouncementItem | null;
  onClose: () => void;
}) {
  if (!announcement) return null;

  return (
    <Modal
      open={Boolean(announcement)}
      onClose={onClose}
      title={announcement.title}
      subtitle="Official school announcement"
      size="md"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <Badge variant="info">{announcement.category}</Badge>
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            {announcement.date}
          </span>
          <span className="inline-flex items-center gap-1">
            <User className="h-3.5 w-3.5" />
            {announcement.postedBy}
          </span>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
          {announcement.body}
        </div>

        <div className="flex items-center justify-between pt-1">
          <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
            <Megaphone className="h-3.5 w-3.5" />
            Temporary preview notice (Phase 2)
          </span>
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
}
