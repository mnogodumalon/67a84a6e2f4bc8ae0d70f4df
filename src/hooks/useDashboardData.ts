import { useState, useEffect, useMemo, useCallback } from 'react';
import type { MeetingPlanner, FollowUpTracker, DealFlowManager } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [meetingPlanner, setMeetingPlanner] = useState<MeetingPlanner[]>([]);
  const [followUpTracker, setFollowUpTracker] = useState<FollowUpTracker[]>([]);
  const [dealFlowManager, setDealFlowManager] = useState<DealFlowManager[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [meetingPlannerData, followUpTrackerData, dealFlowManagerData] = await Promise.all([
        LivingAppsService.getMeetingPlanner(),
        LivingAppsService.getFollowUpTracker(),
        LivingAppsService.getDealFlowManager(),
      ]);
      setMeetingPlanner(meetingPlannerData);
      setFollowUpTracker(followUpTrackerData);
      setDealFlowManager(dealFlowManagerData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to load data'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const meetingPlannerMap = useMemo(() => {
    const m = new Map<string, MeetingPlanner>();
    meetingPlanner.forEach(r => m.set(r.record_id, r));
    return m;
  }, [meetingPlanner]);

  const followUpTrackerMap = useMemo(() => {
    const m = new Map<string, FollowUpTracker>();
    followUpTracker.forEach(r => m.set(r.record_id, r));
    return m;
  }, [followUpTracker]);

  return { meetingPlanner, setMeetingPlanner, followUpTracker, setFollowUpTracker, dealFlowManager, setDealFlowManager, loading, error, fetchAll, meetingPlannerMap, followUpTrackerMap };
}