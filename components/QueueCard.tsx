
import React from 'react';
import { QueueData } from '../types';

const UsersIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
);

const ClockIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
);

const PinIcon = ({ filled }: { filled: boolean }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
);

interface QueueCardProps {
  queue: QueueData;
  onAnalyze: (queue: QueueData) => void;
  onTogglePlan: (id: string) => void;
  isLoading: boolean;
}

const QueueCard: React.FC<QueueCardProps> = ({ queue, onAnalyze, onTogglePlan, isLoading }) => {
  const getStatusColor = () => {
    if (queue.currentPeople < 10) return 'border-emerald-500 bg-emerald-50';
    if (queue.currentPeople < 25) return 'border-amber-500 bg-amber-50';
    return 'border-rose-500 bg-rose-50';
  };

  const getBadgeColor = () => {
    if (queue.currentPeople < 10) return 'bg-emerald-100 text-emerald-700';
    if (queue.currentPeople < 25) return 'bg-amber-100 text-amber-700';
    return 'bg-rose-100 text-rose-700';
  };

  return (
    <div className={`p-5 rounded-2xl border-2 transition-all hover:shadow-lg relative overflow-hidden ${getStatusColor()}`}>
      {queue.selectedForPlan && (
        <div className="absolute top-0 right-0">
          <div className="bg-indigo-600 text-white text-[10px] font-bold px-3 py-1 rounded-bl-xl uppercase tracking-tighter">Planned</div>
        </div>
      )}
      
      <div className="flex justify-between items-start mb-4">
        <div className="pr-12">
          <h3 className="text-xl font-bold text-slate-800">{queue.locationName}</h3>
          <p className="text-sm text-slate-500">Updated {queue.lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
        </div>
        <button 
          onClick={() => onTogglePlan(queue.id)}
          className={`p-2 rounded-xl transition-colors ${queue.selectedForPlan ? 'bg-indigo-600 text-white' : 'bg-white text-slate-400 border border-slate-200 hover:border-indigo-300 hover:text-indigo-600'}`}
          title={queue.selectedForPlan ? "Remove from Daily Plan" : "Add to Daily Plan"}
        >
          <PinIcon filled={!!queue.selectedForPlan} />
        </button>
      </div>

      <div className="flex items-center space-x-4 mb-6">
        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getBadgeColor()}`}>
          {queue.currentPeople < 10 ? 'Chill' : queue.currentPeople < 25 ? 'Busy' : 'Packed'}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="flex items-center space-x-2 text-slate-600">
          <UsersIcon />
          <span className="text-sm font-medium">{queue.currentPeople} people</span>
        </div>
        <div className="flex items-center space-x-2 text-slate-600">
          <ClockIcon />
          <span className="text-sm font-medium">
            {queue.estimatedWaitTime ? `${queue.estimatedWaitTime}m wait` : 'Varies'}
          </span>
        </div>
      </div>

      <button
        onClick={() => onAnalyze(queue)}
        disabled={isLoading}
        className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2 shadow-sm"
      >
        {isLoading ? (
          <span className="flex items-center">
            <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Analyzing...
          </span>
        ) : (
          <span>Ask AI Advice</span>
        )}
      </button>
    </div>
  );
};

export default QueueCard;
