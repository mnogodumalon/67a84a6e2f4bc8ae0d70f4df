import type { FollowUpTracker, MeetingPlanner } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Pencil } from 'lucide-react';
import { format, parseISO } from 'date-fns';

function formatDate(d?: string) {
  if (!d) return '—';
  try { return format(parseISO(d), 'MMM d, yyyy'); } catch { return d; }
}

interface FollowUpTrackerViewDialogProps {
  open: boolean;
  onClose: () => void;
  record: FollowUpTracker | null;
  onEdit: (record: FollowUpTracker) => void;
  meeting_plannerList: MeetingPlanner[];
}

export function FollowUpTrackerViewDialog({ open, onClose, record, onEdit, meeting_plannerList }: FollowUpTrackerViewDialogProps) {
  function getMeetingPlannerDisplayName(url?: unknown) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return meeting_plannerList.find(r => r.record_id === id)?.fields.meeting_location ?? '—';
  }

  if (!record) return null;

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>View Follow-Up Tracker</DialogTitle>
        </DialogHeader>
        <div className="flex justify-end">
          <Button size="sm" onClick={() => { onClose(); onEdit(record); }}>
            <Pencil className="h-3.5 w-3.5 mr-1.5" />
            Edit
          </Button>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Related Meeting</Label>
            <p className="text-sm">{getMeetingPlannerDisplayName(record.fields.related_meeting)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Follow-Up Task</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.follow_up_task ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Deadline for Follow-Up</Label>
            <p className="text-sm">{formatDate(record.fields.follow_up_deadline)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Responsible Person</Label>
            <p className="text-sm">{record.fields.responsible_person ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Notes</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.follow_up_notes ?? '—'}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}