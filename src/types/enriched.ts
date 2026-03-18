import type { DealFlowManager, FollowUpTracker } from './app';

export type EnrichedFollowUpTracker = FollowUpTracker & {
  related_meetingName: string;
};

export type EnrichedDealFlowManager = DealFlowManager & {
  related_meetingName: string;
  related_follow_upName: string;
};
