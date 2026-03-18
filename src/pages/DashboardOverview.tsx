import { useState, useMemo, useCallback } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichFollowUpTracker, enrichDealFlowManager } from '@/lib/enrich';
import type { EnrichedFollowUpTracker, EnrichedDealFlowManager } from '@/types/enriched';
import type { MeetingPlanner, FollowUpTracker, DealFlowManager } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import { formatDate } from '@/lib/formatters';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle, Plus, Pencil, Trash2, Calendar, ArrowRight, Users, TrendingUp, ClipboardList, ChevronRight, Clock, MapPin, User, CheckCircle2, Circle, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/StatCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { MeetingPlannerDialog } from '@/components/dialogs/MeetingPlannerDialog';
import { FollowUpTrackerDialog } from '@/components/dialogs/FollowUpTrackerDialog';
import { DealFlowManagerDialog } from '@/components/dialogs/DealFlowManagerDialog';
import { AI_PHOTO_SCAN } from '@/config/ai-features';

type ActiveTab = 'pipeline' | 'meetings' | 'followups';

export default function DashboardOverview() {
  const {
    meetingPlanner, followUpTracker, dealFlowManager,
    meetingPlannerMap, followUpTrackerMap,
    loading, error, fetchAll,
  } = useDashboardData();

  // All hooks BEFORE early returns
  const [activeTab, setActiveTab] = useState<ActiveTab>('pipeline');
  const [selectedDeal, setSelectedDeal] = useState<EnrichedDealFlowManager | null>(null);

  // Meeting dialog state
  const [meetingDialogOpen, setMeetingDialogOpen] = useState(false);
  const [editMeeting, setEditMeeting] = useState<MeetingPlanner | null>(null);
  const [deleteMeeting, setDeleteMeeting] = useState<MeetingPlanner | null>(null);

  // Follow-Up dialog state
  const [followUpDialogOpen, setFollowUpDialogOpen] = useState(false);
  const [editFollowUp, setEditFollowUp] = useState<FollowUpTracker | null>(null);
  const [deleteFollowUp, setDeleteFollowUp] = useState<FollowUpTracker | null>(null);
  const [prefillMeetingId, setPrefillMeetingId] = useState<string | null>(null);

  // Deal dialog state
  const [dealDialogOpen, setDealDialogOpen] = useState(false);
  const [editDeal, setEditDeal] = useState<DealFlowManager | null>(null);
  const [deleteDeal, setDeleteDeal] = useState<EnrichedDealFlowManager | null>(null);

  const enrichedFollowUpTracker = useMemo(
    () => enrichFollowUpTracker(followUpTracker, { meetingPlannerMap }),
    [followUpTracker, meetingPlannerMap]
  );

  const enrichedDealFlowManager = useMemo(
    () => enrichDealFlowManager(dealFlowManager, { meetingPlannerMap, followUpTrackerMap }),
    [dealFlowManager, meetingPlannerMap, followUpTrackerMap]
  );

  // Group deals by status
  const dealsByStatus = useMemo(() => {
    const statuses = ['Prospecting', 'Due Diligence', 'Term Sheet', 'Closed', 'Passed'];
    const grouped: Record<string, EnrichedDealFlowManager[]> = {};
    statuses.forEach(s => { grouped[s] = []; });
    grouped['Other'] = [];
    enrichedDealFlowManager.forEach(deal => {
      const status = deal.fields.deal_status?.trim() || 'Other';
      const key = statuses.includes(status) ? status : 'Other';
      grouped[key].push(deal);
    });
    return grouped;
  }, [enrichedDealFlowManager]);

  // Upcoming meetings (next 30 days)
  const upcomingMeetings = useMemo(() => {
    const now = new Date();
    const cutoff = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    return meetingPlanner
      .filter(m => {
        if (!m.fields.meeting_date) return false;
        const d = new Date(m.fields.meeting_date);
        return d >= now && d <= cutoff;
      })
      .sort((a, b) => new Date(a.fields.meeting_date!).getTime() - new Date(b.fields.meeting_date!).getTime());
  }, [meetingPlanner]);

  // Overdue follow-ups
  const overdueFollowUps = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return enrichedFollowUpTracker.filter(fu => {
      if (!fu.fields.follow_up_deadline) return false;
      return new Date(fu.fields.follow_up_deadline) < now;
    });
  }, [enrichedFollowUpTracker]);

  const handleDeleteMeeting = useCallback(async () => {
    if (!deleteMeeting) return;
    await LivingAppsService.deleteMeetingPlannerEntry(deleteMeeting.record_id);
    setDeleteMeeting(null);
    fetchAll();
  }, [deleteMeeting, fetchAll]);

  const handleDeleteFollowUp = useCallback(async () => {
    if (!deleteFollowUp) return;
    await LivingAppsService.deleteFollowUpTrackerEntry(deleteFollowUp.record_id);
    setDeleteFollowUp(null);
    fetchAll();
  }, [deleteFollowUp, fetchAll]);

  const handleDeleteDeal = useCallback(async () => {
    if (!deleteDeal) return;
    await LivingAppsService.deleteDealFlowManagerEntry(deleteDeal.record_id);
    setDeleteDeal(null);
    setSelectedDeal(null);
    fetchAll();
  }, [deleteDeal, fetchAll]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const PIPELINE_STATUSES = ['Prospecting', 'Due Diligence', 'Term Sheet', 'Closed', 'Passed', 'Other'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Investor Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Manage your deal flow, meetings & follow-ups</p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <Button
            size="sm"
            variant="outline"
            className="gap-1.5"
            onClick={() => { setEditMeeting(null); setMeetingDialogOpen(true); }}
          >
            <Calendar size={15} className="shrink-0" />
            <span className="hidden sm:inline">New Meeting</span>
            <span className="sm:hidden">Meeting</span>
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="gap-1.5"
            onClick={() => { setEditFollowUp(null); setPrefillMeetingId(null); setFollowUpDialogOpen(true); }}
          >
            <ClipboardList size={15} className="shrink-0" />
            <span className="hidden sm:inline">New Follow-Up</span>
            <span className="sm:hidden">Follow-Up</span>
          </Button>
          <Button
            size="sm"
            className="gap-1.5"
            onClick={() => { setEditDeal(null); setDealDialogOpen(true); }}
          >
            <Plus size={15} className="shrink-0" />
            <span className="hidden sm:inline">New Deal</span>
            <span className="sm:hidden">Deal</span>
          </Button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Total Deals"
          value={String(dealFlowManager.length)}
          description="In pipeline"
          icon={<TrendingUp size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Meetings"
          value={String(meetingPlanner.length)}
          description={`${upcomingMeetings.length} upcoming`}
          icon={<Calendar size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Follow-Ups"
          value={String(followUpTracker.length)}
          description={overdueFollowUps.length > 0 ? `${overdueFollowUps.length} overdue` : 'All on track'}
          icon={<ClipboardList size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Closed Deals"
          value={String(dealsByStatus['Closed']?.length ?? 0)}
          description="Successfully closed"
          icon={<CheckCircle2 size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Overdue Alert */}
      {overdueFollowUps.length > 0 && (
        <div className="flex items-start gap-3 p-4 rounded-2xl bg-destructive/10 border border-destructive/20">
          <AlertTriangle size={18} className="text-destructive shrink-0 mt-0.5" />
          <div className="min-w-0">
            <p className="text-sm font-medium text-destructive">
              {overdueFollowUps.length} overdue follow-up{overdueFollowUps.length > 1 ? 's' : ''}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5 truncate">
              {overdueFollowUps.slice(0, 3).map(f => f.fields.follow_up_task?.split('\n')[0]).filter(Boolean).join(' · ')}
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="ml-auto shrink-0"
            onClick={() => setActiveTab('followups')}
          >
            View
          </Button>
        </div>
      )}

      {/* Tab Navigation */}
      <div className="flex gap-1 bg-muted rounded-xl p-1 w-full sm:w-auto">
        {(['pipeline', 'meetings', 'followups'] as ActiveTab[]).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 sm:flex-none px-4 py-1.5 rounded-lg text-sm font-medium transition-colors capitalize ${
              activeTab === tab
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab === 'pipeline' ? 'Pipeline' : tab === 'meetings' ? 'Meetings' : 'Follow-Ups'}
          </button>
        ))}
      </div>

      {/* Pipeline Tab */}
      {activeTab === 'pipeline' && (
        <div className="space-y-6">
          {selectedDeal ? (
            /* Deal Detail Panel */
            <DealDetailPanel
              deal={selectedDeal}
              meetingPlannerMap={meetingPlannerMap}
              followUpTrackerMap={followUpTrackerMap}
              enrichedFollowUps={enrichedFollowUpTracker}
              onBack={() => setSelectedDeal(null)}
              onEdit={(d) => { setEditDeal(d); setDealDialogOpen(true); }}
              onDelete={(d) => setDeleteDeal(d)}
              onAddFollowUp={(meetingId) => { setEditFollowUp(null); setPrefillMeetingId(meetingId); setFollowUpDialogOpen(true); }}
              onEditFollowUp={(fu) => { setEditFollowUp(fu); setFollowUpDialogOpen(true); }}
              onDeleteFollowUp={(fu) => setDeleteFollowUp(fu)}
            />
          ) : (
            /* Pipeline Kanban */
            <div className="overflow-x-auto pb-2">
              <div className="flex gap-4 min-w-max">
                {PIPELINE_STATUSES.map(status => {
                  const deals = dealsByStatus[status] ?? [];
                  if (status === 'Other' && deals.length === 0) return null;
                  return (
                    <div key={status} className="w-72 shrink-0">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <StatusDot status={status} />
                          <span className="text-sm font-semibold text-foreground">{status}</span>
                          <span className="text-xs text-muted-foreground bg-muted rounded-full px-2 py-0.5">{deals.length}</span>
                        </div>
                      </div>
                      <div className="space-y-2">
                        {deals.map(deal => (
                          <DealCard
                            key={deal.record_id}
                            deal={deal}
                            onClick={() => setSelectedDeal(deal)}
                            onEdit={(d) => { setEditDeal(d); setDealDialogOpen(true); }}
                            onDelete={(d) => setDeleteDeal(d)}
                          />
                        ))}
                        {deals.length === 0 && (
                          <div
                            className="h-24 border-2 border-dashed border-border rounded-2xl flex items-center justify-center cursor-pointer hover:border-primary/40 hover:bg-primary/5 transition-colors"
                            onClick={() => { setEditDeal(null); setDealDialogOpen(true); }}
                          >
                            <Plus size={18} className="text-muted-foreground" />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Meetings Tab */}
      {activeTab === 'meetings' && (
        <div className="space-y-3">
          {meetingPlanner.length === 0 ? (
            <EmptyState
              icon={<Calendar size={40} className="text-muted-foreground" />}
              title="No meetings yet"
              description="Schedule your first investor meeting"
              action={{ label: 'New Meeting', onClick: () => { setEditMeeting(null); setMeetingDialogOpen(true); } }}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {[...meetingPlanner]
                .sort((a, b) => {
                  if (!a.fields.meeting_date) return 1;
                  if (!b.fields.meeting_date) return -1;
                  return new Date(b.fields.meeting_date).getTime() - new Date(a.fields.meeting_date).getTime();
                })
                .map(meeting => (
                  <MeetingCard
                    key={meeting.record_id}
                    meeting={meeting}
                    onEdit={(m) => { setEditMeeting(m); setMeetingDialogOpen(true); }}
                    onDelete={(m) => setDeleteMeeting(m)}
                    onAddFollowUp={(id) => { setEditFollowUp(null); setPrefillMeetingId(id); setFollowUpDialogOpen(true); }}
                  />
                ))}
            </div>
          )}
        </div>
      )}

      {/* Follow-Ups Tab */}
      {activeTab === 'followups' && (
        <div className="space-y-3">
          {enrichedFollowUpTracker.length === 0 ? (
            <EmptyState
              icon={<ClipboardList size={40} className="text-muted-foreground" />}
              title="No follow-ups yet"
              description="Create a follow-up task from a meeting"
              action={{ label: 'New Follow-Up', onClick: () => { setEditFollowUp(null); setFollowUpDialogOpen(true); } }}
            />
          ) : (
            <div className="space-y-2">
              {[...enrichedFollowUpTracker]
                .sort((a, b) => {
                  if (!a.fields.follow_up_deadline) return 1;
                  if (!b.fields.follow_up_deadline) return -1;
                  return new Date(a.fields.follow_up_deadline).getTime() - new Date(b.fields.follow_up_deadline).getTime();
                })
                .map(fu => (
                  <FollowUpRow
                    key={fu.record_id}
                    followUp={fu}
                    onEdit={(f) => { setEditFollowUp(f); setFollowUpDialogOpen(true); }}
                    onDelete={(f) => setDeleteFollowUp(f)}
                  />
                ))}
            </div>
          )}
        </div>
      )}

      {/* Dialogs */}
      <MeetingPlannerDialog
        open={meetingDialogOpen}
        onClose={() => { setMeetingDialogOpen(false); setEditMeeting(null); }}
        onSubmit={async (fields) => {
          if (editMeeting) {
            await LivingAppsService.updateMeetingPlannerEntry(editMeeting.record_id, fields);
          } else {
            await LivingAppsService.createMeetingPlannerEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={editMeeting?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['MeetingPlanner']}
      />

      <FollowUpTrackerDialog
        open={followUpDialogOpen}
        onClose={() => { setFollowUpDialogOpen(false); setEditFollowUp(null); setPrefillMeetingId(null); }}
        onSubmit={async (fields) => {
          if (editFollowUp) {
            await LivingAppsService.updateFollowUpTrackerEntry(editFollowUp.record_id, fields);
          } else {
            await LivingAppsService.createFollowUpTrackerEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={
          editFollowUp?.fields
            ? editFollowUp.fields
            : prefillMeetingId
            ? { related_meeting: createRecordUrl(APP_IDS.MEETING_PLANNER, prefillMeetingId) }
            : undefined
        }
        meeting_plannerList={meetingPlanner}
        enablePhotoScan={AI_PHOTO_SCAN['FollowUpTracker']}
      />

      <DealFlowManagerDialog
        open={dealDialogOpen}
        onClose={() => { setDealDialogOpen(false); setEditDeal(null); }}
        onSubmit={async (fields) => {
          if (editDeal) {
            await LivingAppsService.updateDealFlowManagerEntry(editDeal.record_id, fields);
          } else {
            await LivingAppsService.createDealFlowManagerEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={editDeal?.fields}
        meeting_plannerList={meetingPlanner}
        follow_up_trackerList={followUpTracker}
        enablePhotoScan={AI_PHOTO_SCAN['DealFlowManager']}
      />

      <ConfirmDialog
        open={!!deleteMeeting}
        title="Delete Meeting"
        description={`Delete meeting at "${deleteMeeting?.fields.meeting_location || 'this location'}"? This cannot be undone.`}
        onConfirm={handleDeleteMeeting}
        onClose={() => setDeleteMeeting(null)}
      />

      <ConfirmDialog
        open={!!deleteFollowUp}
        title="Delete Follow-Up"
        description="Delete this follow-up task? This cannot be undone."
        onConfirm={handleDeleteFollowUp}
        onClose={() => setDeleteFollowUp(null)}
      />

      <ConfirmDialog
        open={!!deleteDeal}
        title="Delete Deal"
        description={`Delete deal "${deleteDeal?.fields.deal_status || 'this deal'}"? This cannot be undone.`}
        onConfirm={handleDeleteDeal}
        onClose={() => setDeleteDeal(null)}
      />
    </div>
  );
}

// --- Sub-Components ---

function StatusDot({ status }: { status: string }) {
  const colors: Record<string, string> = {
    'Prospecting': 'bg-blue-400',
    'Due Diligence': 'bg-yellow-400',
    'Term Sheet': 'bg-orange-400',
    'Closed': 'bg-green-500',
    'Passed': 'bg-gray-400',
    'Other': 'bg-muted-foreground',
  };
  return <span className={`w-2 h-2 rounded-full shrink-0 ${colors[status] ?? 'bg-muted-foreground'}`} />;
}

function StatusBadge({ status }: { status: string }) {
  const variants: Record<string, string> = {
    'Prospecting': 'bg-blue-100 text-blue-700 border-blue-200',
    'Due Diligence': 'bg-yellow-100 text-yellow-700 border-yellow-200',
    'Term Sheet': 'bg-orange-100 text-orange-700 border-orange-200',
    'Closed': 'bg-green-100 text-green-700 border-green-200',
    'Passed': 'bg-gray-100 text-gray-600 border-gray-200',
  };
  const cls = variants[status] ?? 'bg-muted text-muted-foreground border-border';
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${cls}`}>
      <StatusDot status={status} />
      {status}
    </span>
  );
}

function DealCard({
  deal,
  onClick,
  onEdit,
  onDelete,
}: {
  deal: EnrichedDealFlowManager;
  onClick: () => void;
  onEdit: (d: DealFlowManager) => void;
  onDelete: (d: EnrichedDealFlowManager) => void;
}) {
  return (
    <div
      className="bg-card border border-border rounded-2xl p-4 cursor-pointer hover:border-primary/40 hover:shadow-md transition-all group overflow-hidden"
      onClick={onClick}
    >
      <div className="flex items-start justify-between gap-2 min-w-0">
        <div className="min-w-0 flex-1">
          {deal.related_meetingName ? (
            <p className="text-sm font-semibold text-foreground truncate">{deal.related_meetingName}</p>
          ) : (
            <p className="text-sm font-semibold text-muted-foreground italic">No meeting linked</p>
          )}
          {deal.fields.deal_notes && (
            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{deal.fields.deal_notes}</p>
          )}
        </div>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
          <button
            className="p-1 rounded-lg hover:bg-muted transition-colors"
            onClick={(e) => { e.stopPropagation(); onEdit(deal); }}
          >
            <Pencil size={13} className="text-muted-foreground" />
          </button>
          <button
            className="p-1 rounded-lg hover:bg-destructive/10 transition-colors"
            onClick={(e) => { e.stopPropagation(); onDelete(deal); }}
          >
            <Trash2 size={13} className="text-destructive" />
          </button>
        </div>
      </div>
      {deal.related_follow_upName && (
        <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground min-w-0">
          <User size={11} className="shrink-0" />
          <span className="truncate">{deal.related_follow_upName}</span>
        </div>
      )}
      {deal.fields.deal_milestones && (
        <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground min-w-0">
          <ChevronRight size={11} className="shrink-0" />
          <span className="truncate">{deal.fields.deal_milestones.split('\n')[0]}</span>
        </div>
      )}
      <div className="mt-3 flex items-center justify-between gap-2">
        <ChevronRight size={14} className="text-muted-foreground ml-auto" />
      </div>
    </div>
  );
}

function DealDetailPanel({
  deal,
  meetingPlannerMap,
  followUpTrackerMap,
  enrichedFollowUps,
  onBack,
  onEdit,
  onDelete,
  onAddFollowUp,
  onEditFollowUp,
  onDeleteFollowUp,
}: {
  deal: EnrichedDealFlowManager;
  meetingPlannerMap: Map<string, MeetingPlanner>;
  followUpTrackerMap: Map<string, FollowUpTracker>;
  enrichedFollowUps: EnrichedFollowUpTracker[];
  onBack: () => void;
  onEdit: (d: DealFlowManager) => void;
  onDelete: (d: EnrichedDealFlowManager) => void;
  onAddFollowUp: (meetingId: string) => void;
  onEditFollowUp: (fu: FollowUpTracker) => void;
  onDeleteFollowUp: (fu: FollowUpTracker) => void;
}) {
  const meetingId = extractRecordId(deal.fields.related_meeting);
  const meeting = meetingId ? meetingPlannerMap.get(meetingId) : null;
  const followUpId = extractRecordId(deal.fields.related_follow_up);
  const linkedFollowUp = followUpId ? followUpTrackerMap.get(followUpId) : null;

  // All follow-ups linked to this meeting
  const meetingFollowUps = meeting
    ? enrichedFollowUps.filter(fu => {
        const fuMeetingId = extractRecordId(fu.fields.related_meeting);
        return fuMeetingId === meeting.record_id;
      })
    : [];

  return (
    <div className="space-y-4">
      {/* Back + Actions */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowRight size={14} className="rotate-180 shrink-0" />
          Back to Pipeline
        </button>
        <div className="flex gap-2 shrink-0">
          <Button size="sm" variant="outline" onClick={() => onEdit(deal)}>
            <Pencil size={14} className="mr-1.5" />
            Edit Deal
          </Button>
          <Button size="sm" variant="outline" className="text-destructive hover:bg-destructive/10" onClick={() => onDelete(deal)}>
            <Trash2 size={14} className="mr-1.5" />
            Delete
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Deal Info */}
        <Card className="lg:col-span-1 overflow-hidden">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Deal Overview</CardTitle>
              {deal.fields.deal_status && <StatusBadge status={deal.fields.deal_status} />}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {deal.fields.deal_notes && (
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">Notes</p>
                <p className="text-sm text-foreground whitespace-pre-wrap">{deal.fields.deal_notes}</p>
              </div>
            )}
            {deal.fields.deal_milestones && (
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">Milestones</p>
                <p className="text-sm text-foreground whitespace-pre-wrap">{deal.fields.deal_milestones}</p>
              </div>
            )}
            {!deal.fields.deal_notes && !deal.fields.deal_milestones && (
              <p className="text-sm text-muted-foreground italic">No details added yet.</p>
            )}
          </CardContent>
        </Card>

        {/* Meeting Info */}
        <Card className="lg:col-span-1 overflow-hidden">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Linked Meeting</CardTitle>
              {meeting && meetingId && (
                <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => onAddFollowUp(meeting.record_id)}>
                  <Plus size={12} className="mr-1" />
                  Follow-Up
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {meeting ? (
              <div className="space-y-3">
                {meeting.fields.meeting_date && (
                  <div className="flex items-center gap-2 text-sm">
                    <Clock size={14} className="text-muted-foreground shrink-0" />
                    <span>{formatDate(meeting.fields.meeting_date)}</span>
                  </div>
                )}
                {meeting.fields.meeting_location && (
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin size={14} className="text-muted-foreground shrink-0" />
                    <span className="truncate">{meeting.fields.meeting_location}</span>
                  </div>
                )}
                {meeting.fields.meeting_participants && (
                  <div className="flex items-start gap-2 text-sm">
                    <Users size={14} className="text-muted-foreground shrink-0 mt-0.5" />
                    <span className="text-muted-foreground line-clamp-3">{meeting.fields.meeting_participants}</span>
                  </div>
                )}
                {meeting.fields.meeting_notes && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">Notes</p>
                    <p className="text-sm text-muted-foreground line-clamp-4 whitespace-pre-wrap">{meeting.fields.meeting_notes}</p>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground italic">No meeting linked to this deal.</p>
            )}
          </CardContent>
        </Card>

        {/* Follow-Ups */}
        <Card className="lg:col-span-1 overflow-hidden">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Follow-Ups</CardTitle>
          </CardHeader>
          <CardContent>
            {meetingFollowUps.length === 0 && !linkedFollowUp ? (
              <p className="text-sm text-muted-foreground italic">No follow-ups yet.</p>
            ) : (
              <div className="space-y-2">
                {meetingFollowUps.map(fu => (
                  <FollowUpMiniRow
                    key={fu.record_id}
                    followUp={fu}
                    onEdit={onEditFollowUp}
                    onDelete={onDeleteFollowUp}
                  />
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function MeetingCard({
  meeting,
  onEdit,
  onDelete,
  onAddFollowUp,
}: {
  meeting: MeetingPlanner;
  onEdit: (m: MeetingPlanner) => void;
  onDelete: (m: MeetingPlanner) => void;
  onAddFollowUp: (id: string) => void;
}) {
  const isPast = meeting.fields.meeting_date
    ? new Date(meeting.fields.meeting_date) < new Date()
    : true;

  return (
    <div className="bg-card border border-border rounded-2xl p-4 overflow-hidden group hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-2 min-w-0">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className={`w-2 h-2 rounded-full shrink-0 ${isPast ? 'bg-muted-foreground' : 'bg-green-500'}`} />
            <p className="text-xs text-muted-foreground">{isPast ? 'Past' : 'Upcoming'}</p>
          </div>
          {meeting.fields.meeting_location && (
            <p className="text-sm font-semibold text-foreground truncate">{meeting.fields.meeting_location}</p>
          )}
          {meeting.fields.meeting_date && (
            <div className="flex items-center gap-1.5 mt-1 text-xs text-muted-foreground">
              <Clock size={11} className="shrink-0" />
              <span>{formatDate(meeting.fields.meeting_date)}</span>
            </div>
          )}
        </div>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
          <button
            className="p-1.5 rounded-lg hover:bg-muted transition-colors"
            onClick={() => onEdit(meeting)}
          >
            <Pencil size={13} className="text-muted-foreground" />
          </button>
          <button
            className="p-1.5 rounded-lg hover:bg-destructive/10 transition-colors"
            onClick={() => onDelete(meeting)}
          >
            <Trash2 size={13} className="text-destructive" />
          </button>
        </div>
      </div>

      {meeting.fields.meeting_participants && (
        <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground min-w-0">
          <Users size={11} className="shrink-0" />
          <span className="truncate">{meeting.fields.meeting_participants}</span>
        </div>
      )}
      {meeting.fields.meeting_notes && (
        <p className="mt-2 text-xs text-muted-foreground line-clamp-2">{meeting.fields.meeting_notes}</p>
      )}

      <div className="mt-3 pt-3 border-t border-border flex items-center justify-between">
        <button
          className="flex items-center gap-1.5 text-xs text-primary hover:underline"
          onClick={() => onAddFollowUp(meeting.record_id)}
        >
          <Plus size={12} />
          Add Follow-Up
        </button>
      </div>
    </div>
  );
}

function FollowUpRow({
  followUp,
  onEdit,
  onDelete,
}: {
  followUp: EnrichedFollowUpTracker;
  onEdit: (fu: FollowUpTracker) => void;
  onDelete: (fu: FollowUpTracker) => void;
}) {
  const isOverdue = followUp.fields.follow_up_deadline
    ? new Date(followUp.fields.follow_up_deadline) < new Date(new Date().setHours(0, 0, 0, 0))
    : false;

  return (
    <div className={`flex items-start gap-3 p-4 rounded-2xl border bg-card overflow-hidden group hover:shadow-sm transition-shadow ${isOverdue ? 'border-destructive/30 bg-destructive/5' : 'border-border'}`}>
      <div className="shrink-0 mt-0.5">
        {isOverdue
          ? <AlertTriangle size={16} className="text-destructive" />
          : <Circle size={16} className="text-muted-foreground" />
        }
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-foreground line-clamp-2">
          {followUp.fields.follow_up_task || 'Untitled follow-up'}
        </p>
        <div className="flex flex-wrap items-center gap-3 mt-1.5">
          {followUp.fields.follow_up_deadline && (
            <span className={`text-xs flex items-center gap-1 ${isOverdue ? 'text-destructive font-medium' : 'text-muted-foreground'}`}>
              <Calendar size={11} className="shrink-0" />
              {formatDate(followUp.fields.follow_up_deadline)}
            </span>
          )}
          {followUp.fields.responsible_person && (
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <User size={11} className="shrink-0" />
              {followUp.fields.responsible_person}
            </span>
          )}
          {followUp.related_meetingName && (
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <MapPin size={11} className="shrink-0" />
              {followUp.related_meetingName}
            </span>
          )}
        </div>
      </div>
      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
        <button
          className="p-1.5 rounded-lg hover:bg-muted transition-colors"
          onClick={() => onEdit(followUp)}
        >
          <Pencil size={13} className="text-muted-foreground" />
        </button>
        <button
          className="p-1.5 rounded-lg hover:bg-destructive/10 transition-colors"
          onClick={() => onDelete(followUp)}
        >
          <Trash2 size={13} className="text-destructive" />
        </button>
      </div>
    </div>
  );
}

function FollowUpMiniRow({
  followUp,
  onEdit,
  onDelete,
}: {
  followUp: EnrichedFollowUpTracker;
  onEdit: (fu: FollowUpTracker) => void;
  onDelete: (fu: FollowUpTracker) => void;
}) {
  const isOverdue = followUp.fields.follow_up_deadline
    ? new Date(followUp.fields.follow_up_deadline) < new Date(new Date().setHours(0, 0, 0, 0))
    : false;

  return (
    <div className={`flex items-start gap-2 p-3 rounded-xl border group ${isOverdue ? 'border-destructive/30 bg-destructive/5' : 'border-border bg-muted/30'}`}>
      <div className="shrink-0 mt-0.5">
        {isOverdue
          ? <AlertTriangle size={13} className="text-destructive" />
          : <Circle size={13} className="text-muted-foreground" />
        }
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-foreground truncate">
          {followUp.fields.follow_up_task?.split('\n')[0] || 'Follow-up'}
        </p>
        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
          {followUp.fields.follow_up_deadline && (
            <span className={`text-xs ${isOverdue ? 'text-destructive font-medium' : 'text-muted-foreground'}`}>
              {formatDate(followUp.fields.follow_up_deadline)}
            </span>
          )}
          {followUp.fields.responsible_person && (
            <span className="text-xs text-muted-foreground truncate">{followUp.fields.responsible_person}</span>
          )}
        </div>
      </div>
      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
        <button className="p-1 rounded hover:bg-muted transition-colors" onClick={() => onEdit(followUp)}>
          <Pencil size={11} className="text-muted-foreground" />
        </button>
        <button className="p-1 rounded hover:bg-destructive/10 transition-colors" onClick={() => onDelete(followUp)}>
          <Trash2 size={11} className="text-destructive" />
        </button>
      </div>
    </div>
  );
}

function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-3 text-center">
      {icon}
      <div>
        <p className="font-semibold text-foreground">{title}</p>
        <p className="text-sm text-muted-foreground mt-1">{description}</p>
      </div>
      {action && (
        <Button size="sm" onClick={action.onClick}>
          <Plus size={14} className="mr-1.5" />
          {action.label}
        </Button>
      )}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <AlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Error Loading</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>Try Again</Button>
    </div>
  );
}
