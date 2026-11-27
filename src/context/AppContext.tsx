import React, { createContext, useContext, useState, ReactNode } from 'react';
import { AppState, TopicId } from '../types';
import { roadmap } from '../data/roadmap';

interface AppContextType extends AppState {
  setCurrentTopic: (id: TopicId) => void;
  markCompleted: (id: TopicId) => void;
  toggleTeacherMode: () => void;
  toggleRevealAnswers: () => void;
  togglePointerMode: () => void;
  toggleDrawMode: () => void;
  nextTopic: () => void;
  prevTopic: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentTopicId, setCurrentTopicId] = useState<TopicId>('page-1');
  const [completedTopics, setCompletedTopics] = useState<TopicId[]>([]);
  const [isTeacherMode, setIsTeacherMode] = useState(true);
  const [revealAnswers, setRevealAnswers] = useState(false);
  const [isPointerMode, setIsPointerMode] = useState(false);
  const [isDrawMode, setIsDrawMode] = useState(false);

  const setCurrentTopic = (id: TopicId) => {
    setCurrentTopicId(id);
    setRevealAnswers(false);
  };

  const markCompleted = (id: TopicId) => {
    if (!completedTopics.includes(id)) {
      setCompletedTopics((prev) => [...prev, id]);
    }
  };

  const nextTopic = () => {
    const currentIndex = roadmap.findIndex((t) => t.id === currentTopicId);
    if (currentIndex < roadmap.length - 1) {
      markCompleted(currentTopicId);
      setCurrentTopicId(roadmap[currentIndex + 1].id);
      setRevealAnswers(false);
    }
  };

  const prevTopic = () => {
    const currentIndex = roadmap.findIndex((t) => t.id === currentTopicId);
    if (currentIndex > 0) {
      setCurrentTopicId(roadmap[currentIndex - 1].id);
      setRevealAnswers(false);
    }
  };

  const toggleTeacherMode = () => setIsTeacherMode(!isTeacherMode);
  const toggleRevealAnswers = () => setRevealAnswers(!revealAnswers);
  const togglePointerMode = () => setIsPointerMode(!isPointerMode);
  const toggleDrawMode = () => setIsDrawMode(!isDrawMode);

  return (
    <AppContext.Provider
      value={{
        currentTopicId,
        completedTopics,
        isTeacherMode,
        revealAnswers,
        isPointerMode,
        isDrawMode,
        setCurrentTopic,
        markCompleted,
        toggleTeacherMode,
        toggleRevealAnswers,
        togglePointerMode,
        toggleDrawMode,
        nextTopic,
        prevTopic,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};
