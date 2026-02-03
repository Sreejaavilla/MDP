
import React, { useState, useEffect, useRef } from 'react';
import { QueueData, Task, Notification } from './types';
import QueueCard from './components/QueueCard';
import AddQueueModal from './components/AddQueueModal';
import { analyzeQueue, planTasks } from './services/geminiService';

// Simulated live data source as requested
const SIMULATED_COUNTS: Record<string, number> = {
  "Library": 10,
  "Supermarket": 15,
  "Concert Registration": 5,
  "Canteen": 20
};

const SIMULATED_RATES: Record<string, number> = {
  "Library": -1,  // people leaving per minute
  "Supermarket": -2,
  "Concert Registration": -0.5,
  "Canteen": 1  // queue growing
};

const INITIAL_TASKS: Task[] = [
  { id: 't1', description: "Return library books", location: "Library", completed: false },
  { id: 't2', description: "Buy essentials", location: "Supermarket", completed: false },
  { id: 't3', description: "Register for concert", location: "Concert Registration", completed: false }
];

const INITIAL_QUEUES: QueueData[] = [
  {
    id: 'q1',
    locationName: 'Library',
    currentPeople: SIMULATED_COUNTS["Library"],
    ratePerMinute: SIMULATED_RATES["Library"],
    estimatedWaitTime: Math.abs(SIMULATED_COUNTS["Library"] / SIMULATED_RATES["Library"]),
    lastUpdated: new Date(),
    selectedForPlan: true
  },
  {
    id: 'q2',
    locationName: 'Supermarket',
    currentPeople: SIMULATED_COUNTS["Supermarket"],
    ratePerMinute: SIMULATED_RATES["Supermarket"],
    estimatedWaitTime: Math.abs(SIMULATED_COUNTS["Supermarket"] / SIMULATED_RATES["Supermarket"]),
    lastUpdated: new Date()
  },
  {
    id: 'q3',
    locationName: 'Concert Registration',
    currentPeople: SIMULATED_COUNTS["Concert Registration"],
    ratePerMinute: SIMULATED_RATES["Concert Registration"],
    estimatedWaitTime: Math.abs(SIMULATED_COUNTS["Concert Registration"] / SIMULATED_RATES["Concert Registration"]),
    lastUpdated: new Date()
  },
  {
    id: 'q4',
    locationName: 'Canteen',
    currentPeople: SIMULATED_COUNTS["Canteen"],
    ratePerMinute: SIMULATED_RATES["Canteen"],
    estimatedWaitTime: 7,
    lastUpdated: new Date(),
    selectedForPlan: true
  }
];

