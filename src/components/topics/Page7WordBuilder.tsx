import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  GripHorizontal,
  Lightbulb,
  RotateCcw,
  Undo2,
  X,
  XCircle,
} from 'lucide-react';
import { Mascot3D } from '../mascot/Mascot3D';
import { MascotMood } from '../mascot/mascotTypes';

interface WordBuilderChallenge {
  id: number;
  numberFormatted: string;
  wordName: string;
  clue: string;
}

export const WORD_BUILDER_CHALLENGES: WordBuilderChallenge[] = [
  {
    id: 1,
    numberFormatted: '345',
    wordName: 'Three hundred forty-five',
    clue: '3 in Hundreds, 4 in Tens (Forty), 5 in Ones (Five).',
  },
  {
    id: 2,
    numberFormatted: '708',
    wordName: 'Seven hundred eight',
    clue: '7 in Hundreds, 0 in Tens, 8 in Ones — skip Tens!',
  },
  {
    id: 3,
    numberFormatted: '2,460',
    wordName: 'Two thousand four hundred sixty',
    clue: '2 before the comma (Two thousand), then 460 (Four hundred sixty).',
  },
  {
    id: 4,
    numberFormatted: '7,209',
    wordName: 'Seven thousand two hundred nine',
    clue: '7 thousand, 2 hundred, 0 tens, and 9.',
  },
  {
    id: 5,
    numberFormatted: '10,005',
    wordName: 'Ten thousand five',
    clue: '10 before the comma (Ten thousand), then 005 (just Five).',
  },
  {
    id: 6,
    numberFormatted: '10,450',
    wordName: 'Ten thousand four hundred fifty',
    clue: '10 before the comma (Ten thousand), then 450 (Four hundred fifty).',
  },
  {
    id: 7,
    numberFormatted: '18,012',
    wordName: 'Eighteen thousand twelve',
    clue: '18 before the comma (Eighteen thousand), 0 hundreds, then Twelve.',
  },
  {
    id: 8,
    numberFormatted: '24,630',
    wordName: 'Twenty-four thousand six hundred thirty',
    clue: '24 before the comma (Twenty Four Thousand), then Six Hundred Thirty.',
  },
  {
    id: 9,
    numberFormatted: '50,809',
    wordName: 'Fifty thousand eight hundred nine',
    clue: '50 before the comma (Fifty thousand), then Eight Hundred Nine.',
  },
  {
    id: 10,
    numberFormatted: '87,419',
    wordName: 'Eighty-seven thousand four hundred nineteen',
    clue: '87 before the comma (Eighty Seven Thousand), then Four Hundred Nineteen.',
  },
];

