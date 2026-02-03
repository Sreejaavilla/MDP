
export interface QueueData {
  id: string;
  locationName: string;
  currentPeople: number;
  ratePerMinute: number;
  estimatedWaitTime?: number; // in minutes
  lastUpdated: Date;
  selectedForPlan?: boolean;
}

export interface Task {
  id: string;
  description: string;
  location: string;
  completed: boolean;
}

export interface Notification {
  id: string;
  locationName: string;
  insight: string;
  timestamp: Date;
  type: 'info' | 'alert';
}

export interface AnalysisResult {
  advice: string;
  status: 'green' | 'yellow' | 'red';
}
