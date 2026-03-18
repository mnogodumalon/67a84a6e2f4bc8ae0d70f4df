import type { DealFlowManager, MeetingPlanner, FollowUpTracker } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Pencil } from 'lucide-react';

interface DealFlowManagerViewDialogProps {
  open: boolean;
  onClose: () => void;
  record: DealFlowManager | null;
  onEdit: (record: DealFlowManager) => void;
  meeting_plannerList: MeetingPlanner[];
  follow_up_trackerList: FollowUpTracker[];
}

export function DealFlowManagerViewDialog({ open, onClose, record, onEdit, meeting_plannerList, follow_up_trackerList }: DealFlowManagerViewDialogProps) {
  function getMeetingPlannerDisplayName(url?: unknown) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return meeting_plannerList.find(r => r.record_id === id)?.fields.meeting_location ?? '—';
  }

  function getFollowUpTrackerDisplayName(url?: unknown) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return follow_up_trackerList.find(r => r.record_id === id)?.fields.responsible_person ?? '—';
  }

  if (!record) return null;

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>View Deal Flow Manager</DialogTitle>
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
            <Label className="text-xs text-muted-foreground">Related Follow-Up</Label>
            <p className="text-sm">{getFollowUpTrackerDisplayName(record.fields.related_follow_up)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Deal Status</Label>
            <p className="text-sm">{record.fields.deal_status ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Milestones</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.deal_milestones ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Notes</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.deal_notes ?? '—'}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}