const TRAY_GROUPS: Array<{
  title: string;
  chipClass: string;
  hoverClass: string;
  words: string[];
}> = [
  {
    title: 'Ones (1–9)',
    chipClass: 'bg-sky-50 border-sky-200 text-sky-900',
    hoverClass: 'hover:bg-sky-100 hover:border-sky-400',
    words: ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'],
  },
  {
    title: 'Teens (11–19)',
    chipClass: 'bg-indigo-50 border-indigo-200 text-indigo-900',
    hoverClass: 'hover:bg-indigo-100 hover:border-indigo-400',
    words: [
      'Eleven',
      'Twelve',
      'Thirteen',
      'Fourteen',
      'Fifteen',
      'Sixteen',
      'Seventeen',
      'Eighteen',
      'Nineteen',
    ],
  },
  {
    title: 'Tens (10–90)',
    chipClass: 'bg-amber-50 border-amber-200 text-amber-950',
    hoverClass: 'hover:bg-amber-100 hover:border-amber-400',
    words: ['Ten', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'],
  },
  {
    title: 'Place Words',
    chipClass: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    hoverClass: 'hover:bg-emerald-100 hover:border-emerald-400',
    words: ['Hundred', 'Thousand', 'Ten Thousand'],
  },
];

const normalizeWords = (s: string) =>
  s.toLowerCase().replace(/-/g, ' ').replace(/\s+/g, ' ').trim();

interface ActiveDrag {
  word: string;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  hasMoved: boolean;
}

interface Page7WordBuilderProps {
  idx: number;
  onSelectChallenge: (targetIdx: number) => void;
  boardWidth: number;
  boardHeight: number;
  boardScale: number;
  revealAnswers: boolean;
  onCompleteAll: () => void;
  onBackToTrains: () => void;
}

export const Page7WordBuilder: React.FC<Page7WordBuilderProps> = ({
  idx,
  onSelectChallenge,
  boardWidth,
  boardHeight,
  boardScale,
  revealAnswers,
  onCompleteAll,
  onBackToTrains,
}) => {
  const [completedIds, setCompletedIds] = useState<number[]>([]);
  const [placedWords, setPlacedWords] = useState<string[]>([]);
  const [status, setStatus] = useState<'idle' | 'wrong' | 'correct'>('idle');
  const [showClue, setShowClue] = useState<boolean>(false);
  const [showAnswer, setShowAnswer] = useState<boolean>(false);
  const [shakeZone, setShakeZone] = useState<boolean>(false);

  const [activeDrag, setActiveDrag] = useState<ActiveDrag | null>(null);
  const [isHoveringDrop, setIsHoveringDrop] = useState<boolean>(false);

  const dropZoneRef = useRef<HTMLDivElement | null>(null);
  const shakeTimerRef = useRef<number | null>(null);

  const currentChallenge = WORD_BUILDER_CHALLENGES[idx];

  useEffect(() => {
    setPlacedWords([]);
    setStatus('idle');
    setShowClue(false);
    setShowAnswer(false);
    setShakeZone(false);
  }, [idx]);

  useEffect(() => {
    return () => {
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!revealAnswers) return;
    setShowClue(false);
    setShowAnswer(true);
  }, [revealAnswers, idx]);

  const jumpToChallenge = useCallback(
    (targetIdx: number) => {
      onSelectChallenge(targetIdx);
    },
    [onSelectChallenge]
  );

  const addWord = useCallback(
    (word: string) => {
      if (status === 'correct') return;
      if (placedWords.length >= 10) return;
      setPlacedWords((prev) => [...prev, word]);
      if (status === 'wrong') setStatus('idle');
    },
    [status, placedWords.length]
  );

  const removeWordAt = (pos: number) => {
    if (status === 'correct') return;
    setPlacedWords((prev) => prev.filter((_, i) => i !== pos));
    if (status === 'wrong') setStatus('idle');
  };

  const handleUndo = () => {
    if (status === 'correct' || placedWords.length === 0) return;
    setPlacedWords((prev) => prev.slice(0, -1));
    if (status === 'wrong') setStatus('idle');
  };

  const handleRetry = () => {
    setPlacedWords([]);
    setStatus('idle');
    setShakeZone(false);
  };

  const handleCheck = () => {
    if (status === 'correct' || placedWords.length === 0) return;
    const built = normalizeWords(placedWords.join(' '));
    const expected = normalizeWords(currentChallenge.wordName);

    if (built === expected) {
      setStatus('correct');
      setCompletedIds((prev) =>
        prev.includes(currentChallenge.id) ? prev : [...prev, currentChallenge.id]
      );
    } else {
      setStatus('wrong');
      setShakeZone(true);
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = window.setTimeout(() => setShakeZone(false), 380);
    }
  };

  const handleNext = () => {
    if (idx < WORD_BUILDER_CHALLENGES.length - 1) {
      jumpToChallenge(idx + 1);
    } else {
      onCompleteAll();
    }
  };

  // Pointer drag-and-drop + tap support
  const isPointInsideDropZone = (clientX: number, clientY: number) => {
    const el = dropZoneRef.current;
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    return (
      clientX >= rect.left &&
      clientX <= rect.right &&
      clientY >= rect.top &&
      clientY <= rect.bottom
    );
  };

  useEffect(() => {
    if (!activeDrag) return;

    const handleMove = (e: PointerEvent) => {
      const dx = e.clientX - activeDrag.startX;
      const dy = e.clientY - activeDrag.startY;
      const hasMoved = activeDrag.hasMoved || Math.hypot(dx, dy) > 6;

      setActiveDrag((prev) =>
        prev
          ? {
              ...prev,
              currentX: e.clientX,
              currentY: e.clientY,
              hasMoved,
            }
          : null
      );

      if (hasMoved) {
        setIsHoveringDrop(isPointInsideDropZone(e.clientX, e.clientY));
      }
    };

    const handleUp = (e: PointerEvent) => {
      if (!activeDrag.hasMoved) {
        // Simple tap adds the word directly
        addWord(activeDrag.word);
      } else if (isPointInsideDropZone(e.clientX, e.clientY)) {
        addWord(activeDrag.word);
      }
      setActiveDrag(null);
      setIsHoveringDrop(false);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [activeDrag, addWord]);

  const startDrag = (e: React.PointerEvent, word: string) => {
    if (status === 'correct') return;
    e.stopPropagation();
    e.preventDefault();
    setActiveDrag({
      word,
      startX: e.clientX,
      startY: e.clientY,
      currentX: e.clientX,
      currentY: e.clientY,
      hasMoved: false,
    });
  };

  const builtPreview = placedWords.join(' ');
  const sezyMood: MascotMood =
    status === 'correct'
      ? 'dance'
      : status === 'wrong'
      ? 'sad'
      : placedWords.length > 0
      ? 'happy'
      : 'curious';

  return (
    <>
      <motion.div
        key="word-builder-stage"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        className="relative z-10 overflow-visible shrink-0"
        style={{
          width: boardWidth * boardScale,
          height: boardHeight * boardScale,
        }}
      >
        <div
          style={{
            width: boardWidth,
            height: boardHeight,
            transform: `scale(${boardScale})`,
            transformOrigin: 'top left',
          }}
          className="absolute top-0 left-0 flex flex-col justify-between px-6 py-3"
        >
          {/* TOP HUD */}
          <div className="flex items-start justify-between gap-4 shrink-0">
            <div>
              <div className="flex items-center gap-2.5 mb-0.5">
                <span className="text-sm font-semibold text-blue-700">
                  Word Builder · Challenge {idx + 1} of {WORD_BUILDER_CHALLENGES.length}
                </span>
                <div onClick={(e) => e.stopPropagation()} className="flex items-center gap-1 cursor-default">
                  {WORD_BUILDER_CHALLENGES.map((c, cIdx) => {
                    const isDone = completedIds.includes(c.id);
                    const isCurrent = cIdx === idx;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => jumpToChallenge(cIdx)}
                        className={`w-5 h-5 rounded-md text-[11px] font-semibold tabular-nums transition-colors cursor-pointer ${
                          isCurrent
                            ? 'bg-blue-600 text-white'
                            : isDone
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-white/85 hover:bg-white text-slate-600 border border-sky-200'
                        }`}
                      >
                        {c.id}
                      </button>
                    );
                  })}
                </div>
              </div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight leading-tight">
                Drag words from the tray to write the number in words
              </h1>
            </div>

            <div onClick={(e) => e.stopPropagation()} className="flex items-center gap-2 shrink-0 pt-0.5 cursor-default">
              <button
                type="button"
                onClick={onBackToTrains}
                className="px-3 py-2 rounded-xl bg-white/90 hover:bg-white border border-sky-200 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Trains Game
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowClue((p) => {
                    const next = !p;
                    if (next) setShowAnswer(false);
                    return next;
                  });
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                  showClue
                    ? 'bg-amber-50 border-amber-300 text-amber-900'
                    : 'bg-white/90 hover:bg-white border-sky-200 text-slate-700'
                }`}
              >
                <Lightbulb size={14} />
                <span>{showClue ? 'Hide Clue' : 'Clue'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAnswer((p) => {
                    const next = !p;
                    if (next) setShowClue(false);
                    return next;
                  });
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                  showAnswer
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                    : 'bg-white/90 hover:bg-white border-sky-200 text-slate-700'
                }`}
              >
                <Eye size={14} />
                <span>{showAnswer ? 'Hide Answer' : 'Answer'}</span>
              </button>
            </div>
          </div>

          {/* Clue / Answer Banner */}
          <AnimatePresence>
            {(showClue || showAnswer) && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                onClick={(e) => e.stopPropagation()}
                className={`px-4 py-1.5 rounded-xl border text-xs font-semibold text-center shrink-0 cursor-default ${
                  showAnswer
                    ? 'bg-emerald-50/95 border-emerald-300 text-emerald-900'
                    : 'bg-amber-50/95 border-amber-300 text-amber-950'
                }`}
              >
                {showAnswer ? `Answer: ${currentChallenge.wordName}` : `Clue: ${currentChallenge.clue}`}
              </motion.div>
            )}
          </AnimatePresence>

          {/* MAIN TWO-SIDE ARENA: LEFT = WORD TRAY, RIGHT = NUMBER DISPLAY + DROP ZONE */}
          <div className="flex-1 grid grid-cols-[1.12fr_0.98fr] gap-4 min-h-0 my-1.5">
            {/* LEFT SIDE: WORD TRAY (Ones, Teens, Tens, Place Words) */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white/95 border border-sky-200/90 rounded-2xl p-3.5 flex flex-col justify-between gap-2 overflow-hidden shadow-xs cursor-default"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-1.5 shrink-0">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <GripHorizontal size={14} />
                  Word Tray (Drag or Tap)
                </span>
                <span className="text-[11px] font-medium text-slate-400">
                  Ones · Teens · Tens · Place Words
                </span>
              </div>

              <div className="flex-1 flex flex-col justify-between gap-2 min-h-0">
                {TRAY_GROUPS.map((group) => (
                  <div key={group.title} className="flex flex-col gap-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {group.title}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {group.words.map((word) => (
                        <div
                          key={word}
                          onPointerDown={(e) => startDrag(e, word)}
                          style={{ touchAction: 'none' }}
                          className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold select-none transition-colors ${group.chipClass} ${
                            status === 'correct'
                              ? 'opacity-50 cursor-default'
                              : `${group.hoverClass} cursor-grab active:cursor-grabbing`
                          }`}
                        >
                          {word}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* RIGHT SIDE: TARGET NUMBER DISPLAY + DROP ZONE + CHECK/NEXT/RETRY */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white/95 border border-sky-200/90 rounded-2xl p-4 flex flex-col justify-between gap-3 overflow-hidden shadow-xs cursor-default"
            >
              {/* Target Number Header */}
              <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 shrink-0">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                    Number to Write in Words
                  </span>
                  <div className="text-4xl font-extrabold text-blue-600 tabular-nums tracking-tight leading-none mt-1">
                    {currentChallenge.numberFormatted}
                  </div>
                </div>
                <Mascot3D mood={sezyMood} width={64} height={68} />
              </div>

              {/* Drop Zone */}
              <motion.div
                ref={dropZoneRef}
                animate={shakeZone ? { x: [0, -7, 7, -5, 5, 0] } : { x: 0 }}
                transition={{ duration: 0.34 }}
                className={`flex-1 min-h-0 rounded-2xl border-2 border-dashed p-3 flex flex-col justify-between transition-colors ${
                  status === 'correct'
                    ? 'bg-emerald-50/70 border-emerald-500'
                    : status === 'wrong'
                    ? 'bg-rose-50/60 border-rose-400'
                    : isHoveringDrop
                    ? 'bg-blue-50/80 border-blue-500'
                    : 'bg-slate-50/60 border-slate-300'
                }`}
              >
                {placedWords.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-400 px-4">
                    <p className="text-sm font-semibold">
                      Drop words here (or tap them in the tray)
                    </p>
                    <p className="text-xs mt-1">
                      Build the full word name for {currentChallenge.numberFormatted}
                    </p>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-wrap content-start gap-2 overflow-y-auto py-1">
                    {placedWords.map((word, pos) => (
                      <motion.button
                        key={`${pos}-${word}`}
                        type="button"
                        disabled={status === 'correct'}
                        initial={{ opacity: 0, scale: 0.85 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.14 }}
                        onClick={() => removeWordAt(pos)}
                        title={status === 'correct' ? undefined : 'Tap to remove'}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 text-sm font-bold transition-colors ${
                          status === 'correct'
                            ? 'bg-white border-emerald-400 text-emerald-800 cursor-default'
                            : status === 'wrong'
                            ? 'bg-white border-rose-300 text-rose-700 hover:bg-rose-50 cursor-pointer'
                            : 'bg-white border-blue-300 text-slate-900 hover:border-rose-300 hover:bg-rose-50 cursor-pointer'
                        }`}
                      >
                        <span>{word}</span>
                        {status !== 'correct' && <X size={13} className="text-slate-400" />}
                      </motion.button>
                    ))}
                  </div>
                )}

                {placedWords.length > 0 && (
                  <div className="pt-2 border-t border-slate-200/70 text-xs font-semibold text-slate-600 truncate">
                    Preview: <span className="text-slate-900">{builtPreview}</span>
                  </div>
                )}
              </motion.div>

              {/* Feedback + Action Buttons */}
              <div className="flex flex-col gap-2 shrink-0">
                <AnimatePresence mode="wait">
                  {status === 'correct' && (
                    <motion.div
                      key="wb-correct"
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      role="status"
                      className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold"
                    >
                      <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                      <span>
                        Correct! {currentChallenge.numberFormatted} = {currentChallenge.wordName}
                      </span>
                    </motion.div>
                  )}

                  {status === 'wrong' && (
                    <motion.div
                      key="wb-wrong"
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      role="alert"
                      className="flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold"
                    >
                      <XCircle size={16} className="text-rose-600 shrink-0" />
                      <span>
                        Not quite! &ldquo;{builtPreview}&rdquo; does not match{' '}
                        {currentChallenge.numberFormatted}. Try again!
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {status !== 'correct' && placedWords.length > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={handleUndo}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                        >
                          <Undo2 size={13} />
                          <span>Undo</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleRetry}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                        >
                          <RotateCcw size={13} />
                          <span>{status === 'wrong' ? 'Retry' : 'Clear'}</span>
                        </button>
                      </>
                    )}
                  </div>

                  {status === 'correct' ? (
                    <button
                      type="button"
                      onClick={handleNext}
                      className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors cursor-pointer ml-auto"
                    >
                      <span>
                        {idx < WORD_BUILDER_CHALLENGES.length - 1 ? 'Next Number' : 'Finish'}
                      </span>
                      <ArrowRight size={15} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={placedWords.length === 0}
                      onClick={handleCheck}
                      className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed ml-auto"
                    >
                      <CheckCircle2 size={15} />
                      <span>Check</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Floating Drag Ghost */}
      {activeDrag && activeDrag.hasMoved && (
        <div
          className="fixed left-0 top-0 pointer-events-none z-50 px-3 py-1.5 rounded-xl bg-blue-600 text-white text-sm font-bold shadow-lg"
          style={{
            transform: `translate(${activeDrag.currentX}px, ${activeDrag.currentY}px) translate(-50%, -50%)`,
          }}
        >
          {activeDrag.word}
        </div>
      )}
    </>
  );
};
