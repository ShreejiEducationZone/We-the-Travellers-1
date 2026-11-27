import React from 'react';
import { useAppContext } from '../../context/AppContext';
import { roadmap } from '../../data/roadmap';
import { BookOpen } from 'lucide-react';

export const Sidebar: React.FC = () => {
  const { currentTopicId, completedTopics, setCurrentTopic } = useAppContext();

  return (
    <aside className="w-full md:w-14 h-12 md:h-screen flex-shrink-0 border-t md:border-t-0 md:border-r border-blue-100/60 flex flex-row md:flex-col items-center bg-white/70 backdrop-blur-xl z-30 order-last md:order-first">
      <div className="hidden md:flex flex-col items-center justify-center pt-3 pb-2 w-full flex-shrink-0 border-b border-gray-100/60">
        <div className="w-8 h-8 rounded-lg flex-shrink-0 flex items-center justify-center text-blue-600">
          <BookOpen size={18} strokeWidth={2.25} />
        </div>
      </div>
      
      <div className="flex-1 w-full flex flex-row md:flex-col items-center md:py-3 px-2.5 md:px-0 gap-2 md:gap-2.5 overflow-x-auto md:overflow-x-hidden md:overflow-y-auto custom-scrollbar relative">
      {roadmap.map((topic, index) => {
        const isActive = currentTopicId === topic.id;
        const isCompleted = completedTopics.includes(topic.id);
        const num = index + 1;

        return (
          <button
            key={topic.id}
            onClick={() => setCurrentTopic(topic.id)}
            title={topic.title}
            className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold transition-colors flex-shrink-0 cursor-pointer ${
              isActive
                ? 'bg-[#2563eb] text-white'
                : isCompleted
                ? 'bg-green-100 text-green-700 border border-green-200 hover:bg-green-200/70'
                : 'bg-white text-gray-500 border border-gray-200/80 hover:bg-gray-50 hover:text-gray-800 hover:border-gray-300'
            }`}
          >
            {num}
          </button>
        );
      })}
      </div>
    </aside>
  );
};