const App: React.FC = () => {
  const [queues, setQueues] = useState<QueueData[]>(INITIAL_QUEUES);
  const [tasks, setTasks] = useState<Task[]>(INITIAL_TASKS);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [isPlanning, setIsPlanning] = useState(false);
  const [isCheckingUpdates, setIsCheckingUpdates] = useState(false);
  const [currentAnalysis, setCurrentAnalysis] = useState<{ id: string | 'planner', text: string } | null>(null);

  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [newTaskLoc, setNewTaskLoc] = useState('Library');

  const availableLocations = Array.from(new Set(queues.map(q => q.locationName)));
  const dailyPlanLocations = queues.filter(q => q.selectedForPlan);
  
  const dailyPlanRef = useRef(dailyPlanLocations);
  useEffect(() => {
    dailyPlanRef.current = dailyPlanLocations;
  }, [dailyPlanLocations]);

  // Automated notification check every 5 seconds as requested in JS snippet
  useEffect(() => {
    const interval = setInterval(() => {
      if (dailyPlanRef.current.length > 0) {
        checkQueuesAndNotify();
      }
    }, 5000); 
    return () => clearInterval(interval);
  }, []);

  // Simulate slight changes in queue numbers every few seconds to feel "live"
  useEffect(() => {
    const simInterval = setInterval(() => {
      setQueues(prev => prev.map(q => {
        const rate = SIMULATED_RATES[q.locationName] || 0;
        const change = rate > 0 ? 1 : rate < 0 ? -1 : 0;
        // Randomly fluctuate or follow rate
        const newCount = Math.max(0, q.currentPeople + (Math.random() > 0.7 ? change : 0));
        return {
          ...q,
          currentPeople: newCount,
          lastUpdated: new Date()
        };
      }));
    }, 3000);
    return () => clearInterval(simInterval);
  }, []);

  const handleAddQueue = (newQueue: QueueData) => {
    setQueues(prev => [newQueue, ...prev]);
  };

  const handleAddTask = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newTaskDesc.trim()) return;
    const newTask: Task = {
      id: `t-${Date.now()}`,
      description: newTaskDesc,
      location: newTaskLoc,
      completed: false
    };
    setTasks(prev => [newTask, ...prev]);
    setNewTaskDesc('');
    console.log("Task added:", newTask);
  };

  const handleAnalyze = async (queue: QueueData) => {
    setAnalyzingId(queue.id);
    setCurrentAnalysis(null);
    const result = await analyzeQueue(queue);
    setCurrentAnalysis({ id: queue.id, text: result });
    setAnalyzingId(null);
  };

  const toggleLocationInPlan = (id: string) => {
    setQueues(prev => prev.map(q => q.id === id ? { ...q, selectedForPlan: !q.selectedForPlan } : q));
  };

  const savePlan = () => {
    // Mirroring the savePlan console logging logic
    console.log("Daily Plan Saved:", dailyPlanLocations.map(q => q.locationName));
  };

  const handlePlanRoute = async () => {
    setIsPlanning(true);
    setCurrentAnalysis(null);
    const relevantQueues = queues.filter(q => q.selectedForPlan || tasks.some(t => t.location === q.locationName && !t.completed));
    const activeTasks = tasks.filter(t => !t.completed);
    const plan = await planTasks(activeTasks, relevantQueues);
    setCurrentAnalysis({ id: 'planner', text: plan });
    setIsPlanning(false);
  };

  const checkQueuesAndNotify = async () => {
    const targets = dailyPlanRef.current;
    if (targets.length === 0) return;
    
    // In a real app we'd fetch from http://localhost:8000/notifications
    // Here we generate the AI insight locally for each pinned spot
    const newNotifications: Notification[] = [];

    // To keep it performant and respect API limits, we only analyze one random pinned spot per tick
    // or we can analyze the most "crowded" one.
    const spotToAnalyze = targets[Math.floor(Math.random() * targets.length)];
    const insight = await analyzeQueue(spotToAnalyze);
    
    newNotifications.push({
      id: `notif-${Date.now()}`,
      locationName: spotToAnalyze.locationName,
      insight: insight,
      timestamp: new Date(),
      type: spotToAnalyze.currentPeople > 20 ? 'alert' : 'info'
    });

    setNotifications(prev => {
      const combined = [...newNotifications, ...prev];
      // deduplicate by location to show latest only
      const unique = Array.from(new Map(combined.map(n => [n.locationName, n])).values());
      return unique.slice(0, 4);
    });
  };

  const toggleTask = (taskId: string) => {
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, completed: !t.completed } : t));
  };

  const removeTask = (taskId: string) => {
    setTasks(prev => prev.filter(t => t.id !== taskId));
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20 selection:bg-indigo-100">
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl border-b border-slate-200/60 shadow-sm shadow-slate-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3 group">
            <div className="w-10 h-10 bg-indigo-600 rounded-[14px] flex items-center justify-center shadow-lg shadow-indigo-100 transition-transform group-hover:scale-110">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <h1 className="text-xl font-black tracking-tighter text-slate-900">QueueSmart <span className="text-indigo-600">AI</span></h1>
          </div>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="flex items-center space-x-2 bg-slate-900 hover:bg-black text-white px-5 py-2.5 rounded-2xl transition-all font-bold text-xs uppercase tracking-widest shadow-xl shadow-slate-200 active:scale-95"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M12 4v16m8-8H4"/></svg>
            <span className="hidden sm:inline">Report Status</span>
            <span className="sm:hidden">Post</span>
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Planner Sidebar */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Task Manager Widget */}
            <section className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-slate-200/60">
              <h3 className="text-xl font-black text-slate-900 mb-6 flex items-center">
                Campus Tasks
                <span className="ml-3 w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              </h3>
              
              <form onSubmit={handleAddTask} className="mb-8 space-y-3">
                <input 
                  type="text"
                  placeholder="Task description (e.g. Return books)"
                  className="w-full text-sm px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all placeholder:text-slate-300 font-bold"
                  value={newTaskDesc}
                  onChange={(e) => setNewTaskDesc(e.target.value)}
                />
                <div className="flex space-x-2">
                  <div className="relative flex-1">
                    <select 
                      className="w-full text-xs px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none appearance-none font-bold text-slate-500"
                      value={newTaskLoc}
                      onChange={(e) => setNewTaskLoc(e.target.value)}
                    >
                      {availableLocations.map(loc => (
                        <option key={loc} value={loc}>{loc}</option>
                      ))}
                    </select>
                    <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none text-slate-400">
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M19 9l-7 7-7-7"/></svg>
                    </div>
                  </div>
                  <button 
                    type="submit"
                    className="bg-indigo-600 text-white px-8 py-4 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-lg active:scale-95"
                  >
                    Add
                  </button>
                </div>
              </form>

              <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                {tasks.map(task => (
                  <div 
                    key={task.id} 
                    className={`group flex items-start space-x-3 p-4 rounded-3xl border-2 transition-all ${task.completed ? 'bg-slate-50 border-transparent opacity-60' : 'bg-white border-slate-50 shadow-sm'}`}
                  >
                    <button 
                      onClick={() => toggleTask(task.id)}
                      className={`mt-1 w-6 h-6 rounded-xl border-2 flex items-center justify-center transition-all ${task.completed ? 'bg-indigo-600 border-indigo-600' : 'border-slate-200 bg-white hover:border-indigo-400'}`}
                    >
                      {task.completed && <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7"/></svg>}
                    </button>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-bold truncate ${task.completed ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                        {task.description}
                      </p>
                      <span className="text-[10px] font-black uppercase text-indigo-500 tracking-widest mt-1 block">
                        {task.location}
                      </span>
                    </div>
                    <button onClick={() => removeTask(task.id)} className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-rose-600 transition-all p-1">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12"/></svg>
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* Daily Plan Widget */}
            <section className="bg-slate-900 text-white rounded-[2.5rem] p-8 shadow-2xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity">
                <svg className="w-20 h-20" fill="currentColor" viewBox="0 0 24 24"><path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11zM7 10h5v5H7z"/></svg>
              </div>
              <h3 className="text-xl font-black mb-6 flex items-center relative z-10">Daily Plan</h3>
              <div className="flex flex-wrap gap-2 mb-8 relative z-10 min-h-[40px]">
                {dailyPlanLocations.length === 0 ? (
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-widest italic opacity-50">No spots pinned</p>
                ) : (
                  dailyPlanLocations.map(q => (
                    <span key={q.id} className="inline-flex items-center bg-white/10 text-white px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider border border-white/10 hover:bg-white/20 transition-colors">
                      {q.locationName}
                      <button onClick={() => toggleLocationInPlan(q.id)} className="ml-2 hover:text-rose-400">
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M6 18L18 6M6 6l12 12"/></svg>
                      </button>
                    </span>
                  ))
                )}
              </div>
              <div className="flex space-x-3 relative z-10">
                <button 
                  onClick={savePlan}
                  className="flex-1 bg-white text-slate-900 py-4 rounded-[1.25rem] font-black text-xs uppercase tracking-widest hover:bg-indigo-50 transition-all active:scale-95 shadow-xl shadow-black/20"
                >
                  Save Plan
                </button>
                <button 
                  onClick={handlePlanRoute}
                  disabled={isPlanning}
                  className="p-4 bg-indigo-600 rounded-[1.25rem] hover:bg-indigo-500 transition-all shadow-xl shadow-indigo-600/20 active:scale-95"
                  title="Generate Optimized Route"
                >
                  {isPlanning ? (
                    <svg className="animate-spin w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>
                  )}
                </button>
              </div>
            </section>
          </div>

          {/* Main Feed Column */}
          <div className="lg:col-span-8 space-y-8">
            
            <div className="flex items-end justify-between px-2">
              <div>
                <h2 className="text-3xl font-black text-slate-900 tracking-tighter leading-none">Campus Monitor</h2>
                <p className="text-slate-500 font-bold text-sm mt-3 uppercase tracking-widest opacity-70">Real-time crowdsourcing & AI advice</p>
              </div>
            </div>

            {/* AI Result Banner */}
            {currentAnalysis && (
              <div className="animate-in slide-in-from-top duration-700 ease-out">
                <div className={`${currentAnalysis.id === 'planner' ? 'bg-indigo-600 shadow-indigo-200' : 'bg-slate-900 shadow-slate-200'} text-white rounded-[2.75rem] p-10 shadow-2xl relative overflow-hidden`}>
                  <div className="relative z-10">
                    <div className="flex items-center justify-between mb-8">
                      <div className="flex items-center space-x-4">
                        <div className="bg-white/10 p-3 rounded-2xl backdrop-blur-xl border border-white/10">
                          <svg className="w-6 h-6 text-indigo-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"/></svg>
                        </div>
                        <span className="text-[11px] font-black tracking-[0.3em] uppercase text-indigo-100">AI Deep Context</span>
                      </div>
                      <button onClick={() => setCurrentAnalysis(null)} className="hover:bg-white/10 p-2.5 rounded-2xl transition-all">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12"/></svg>
                      </button>
                    </div>
                    <p className="text-xl sm:text-2xl font-bold leading-relaxed tracking-tight text-white/95">{currentAnalysis.text}</p>
                  </div>
                  <div className="absolute -right-20 -bottom-20 w-96 h-96 bg-white/5 rounded-full blur-3xl"></div>
                </div>
              </div>
            )}

            {/* AI Notification Feed - Refreshing every 5s */}
            <div className="space-y-4">
              <div className="flex items-center justify-between px-2">
                <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.3em]">AI Queue Notifications</h4>
                {isCheckingUpdates && <div className="animate-spin w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full"></div>}
              </div>
              <div id="notifications" className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {notifications.length === 0 ? (
                  <div className="col-span-full py-12 text-center bg-white rounded-[2rem] border-2 border-dashed border-slate-100">
                    <p className="text-slate-300 font-black uppercase tracking-widest text-[10px]">Awaiting pinned spot updates...</p>
                  </div>
                ) : (
                  notifications.map(n => (
                    <div key={n.id} className="bg-white p-6 rounded-[2rem] border-2 border-slate-50 shadow-sm hover:shadow-md transition-all animate-in slide-in-from-right duration-500">
                      <div className="flex justify-between items-center mb-3">
                        <b className="text-indigo-600 text-xs font-black uppercase tracking-widest">{n.locationName}</b>
                        <span className="text-[9px] font-bold text-slate-300">{n.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                      </div>
                      <p className="text-sm font-bold text-slate-700 leading-snug">"{n.insight}"</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Queue Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {queues.map(queue => (
                <QueueCard 
                  key={queue.id} 
                  queue={queue} 
                  onAnalyze={handleAnalyze}
                  onTogglePlan={toggleLocationInPlan}
                  isLoading={analyzingId === queue.id}
                />
              ))}
            </div>
          </div>
        </div>
      </main>

      <footer className="mt-20 py-20 border-t border-slate-200/60 text-center">
        <div className="flex justify-center space-x-12 mb-8 opacity-20 filter grayscale">
          <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z"/></svg>
          <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24"><path d="M21 16.5C21 16.88 20.79 17.21 20.47 17.38L12.57 21.82C12.41 21.94 12.21 22 12 22C11.79 22 11.59 21.94 11.43 21.82L3.53 17.38C3.21 17.21 3 16.88 3 16.5V7.5C3 7.12 3.21 6.79 3.53 6.62L11.43 2.18C11.59 2.06 11.79 2 12 2C12.21 2 12.41 2.06 12.57 2.18L20.47 6.62C20.79 6.79 21 7.12 21 7.5V16.5Z"/></svg>
        </div>
        <p className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-400 mb-2">QueueSmart AI Dashboard v2.5</p>
        <p className="text-slate-400 text-xs font-bold">Helping students master time management through AI monitoring.</p>
      </footer>

      <AddQueueModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onAdd={handleAddQueue} />

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #e2e8f0;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #cbd5e1;
        }
      `}</style>
    </div>
  );
};

export default App;
