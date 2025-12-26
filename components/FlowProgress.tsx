
import React from 'react';
import { FlowStatus } from '../types';

interface FlowProgressProps { status: FlowStatus; }

const FlowProgress: React.FC<FlowProgressProps> = ({ status }) => {
  const steps = [
    { label: 'VALIDATE', key: FlowStatus.VALIDATING },
    { label: 'SEARCH', key: FlowStatus.SEARCHING },
    { label: 'PLAN', key: FlowStatus.PLANNING },
    { label: 'REFINE', key: FlowStatus.REFINING },
    { label: 'DONE', key: FlowStatus.COMPLETED },
  ];

  const getCurrentStepIndex = () => {
    switch (status) {
      case FlowStatus.VALIDATING: return 0;
      case FlowStatus.SEARCHING: return 1;
      case FlowStatus.PLANNING: return 2;
      case FlowStatus.REFINING: return 3;
      case FlowStatus.COMPLETED: return 4;
      default: return -1;
    }
  };

  const currentIndex = getCurrentStepIndex();

  return (
    <div className="w-full flex items-center justify-between px-2 py-6 relative">
      {/* Background Line */}
      <div className="absolute left-8 right-8 top-[38px] h-[1px] bg-slate-100 z-0" />
      
      {steps.map((step, idx) => {
        const isPast = idx < currentIndex;
        const isCurrent = idx === currentIndex;
        const isFuture = idx > currentIndex;
        
        return (
          <div key={step.key} className="flex flex-col items-center gap-3 z-10 bg-[#fcfdfe] px-2">
            <div className="flex items-center gap-2">
                <div 
                  className={`w-3.5 h-3.5 rounded-full border-2 transition-all duration-500 flex items-center justify-center ${
                    isCurrent ? 'bg-blue-600 border-blue-200 shadow-[0_0_10px_rgba(37,99,235,0.4)] scale-110' : 
                    isPast ? 'bg-emerald-500 border-emerald-100' : 'bg-white border-slate-200'
                  }`}
                >
                    {isPast && (
                        <svg xmlns="http://www.w3.org/2000/svg" width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                    )}
                </div>
                <span className={`text-[10px] font-extrabold tracking-[0.1em] transition-colors duration-500 ${
                  isCurrent ? 'text-blue-600' : 
                  isPast ? 'text-emerald-500' : 'text-slate-300'
                }`}>
                  {step.label}
                </span>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default FlowProgress;
