import type { EnrichedDealFlowManager, EnrichedFollowUpTracker } from '@/types/enriched';
import type { DealFlowManager, FollowUpTracker, MeetingPlanner } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => String(r.fields[f] ?? '')).join(' ').trim();
}

interface FollowUpTrackerMaps {
  meetingPlannerMap: Map<string, MeetingPlanner>;
}

export function enrichFollowUpTracker(
  followUpTracker: FollowUpTracker[],
  maps: FollowUpTrackerMaps
): EnrichedFollowUpTracker[] {
  return followUpTracker.map(r => ({
    ...r,
    related_meetingName: resolveDisplay(r.fields.related_meeting, maps.meetingPlannerMap, 'meeting_location'),
  }));
}

interface DealFlowManagerMaps {
  meetingPlannerMap: Map<string, MeetingPlanner>;
  followUpTrackerMap: Map<string, FollowUpTracker>;
}

export function enrichDealFlowManager(
  dealFlowManager: DealFlowManager[],
  maps: DealFlowManagerMaps
): EnrichedDealFlowManager[] {
  return dealFlowManager.map(r => ({
    ...r,
    related_meetingName: resolveDisplay(r.fields.related_meeting, maps.meetingPlannerMap, 'meeting_location'),
    related_follow_upName: resolveDisplay(r.fields.related_follow_up, maps.followUpTrackerMap, 'responsible_person'),
  }));
}
