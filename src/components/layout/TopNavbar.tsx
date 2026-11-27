import React, { useState } from 'react';
import { useAppContext } from '../../context/AppContext';
import { roadmap } from '../../data/roadmap';
import { 
  ChevronLeft, 
  ChevronRight, 
  Eye, 
  MousePointer2, 
  Info, 
  Expand,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const TopNavbar: React.FC = () => {
  const { 
    revealAnswers, 
    isPointerMode, 
    toggleRevealAnswers,
    togglePointerMode,
    nextTopic,
    prevTopic,
    currentTopicId,
    setCurrentTopic
  } = useAppContext();

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const handleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => {
        console.log(`Error attempting to enable fullscreen: ${err.message}`);
      });
    } else {
      document.exitFullscreen();
    }
  };

  return (
    <>
      <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-xl border-b border-blue-100/60 px-3 sm:px-4 py-1.5 flex items-center justify-between flex-shrink-0 min-h-[44px]">
        <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-[13px] font-medium whitespace-nowrap overflow-x-auto no-scrollbar flex-1">
          <span className="text-blue-500 hover:text-blue-600 cursor-pointer transition-colors">NCERT</span>
          <span className="w-1 h-1 rounded-full bg-gray-300 flex-shrink-0"></span>
          <span className="text-gray-500 hover:text-gray-700 cursor-pointer transition-colors">Class 5</span>
          <span className="w-1 h-1 rounded-full bg-gray-300 flex-shrink-0"></span>
          <span className="text-gray-400 truncate">Ch 1 We the Travellers — I</span>
        </div>

        <div className="flex items-center gap-0.5 sm:gap-1 bg-gray-50 p-0.5 rounded-full border border-gray-200/70 flex-shrink-0 mx-1.5">
          <ControlButton 
            icon={<Eye size={14} />} 
            active={revealAnswers}
            onClick={toggleRevealAnswers}
            label={revealAnswers ? 'Hide Answers' : 'Reveal Answers'}
          />
          <div className="w-px h-4 bg-gray-200 mx-0.5 hidden sm:block"></div>
          <ControlButton 
            icon={<MousePointer2 size={14} />} 
            active={isPointerMode}
            onClick={togglePointerMode}
            label="Pointer"
          />
          <ControlButton 
            icon={<Info size={14} />} 
            active={isDrawerOpen}
            onClick={() => setIsDrawerOpen(true)}
            label="Index"
          />
        </div>

        <div className="flex items-center gap-1.5 ml-1.5 flex-shrink-0">
          <div className="flex items-center gap-0.5 bg-gray-50 rounded-full border border-gray-200/70 p-0.5">
             <button onClick={prevTopic} className="p-1.5 rounded-full text-gray-500 hover:bg-white hover:text-gray-800 transition-colors cursor-pointer" title="Previous"><ChevronLeft size={14} /></button>
             <button onClick={nextTopic} className="p-1.5 rounded-full text-gray-500 hover:bg-white hover:text-gray-800 transition-colors cursor-pointer" title="Next"><ChevronRight size={14} /></button>
             <div className="w-px h-3.5 bg-gray-200 mx-0.5"></div>
             <button onClick={handleFullscreen} className="p-1.5 rounded-full text-gray-500 hover:bg-white hover:text-gray-800 transition-colors cursor-pointer" title="Fullscreen"><Expand size={14} /></button>
          </div>
        </div>
      </header>

      {/* Index Drawer */}
      <AnimatePresence>
        {isDrawerOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDrawerOpen(false)}
              className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 h-full w-72 bg-white shadow-2xl z-50 flex flex-col"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
                <h2 className="text-base font-bold text-gray-900 font-outfit">Index</h2>
                <button
                  onClick={() => setIsDrawerOpen(false)}
                  className="p-1.5 rounded-full text-gray-500 hover:bg-gray-100 transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-3 space-y-1.5 custom-scrollbar">
                {roadmap.map((topic) => {
                  const isActive = currentTopicId === topic.id;
                  return (
                    <button
                      key={topic.id}
                      onClick={() => {
                        setCurrentTopic(topic.id);
                        setIsDrawerOpen(false);
                      }}
                      className={`w-full flex items-start text-left px-3 py-2.5 rounded-xl transition-colors cursor-pointer ${
                        topic.isSubpage ? 'ml-5 w-[calc(100%-1.25rem)] text-xs border-l-2 border-transparent' : 'text-sm font-semibold'
                      } ${
                        isActive 
                          ? 'bg-blue-50 border-blue-200 text-blue-700' 
                          : 'bg-transparent hover:bg-gray-50 hover:border-gray-200 text-gray-700'
                      }`}
                    >
                      <span className={`leading-tight ${isActive ? 'text-blue-700 font-semibold' : (topic.isSubpage ? 'text-gray-600' : 'text-gray-800')}`}>
                        {!topic.isSubpage && <span className="mr-1.5">•</span>}
                        {topic.title}
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

const ControlButton: React.FC<{ icon: React.ReactNode, active: boolean, onClick: () => void, label: string }> = ({ icon, active, onClick, label }) => (
  <button
    onClick={onClick}
    title={label}
    className={`p-1.5 rounded-full transition-colors cursor-pointer ${
      active ? 'bg-white shadow-xs text-blue-600 ring-1 ring-gray-200' : 'text-gray-500 hover:bg-white/60 hover:text-gray-900'
    }`}
  >
    {icon}
  </button>
);

