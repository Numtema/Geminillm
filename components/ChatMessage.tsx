
import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Message, AgentRole, FlowStatus, PlanStep } from '../types';
import AgentAvatar from './AgentAvatar';
import FlowProgress from './FlowProgress';

interface ChatMessageProps {
  message: Message;
}

const StepCard: React.FC<{ step: PlanStep; index: number; isLast: boolean }> = ({ step, index, isLast }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="flex gap-4 relative">
      <div className="flex flex-col items-center">
        <div 
          className={`z-10 w-9 h-9 rounded-full border-2 flex items-center justify-center text-xs font-bold transition-all duration-300 ${
            isOpen ? 'bg-blue-500 border-blue-400 text-white shadow-lg shadow-blue-200 scale-105' : 'bg-white border-slate-100 text-slate-400 shadow-sm'
          }`}
        >
          {index + 1}
        </div>
        {!isLast && <div className="w-[2px] grow bg-slate-100 my-1" />}
      </div>
      
      <div 
        className={`grow mb-6 p-4 rounded-2xl border transition-all cursor-pointer ${
          isOpen ? 'bg-blue-50/30 border-blue-200' : 'bg-white border-slate-100 hover:border-slate-200 shadow-sm'
        }`}
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="flex justify-between items-center mb-1">
          <h4 className="font-bold text-slate-800 text-sm group-hover:text-blue-500 transition-colors">{step.title}</h4>
          <span className="text-[10px] font-bold uppercase text-slate-300 tracking-wider">{step.type}</span>
        </div>
        <p className={`text-xs text-slate-500 leading-relaxed ${!isOpen && 'line-clamp-2'}`}>
          {step.description}
        </p>
        
        {isOpen && (
          <div className="mt-3 pt-3 border-t border-slate-100 animate-in fade-in slide-in-from-top-1">
            <div className="flex gap-2">
              <span className="px-2.5 py-1 rounded-full bg-slate-50 text-[10px] font-bold text-slate-400 border border-slate-100 uppercase">Status: Validated</span>
              <span className="px-2.5 py-1 rounded-full bg-slate-50 text-[10px] font-bold text-slate-400 border border-slate-100 uppercase">Node: PF-2</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const ChatMessage: React.FC<ChatMessageProps> = ({ message }) => {
  const isUser = message.role === AgentRole.USER;
  const isSystem = message.role === AgentRole.HOST && message.status;

  // Render the stepper if it's a progress update
  if (isSystem && message.status !== FlowStatus.COMPLETED && message.status !== FlowStatus.FAILED) {
    return (
      <div className="w-full my-4 px-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
        <FlowProgress status={message.status!} />
      </div>
    );
  }

  const roleName = {
    [AgentRole.PLANNER]: 'Planner Node',
    [AgentRole.REFINER]: 'Refiner Node',
    [AgentRole.SEARCHER]: 'Research Node',
    [AgentRole.HOST]: 'Orchestrator',
    [AgentRole.USER]: 'You'
  }[message.role];

  const bgColor = {
    [AgentRole.PLANNER]: 'bg-white border-slate-100',
    [AgentRole.REFINER]: 'bg-white border-slate-100',
    [AgentRole.SEARCHER]: 'bg-white border-slate-100',
    [AgentRole.HOST]: 'bg-slate-50 border-slate-200',
    [AgentRole.USER]: 'bg-blue-600 border-blue-500 text-white shadow-xl shadow-blue-100'
  }[message.role];

  return (
    <div className={`flex w-full mb-8 animate-in fade-in slide-in-from-bottom-4 duration-500 ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`flex max-w-[85%] ${isUser ? 'flex-row-reverse' : 'flex-row'} items-start gap-4`}>
        <div className="shrink-0 pt-1">
          <AgentAvatar role={message.role} size="md" />
        </div>
        
        <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
          <div className="flex items-center gap-2 mb-1.5 px-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              {roleName} • {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>

          <div className={`rounded-[22px] px-6 py-4 border shadow-sm ${bgColor} ${isUser ? 'rounded-tr-none' : 'rounded-tl-none'}`}>
            <div className={`prose prose-sm max-w-none leading-relaxed ${isUser ? 'prose-invert text-white' : 'text-slate-700'}`}>
              <ReactMarkdown>{message.content}</ReactMarkdown>
              {message.isStreaming && <span className="inline-block w-2 h-4 bg-blue-500 ml-1 animate-pulse" />}
            </div>

            {message.groundingUrls && message.groundingUrls.length > 0 && (
              <div className="mt-4 pt-3 border-t border-slate-100">
                <p className="text-[10px] font-bold text-slate-400 uppercase mb-2 tracking-widest">Research Sources</p>
                <div className="flex flex-wrap gap-2">
                  {message.groundingUrls.map((url, i) => (
                    <a 
                      key={i} 
                      href={url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-[10px] bg-white hover:bg-slate-50 px-3 py-1.5 rounded-full border border-slate-100 text-slate-500 hover:text-blue-600 transition-all flex items-center gap-1.5 shadow-sm"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
                      {new URL(url).hostname}
                    </a>
                  ))}
                </div>
              </div>
            )}

            {message.plan && (
              <div className="mt-6 pt-5 border-t border-slate-100">
                <div className="flex items-center justify-between mb-5">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">Logical Roadmap</div>
                </div>
                <div className="space-y-0">
                  {message.plan.steps.map((step, idx) => (
                    <StepCard 
                      key={step.id} 
                      step={step} 
                      index={idx} 
                      isLast={idx === message.plan!.steps.length - 1} 
                    />
                  ))}
                </div>
                <div className="mt-2 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <p className="text-[10px] font-bold text-slate-400 uppercase mb-1.5 tracking-wider">Strategist Rationale</p>
                  <p className="text-[11px] text-slate-500 italic leading-relaxed">{message.plan.rationale}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatMessage;
