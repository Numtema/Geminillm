
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { AgentRole, FlowStatus, Message, Plan } from './types';
import { callPlannerAgent, callRefinerAgentStream, callSearchAgent } from './services/gemini';
import ChatMessage from './components/ChatMessage';
import AgentAvatar from './components/AgentAvatar';

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [currentFlowStatus, setCurrentFlowStatus] = useState<FlowStatus>(FlowStatus.IDLE);
  const [activeTab, setActiveTab] = useState('chat');
  
  // Sidebar Toggles
  const [leftSidebarOpen, setLeftSidebarOpen] = useState(true);
  const [rightSidebarOpen, setRightSidebarOpen] = useState(true);
  
  // Mobile UI States
  const [isNodeListOpen, setIsNodeListOpen] = useState(false);
  const [isInfoPanelOpen, setIsInfoPanelOpen] = useState(false);
  
  const scrollRef = useRef<HTMLDivElement>(null);

  const addMessage = useCallback((message: Omit<Message, 'id' | 'timestamp'>) => {
    const id = Math.random().toString(36).substr(2, 9);
    setMessages(prev => [...prev, {
      ...message,
      id,
      timestamp: Date.now()
    }]);
    return id;
  }, []);

  const updateMessage = useCallback((id: string, updates: Partial<Message>) => {
    setMessages(prev => prev.map(msg => msg.id === id ? { ...msg, ...updates } : msg));
  }, []);

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || currentFlowStatus !== FlowStatus.IDLE) return;

    const userTask = inputValue;
    setInputValue('');
    addMessage({ role: AgentRole.USER, content: userTask });

    try {
      setCurrentFlowStatus(FlowStatus.VALIDATING);
      const validateMsgId = addMessage({ role: AgentRole.HOST, content: '', status: FlowStatus.VALIDATING });
      await new Promise(r => setTimeout(r, 1200));
      
      setCurrentFlowStatus(FlowStatus.SEARCHING);
      updateMessage(validateMsgId, { status: FlowStatus.SEARCHING });
      const searchResult = await callSearchAgent(userTask);
      addMessage({ 
        role: AgentRole.SEARCHER, 
        content: `Knowledge node identified context: ${searchResult.text.substring(0, 100)}...`,
        groundingUrls: searchResult.urls
      });

      setCurrentFlowStatus(FlowStatus.PLANNING);
      updateMessage(validateMsgId, { status: FlowStatus.PLANNING });
      const plan = await callPlannerAgent(userTask, searchResult.text);
      addMessage({ 
        role: AgentRole.PLANNER, 
        content: `Strategist node finalized a ${plan.steps.length}-point execution roadmap.`,
        plan: plan 
      });

      setCurrentFlowStatus(FlowStatus.REFINING);
      updateMessage(validateMsgId, { status: FlowStatus.REFINING });
      const streamMsgId = addMessage({ role: AgentRole.REFINER, content: '', isStreaming: true });
      
      await callRefinerAgentStream(userTask, plan, searchResult.text, (text) => {
        updateMessage(streamMsgId, { content: text });
      });
      
      updateMessage(streamMsgId, { isStreaming: false });

      setCurrentFlowStatus(FlowStatus.COMPLETED);
      updateMessage(validateMsgId, { status: FlowStatus.COMPLETED });
      
      addMessage({ 
        role: AgentRole.HOST, 
        content: 'Flow orchestrated successfully. Resources released.' 
      });

      setTimeout(() => {
        setCurrentFlowStatus(FlowStatus.IDLE);
      }, 3000);

    } catch (error: any) {
      console.error(error);
      setCurrentFlowStatus(FlowStatus.FAILED);
      addMessage({ role: AgentRole.HOST, content: `Error encountered: ${error.message || 'Node failure'}`, status: FlowStatus.FAILED });
      setTimeout(() => setCurrentFlowStatus(FlowStatus.IDLE), 5000);
    }
  };

  return (
    <div className="flex bg-[#f3f4f9] h-screen w-full items-center justify-center relative overflow-hidden">
      {/* Mobile Overlays */}
      {(isNodeListOpen || isInfoPanelOpen) && (
        <div 
          className="fixed inset-0 bg-black/10 backdrop-blur-sm z-40 lg:hidden transition-opacity duration-300"
          onClick={() => { setIsNodeListOpen(false); setIsInfoPanelOpen(false); }}
        />
      )}

      <div className="dashboard-container flex w-full max-w-[1600px] bg-white h-full lg:h-[calc(100vh-40px)] shadow-2xl transition-all duration-500 overflow-hidden relative">
        
        {/* FAR LEFT NAVIGATION - FIXED SLIM */}
        <div className="hidden sm:flex w-[72px] border-r border-slate-100 flex-col items-center py-8 gap-10 bg-white shrink-0">
           <div className="w-10 h-10 bg-blue-600 rounded-[12px] flex items-center justify-center text-white shadow-lg shadow-blue-100">
             <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/></svg>
           </div>
           
           <nav className="flex flex-col gap-5">
              {['chat', 'calendar', 'settings'].map(icon => (
                <button 
                  key={icon}
                  onClick={() => setActiveTab(icon)}
                  className={`p-2.5 rounded-xl transition-all ${activeTab === icon ? 'bg-blue-50 text-blue-600' : 'text-slate-300 hover:text-slate-400'}`}
                >
                  <div className="w-6 h-6 flex items-center justify-center">
                    {icon === 'chat' && <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>}
                    {icon === 'calendar' && <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/></svg>}
                    {icon === 'settings' && <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>}
                  </div>
                </button>
              ))}
           </nav>
        </div>

        {/* MID LEFT PANEL (Node List) - COLLAPSIBLE */}
        <div className={`
          fixed lg:static inset-y-0 left-0 z-50 lg:z-auto
          ${leftSidebarOpen ? 'w-[300px]' : 'w-0'} bg-white border-r border-slate-100 flex flex-col shrink-0
          transition-all duration-300 transform overflow-hidden
          ${isNodeListOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}>
           <div className="p-8 flex flex-col gap-6 w-[300px]">
              <div className="flex justify-between items-center">
                 <h2 className="text-xl font-extrabold text-slate-800 tracking-tight">System Nodes</h2>
                 <button className="lg:hidden p-2 text-slate-300 hover:text-slate-400" onClick={() => setIsNodeListOpen(false)}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                 </button>
              </div>
              
              <div className="relative">
                 <input 
                   type="text" 
                   placeholder="Search..." 
                   className="w-full bg-slate-50 border-none rounded-2xl py-2.5 px-10 text-sm text-slate-600 focus:ring-1 focus:ring-blue-100"
                 />
                 <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
              </div>
           </div>

           <div className="flex-1 overflow-y-auto custom-scrollbar px-4 w-[300px]">
              <div className="space-y-1">
                 {[
                   { name: 'ResearchNode', role: AgentRole.SEARCHER, status: 'Active' },
                   { name: 'PlannerNode', role: AgentRole.PLANNER, status: 'Online' },
                   { name: 'RefinerNode', role: AgentRole.REFINER, status: 'Ready' }
                 ].map(node => (
                   <div key={node.name} className="p-3 rounded-2xl hover:bg-slate-50 transition-all cursor-pointer group flex items-center gap-3">
                      <AgentAvatar role={node.role} size="sm" />
                      <div className="flex-1">
                         <h4 className="text-sm font-bold text-slate-700">{node.name}</h4>
                         <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">{node.status}</p>
                      </div>
                   </div>
                 ))}
              </div>
           </div>
        </div>

        {/* CENTER CHAT AREA */}
        <div className="flex-1 flex flex-col bg-white overflow-hidden relative">
           <header className="h-[72px] border-b border-slate-100 flex items-center justify-between px-4 sm:px-8 shrink-0">
              <div className="flex items-center gap-2">
                 <button 
                   className="p-2 rounded-xl hover:bg-slate-50 text-slate-400 transition-colors"
                   onClick={() => setLeftSidebarOpen(!leftSidebarOpen)}
                   title="Toggle Side List"
                 >
                   <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/></svg>
                 </button>
                 
                 <div className="ml-2">
                    <h3 className="text-sm font-bold text-slate-800">Global Orchestra Host</h3>
                    <p className="text-[10px] text-blue-500 font-bold uppercase tracking-wider">Node cluster active</p>
                 </div>
              </div>

              <div className="flex items-center gap-2">
                 <button className="p-2 rounded-xl hover:bg-slate-50 text-slate-300 hover:text-slate-500 transition-all" onClick={() => setMessages([])} title="Reset">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></svg>
                 </button>
                 <button 
                   className="p-2 rounded-xl hover:bg-slate-50 text-slate-400 transition-colors"
                   onClick={() => setRightSidebarOpen(!rightSidebarOpen)}
                   title="Toggle Info"
                 >
                   <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M15 3v18"/></svg>
                 </button>
              </div>
           </header>

           <div ref={scrollRef} className="flex-1 overflow-y-auto custom-scrollbar px-4 sm:px-12 py-8 bg-[#fcfdfe]">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center animate-in fade-in duration-700">
                   <div className="w-20 h-20 bg-white rounded-[28px] flex items-center justify-center shadow-xl border border-slate-50 mb-8">
                      <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#6366f1" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/></svg>
                   </div>
                   <h2 className="text-2xl font-extrabold text-slate-800 tracking-tighter mb-4">Initialize Orchestration</h2>
                   <p className="text-slate-400 text-sm max-w-[280px] mx-auto leading-relaxed mb-8">Ready for technical multi-agent processing.</p>
                   <div className="flex flex-wrap justify-center gap-2">
                      {['Build SaaS Plan', 'Security Audit', 'AI Roadmap'].map(t => (
                        <button key={t} onClick={() => setInputValue(t)} className="px-4 py-2 bg-white rounded-xl border border-slate-100 text-xs font-bold text-slate-500 hover:border-blue-400 hover:text-blue-500 transition-all shadow-sm">{t}</button>
                      ))}
                   </div>
                </div>
              ) : (
                messages.map(msg => <ChatMessage key={msg.id} message={msg} />)
              )}
           </div>

           <footer className="p-6 sm:p-10 border-t border-slate-100 bg-white">
              <form onSubmit={handleSubmit} className="max-w-4xl mx-auto relative flex items-center gap-2 sm:gap-4 bg-slate-50 rounded-[20px] sm:rounded-[24px] p-2 border border-slate-100 focus-within:border-blue-200 transition-all">
                 <input 
                   type="text" 
                   value={inputValue}
                   onChange={(e) => setInputValue(e.target.value)}
                   disabled={currentFlowStatus !== FlowStatus.IDLE}
                   placeholder={currentFlowStatus === FlowStatus.IDLE ? "Message the system nodes..." : "Agents processing..."}
                   className="flex-1 bg-transparent border-none focus:ring-0 px-4 sm:px-6 py-3 sm:py-4 text-sm font-medium text-slate-700 placeholder-slate-300"
                 />
                 <button 
                   type="submit" 
                   disabled={!inputValue.trim() || currentFlowStatus !== FlowStatus.IDLE}
                   className={`h-11 sm:h-14 px-5 sm:px-8 rounded-xl sm:rounded-2xl font-bold text-xs sm:text-sm transition-all flex items-center gap-2 shadow-lg shadow-blue-100 ${!inputValue.trim() || currentFlowStatus !== FlowStatus.IDLE ? 'bg-slate-200 text-slate-400' : 'bg-blue-600 text-white hover:bg-blue-500 active:scale-95'}`}
                 >
                    {currentFlowStatus !== FlowStatus.IDLE && <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />}
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="sm:w-5 sm:h-5"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>
                 </button>
              </form>
           </footer>
        </div>

        {/* RIGHT INFO PANEL - COLLAPSIBLE */}
        <div className={`
          fixed lg:static inset-y-0 right-0 z-50 lg:z-auto
          ${rightSidebarOpen ? 'w-[320px]' : 'w-0'} bg-white border-l border-slate-100 flex flex-col p-0 shrink-0
          transition-all duration-300 transform overflow-hidden
          ${isInfoPanelOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'}
        `}>
           <div className="p-8 w-[320px] flex flex-col h-full overflow-y-auto custom-scrollbar">
              <div className="flex justify-between items-center mb-10">
                 <h3 className="text-lg font-extrabold text-slate-800 tracking-tight">System Info</h3>
                 <button className="lg:hidden text-slate-300 hover:text-slate-400" onClick={() => setIsInfoPanelOpen(false)}>
                   <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                 </button>
              </div>

              <div className="flex flex-col items-center text-center mb-10">
                 <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center mb-6 shadow-xl shadow-indigo-50">
                    <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#6366f1" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/></svg>
                 </div>
                 <h4 className="text-base font-extrabold text-slate-800 flex items-center gap-2">Host Orchestrator <svg className="text-blue-500" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10Zm5.146-13.854-5.646 5.647-2.646-2.647a.5.5 0 1 0-.708.708l3 3a.5.5 0 0 0 .708 0l6-6a.5.5 0 0 0-.708-.708Z"/></svg></h4>
                 <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Version 4.2 Stable</p>
              </div>

              <div className="space-y-8">
                 <section>
                    <h5 className="text-[10px] font-bold text-slate-300 uppercase tracking-widest mb-5">Cluster Nodes</h5>
                    <div className="space-y-4">
                       {[
                         { name: 'William Saliba', role: AgentRole.SEARCHER, status: 'Online' },
                         { name: 'Jonathan Enciso', role: AgentRole.PLANNER, status: 'Active' },
                         { name: 'Azzahri Alpiana', role: AgentRole.REFINER, status: 'Ready' }
                       ].map(member => (
                         <div key={member.name} className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                               <AgentAvatar role={member.role} size="sm" />
                               <div>
                                  <p className="text-xs font-bold text-slate-700">{member.name}</p>
                                  <p className="text-[10px] text-slate-400 uppercase font-bold">{member.status}</p>
                               </div>
                            </div>
                         </div>
                       ))}
                    </div>
                 </section>

                 <section>
                    <h5 className="text-[10px] font-bold text-slate-300 uppercase tracking-widest mb-5">System Engine</h5>
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-center gap-4">
                       <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-blue-500 shadow-sm">
                          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v10"/><path d="M18.4 6.6a9 9 0 1 1-12.77.04"/></svg>
                       </div>
                       <div>
                          <p className="text-xs font-bold text-slate-700">gemini-3-pro</p>
                          <p className="text-[10px] text-slate-400 font-bold uppercase">Stable Cluster</p>
                       </div>
                    </div>
                 </section>
              </div>
           </div>
        </div>

      </div>
    </div>
  );
};

export default App;
