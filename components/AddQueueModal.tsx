
import React, { useState } from 'react';
import { QueueData } from '../types';

interface AddQueueModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (queue: QueueData) => void;
}

const AddQueueModal: React.FC<AddQueueModalProps> = ({ isOpen, onClose, onAdd }) => {
  const [formData, setFormData] = useState({
    locationName: '',
    currentPeople: 0,
    ratePerMinute: 0,
    estimatedWaitTime: 0
  });

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAdd({
      id: Math.random().toString(36).substr(2, 9),
      ...formData,
      lastUpdated: new Date()
    });
    onClose();
    setFormData({ locationName: '', currentPeople: 0, ratePerMinute: 0, estimatedWaitTime: 0 });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="p-6">
          <h2 className="text-2xl font-bold text-slate-800 mb-6">Report Queue Status</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Location</label>
              <input
                required
                type="text"
                placeholder="e.g., Canteen Main, Library Reception"
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                value={formData.locationName}
                onChange={e => setFormData({ ...formData, locationName: e.target.value })}
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Current People</label>
                <input
                  required
                  type="number"
                  min="0"
                  className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={formData.currentPeople}
                  onChange={e => setFormData({ ...formData, currentPeople: parseInt(e.target.value) || 0 })}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Rate (ppl/min)</label>
                <input
                  required
                  type="number"
                  min="0"
                  step="0.1"
                  className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={formData.ratePerMinute}
                  onChange={e => setFormData({ ...formData, ratePerMinute: parseFloat(e.target.value) || 0 })}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Est. Wait Time (mins)</label>
              <input
                type="number"
                min="0"
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                value={formData.estimatedWaitTime}
                onChange={e => setFormData({ ...formData, estimatedWaitTime: parseInt(e.target.value) || 0 })}
              />
            </div>

            <div className="flex space-x-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-3 px-4 bg-slate-100 text-slate-600 font-semibold rounded-xl hover:bg-slate-200 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-3 px-4 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors"
              >
                Save Update
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AddQueueModal;
