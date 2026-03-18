// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface MeetingPlanner {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    meeting_location?: string;
    meeting_participants?: string;
    meeting_agenda?: string;
    meeting_notes?: string;
    meeting_file_1?: string;
    meeting_file_2?: string;
    meeting_file_3?: string;
    meeting_date?: string; // Format: YYYY-MM-DD oder ISO String
  };
}

export interface FollowUpTracker {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    related_meeting?: string; // applookup -> URL zu 'MeetingPlanner' Record
    follow_up_task?: string;
    follow_up_deadline?: string; // Format: YYYY-MM-DD oder ISO String
    responsible_person?: string;
    follow_up_notes?: string;
  };
}

export interface DealFlowManager {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    related_meeting?: string; // applookup -> URL zu 'MeetingPlanner' Record
    related_follow_up?: string; // applookup -> URL zu 'FollowUpTracker' Record
    deal_status?: string;
    deal_milestones?: string;
    deal_notes?: string;
  };
}

export const APP_IDS = {
  MEETING_PLANNER: '67a84a65a7007e8c946b7d57',
  FOLLOW_UP_TRACKER: '67a84a6c69b176d659fd18e7',
  DEAL_FLOW_MANAGER: '67a84a6dcbdee6ef71c8dbf9',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'meeting_planner': {
    'meeting_location': 'string/text',
    'meeting_participants': 'string/textarea',
    'meeting_agenda': 'string/textarea',
    'meeting_notes': 'string/textarea',
    'meeting_file_1': 'file',
    'meeting_file_2': 'file',
    'meeting_file_3': 'file',
    'meeting_date': 'date/datetimeminute',
  },
  'follow_up_tracker': {
    'related_meeting': 'applookup/select',
    'follow_up_task': 'string/textarea',
    'follow_up_deadline': 'date/date',
    'responsible_person': 'string/text',
    'follow_up_notes': 'string/textarea',
  },
  'deal_flow_manager': {
    'related_meeting': 'applookup/select',
    'related_follow_up': 'applookup/select',
    'deal_status': 'string/text',
    'deal_milestones': 'string/textarea',
    'deal_notes': 'string/textarea',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateMeetingPlanner = StripLookup<MeetingPlanner['fields']>;
export type CreateFollowUpTracker = StripLookup<FollowUpTracker['fields']>;
export type CreateDealFlowManager = StripLookup<DealFlowManager['fields']>;