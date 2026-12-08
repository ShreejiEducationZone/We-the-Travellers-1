import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { useDoubleTapHandler } from '../../hooks/useTapNavigation';
import { Mascot3D } from '../mascot/Mascot3D';
import { Bus, Car, Train, Plane } from 'lucide-react';

export const Page1: React.FC = () => {
  const { setMascotVisible, stopTimer, setMascot } = useMascot();
  const { nextTopic } = useAppContext();

  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 768
  );
  const [heroReact, setHeroReact] = useState(false);
  const [step, setStep] = useState<'welcome' | 'q1' | 'q2' | 'story' | 'story2' | 'story3' | 'bridge'>('welcome');
  const [displayedText, setDisplayedText] = useState('');
  const heroReactRef = useRef<number | null>(null);

  const storySlides: Record<'story' | 'story2' | 'story3', { image: string; alt: string; text: string }> = {
    story: {
      image: `${import.meta.env.BASE_URL}images/image 1.jpg`,
      alt: 'Ancient travel on foot and animals',
      text: 'Thousands of years ago, people travelled long distances on foot or used animals to travel from one place to another.',
    },
    story2: {
      image: `${import.meta.env.BASE_URL}images/invented.png`,
      alt: 'Evolution of vehicles over time',
      text: 'As time passed, new vehicles were invented — from carts and bicycles to cars and trains.',
    },
    story3: {
      image: `${import.meta.env.BASE_URL}images/image 3.jpg`,
      alt: 'Vehicles on roads today',
      text: 'Do you know how many vehicles are currently in your state? Can you count them all?',
    },
  };

  useEffect(() => {
    const checkSize = () => setIsMobile(window.innerWidth < 768);
    checkSize();
    window.addEventListener('resize', checkSize);
    return () => window.removeEventListener('resize', checkSize);
  }, []);

  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      if (heroReactRef.current) window.clearTimeout(heroReactRef.current);
      stopTimer();
      setMascotVisible(true);
    };
  }, [setMascotVisible, stopTimer]);

  // Typing animation effect when step is a story slide
  useEffect(() => {
    if (step === 'story' || step === 'story2' || step === 'story3') {
      const targetText = storySlides[step].text;
      setDisplayedText('');
      let index = 0;
      const timer = window.setInterval(() => {
        if (index < targetText.length) {
          setDisplayedText(targetText.slice(0, index + 1));
          index++;
        } else {
          window.clearInterval(timer);
        }
      }, 35);
      return () => window.clearInterval(timer);
    }
  }, [step]);

  const triggerHeroTap = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (heroReactRef.current) window.clearTimeout(heroReactRef.current);
    setHeroReact(true);
    heroReactRef.current = window.setTimeout(() => {
      setHeroReact(false);
    }, 1700);

    setStep('q1');
    setMascot('happy', "When was the last time you went on a long trip?");
  };

  const handleAnswerQ1 = () => {
    setStep('q2');
    setMascot('curious', "How did you travel?");
  };

  const handleSelectVehicle = () => {
    setStep('story');
    setMascot('wave', "Let's look back at how humans travelled thousands of years ago!");
  };

  const vehicles = [
    { id: 'bus', name: 'Bus', icon: <Bus size={36} className="text-blue-600" /> },
    { id: 'car', name: 'Car', icon: <Car size={36} className="text-emerald-600" /> },
    { id: 'train', name: 'Train', icon: <Train size={36} className="text-amber-600" /> },
    { id: 'plane', name: 'Plane', icon: <Plane size={36} className="text-violet-600" /> },
  ];

  const isStoryStep = step === 'story' || step === 'story2' || step === 'story3';

  const handleForwardTap = () => {
    if (step === 'welcome') {
      setStep('q1');
    } else if (step === 'story') {
      setStep('story2');
      setMascot('happy', 'As time passed, new vehicles were invented!');
    } else if (step === 'story2') {
      setStep('story3');
      setMascot('thinking', 'Do you know how many vehicles are currently in your state? Can you count them all?');
    } else if (step === 'story3') {
      setStep('bridge');
      setMascot('happy', "Yes, we can! Let's learn how to read and write large numbers.");
    } else if (step === 'bridge') {
      nextTopic();
    }
  };

  const handleBackTap = () => {
    if (step === 'bridge') {
      setStep('story3');
      setMascot('thinking', 'Do you know how many vehicles are currently in your state? Can you count them all?');
    } else if (step === 'story3') {
      setStep('story2');
      setMascot('happy', 'As time passed, new vehicles were invented!');
    } else if (step === 'story2') {
      setStep('story');
    } else if (step === 'story') {
      setStep('q2');
    } else if (step === 'q2') {
      setStep('q1');
    } else if (step === 'q1') {
      setStep('welcome');
    }
  };

  const handleRootTap = useDoubleTapHandler(handleForwardTap, handleBackTap);

  return (
    <div 
      onClick={handleRootTap}
      className={`absolute inset-0 overflow-hidden bg-transparent flex flex-col select-none ${
        isStoryStep
          ? 'p-0 cursor-pointer'
          : 'p-6 sm:p-10 md:p-12 cursor-pointer items-center justify-center text-center'
      }`}
    >
      {/* Fullscreen Background Image for Story Steps */}
      <AnimatePresence mode="wait">
        {isStoryStep && (
          <motion.div
            key={step}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="absolute inset-0 w-full h-full z-0 overflow-hidden"
          >
            <img 
              src={storySlides[step].image} 
              alt={storySlides[step].alt} 
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/50 to-transparent" />
            
            <div className="absolute bottom-10 left-6 right-6 sm:left-12 sm:right-12 z-10 text-center max-w-4xl mx-auto">
              <p className="text-white text-lg sm:text-2xl md:text-3xl font-semibold leading-relaxed tracking-wide drop-shadow-lg font-sans">
                {displayedText}
                <span className="inline-block w-2.5 h-6 bg-blue-500 ml-1 animate-pulse align-middle" />
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="w-full max-w-4xl mx-auto flex flex-col items-center justify-center relative z-10">
        <AnimatePresence mode="wait">
          {step === 'welcome' && (
            <motion.div
              key="intro"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.28 }}
              className="flex flex-col md:flex-row items-center justify-center gap-6 md:gap-12"
            >
              <div className="shrink-0">
                <Mascot3D
                  mood={heroReact ? 'dance' : 'wave'}
                  width={isMobile ? 200 : 280}
                  height={isMobile ? 210 : 292}
                  onClick={triggerHeroTap}
                />
              </div>

              <div className="max-w-xl text-center md:text-left">
                <p className="text-base sm:text-xl font-medium text-indigo-600 mb-3">
                  Hello friends!
                </p>
                <h1 className="text-4xl sm:text-6xl font-bold text-gray-900 tracking-tight leading-tight">
                  I am <span className="text-violet-600">Sezy</span>, and let&apos;s learn{' '}
                  <span className="text-blue-600">Read and Write Numbers</span>
                </h1>
              </div>
            </motion.div>
          )}

          {step === 'q1' && (
            <motion.div
              key="q1"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.3 }}
              onClick={(e) => e.stopPropagation()}
              className="flex flex-col items-center justify-center max-w-3xl mx-auto w-full px-4"
            >
              <h2 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-gray-950 tracking-tight mb-10 leading-tight">
                When was the last time you went on a long <span className="text-blue-600">trip</span>
                <motion.span
                  animate={{ color: ['#2563eb', '#000000', '#2563eb', '#000000'] }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                >
                  ?
                </motion.span>
              </h2>

              <div className="flex items-center justify-center gap-6">
                <button
                  onClick={handleAnswerQ1}
                  className="px-10 py-4 rounded-2xl font-bold text-lg bg-white hover:bg-gray-50 text-gray-800 border border-gray-200 shadow-md transition-all cursor-pointer"
                >
                  Yes
                </button>

                <button
                  onClick={handleAnswerQ1}
                  className="px-10 py-4 rounded-2xl font-bold text-lg bg-white hover:bg-gray-50 text-gray-800 border border-gray-200 shadow-md transition-all cursor-pointer"
                >
                  No
                </button>
              </div>
            </motion.div>
          )}

          {step === 'q2' && (
            <motion.div
              key="q2"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.3 }}
              onClick={(e) => e.stopPropagation()}
              className="flex flex-col items-center justify-center max-w-3xl mx-auto w-full px-4"
            >
              <h2 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-gray-950 tracking-tight mb-8 leading-tight">
                How did you <span className="text-blue-600">travel</span>
                <motion.span
                  animate={{ color: ['#2563eb', '#000000', '#2563eb', '#000000'] }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                >
                  ?
                </motion.span>
              </h2>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 w-full">
                {vehicles.map((v) => (
                  <button
                    key={v.id}
                    onClick={handleSelectVehicle}
                    className="flex flex-col items-center justify-center p-6 rounded-2xl border bg-white hover:bg-gray-50 text-gray-800 border-gray-200 transition-all cursor-pointer shadow-md"
                  >
                    <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-3 bg-gray-50 border border-gray-100">
                      {v.icon}
                    </div>
                    <span className="font-bold text-base text-gray-900">{v.name}</span>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {step === 'bridge' && (
            <motion.div
              key="bridge"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              className="max-w-3xl mx-auto text-center px-4 cursor-pointer"
            >
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.1, ease: 'easeOut' }}
                className="text-lg sm:text-2xl font-medium text-indigo-600 mb-4"
              >
                Yes, we can count them!
              </motion.p>
              <motion.h2
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.35, ease: 'easeOut' }}
                className="text-3xl sm:text-5xl md:text-6xl font-bold text-gray-900 tracking-tight leading-tight"
              >
                But first, we need to learn how to{' '}
                <span className="text-blue-600">read and write large numbers</span>.
              </motion.h2>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
