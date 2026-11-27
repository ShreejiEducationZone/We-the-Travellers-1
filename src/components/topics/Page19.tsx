import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Eye, Info, Lightbulb, Play, RotateCcw, X } from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { useDoubleTapHandler } from '../../hooks/useTapNavigation';
import { Mascot3D } from '../mascot/Mascot3D';
import { MascotMood } from '../mascot/mascotTypes';

type Page19Stage = 'intro' | 'play' | 'complete';
type PileKey = 'A' | 'B';
type FirstPlayer = 'you' | 'sezy';

const BOARD_WIDTH = 1040;
const BOARD_HEIGHT = 590;

const PILE_SIZE_OPTIONS = [1, 2, 3, 7] as const;

// Smooth stone pebble widths from top (smallest) to bottom (widest)
const getStoneWidth = (indexFromBottom: number, totalStart: number) => {
  const ratio = indexFromBottom / Math.max(1, totalStart);
  return Math.round(156 - ratio * 56); // 156px base -> ~100px top
};

interface AutoStep {
  pile: PileKey;
  count: number;
  who: 'Sanju' | 'Mira';
  note: string;
}

const buildAutoScript = (size: number): AutoStep[] => {
  if (size === 1) {
    return [
      { pile: 'A', count: 1, who: 'Sanju', note: 'Sanju takes 1 from Pile A.' },
      { pile: 'B', count: 1, who: 'Mira', note: 'Mira mirrors: takes 1 from Pile B and WINS!' },
    ];
  }
  if (size === 2) {
    return [
      { pile: 'A', count: 1, who: 'Sanju', note: 'Sanju takes 1 from Pile A.' },
      { pile: 'B', count: 1, who: 'Mira', note: 'Mira mirrors: takes 1 from Pile B (1 & 1).' },
      { pile: 'A', count: 1, who: 'Sanju', note: 'Sanju takes the last 1 from Pile A.' },
      { pile: 'B', count: 1, who: 'Mira', note: 'Mira takes the last 1 from Pile B and WINS!' },
    ];
  }
  if (size === 3) {
    return [
      { pile: 'A', count: 2, who: 'Sanju', note: 'Sanju takes 2 from Pile A.' },
      { pile: 'B', count: 2, who: 'Mira', note: 'Mira mirrors: takes 2 from Pile B (1 & 1).' },
      { pile: 'B', count: 1, who: 'Sanju', note: 'Sanju takes 1 from Pile B.' },
      { pile: 'A', count: 1, who: 'Mira', note: 'Mira takes the last pebble from Pile A and WINS!' },
    ];
  }
  // size === 7
  return [
    { pile: 'A', count: 3, who: 'Sanju', note: 'Sanju takes 3 from Pile A (leaves 4 & 7).' },
    { pile: 'B', count: 3, who: 'Mira', note: 'Mira mirrors: takes 3 from Pile B (4 & 4 equal!).' },
    { pile: 'B', count: 2, who: 'Sanju', note: 'Sanju takes 2 from Pile B (leaves 4 & 2).' },
    { pile: 'A', count: 2, who: 'Mira', note: 'Mira mirrors: takes 2 from Pile A (2 & 2 equal!).' },
    { pile: 'A', count: 2, who: 'Sanju', note: 'Sanju empties Pile A (takes 2).' },
    { pile: 'B', count: 2, who: 'Mira', note: 'Mira empties Pile B (takes last 2) and WINS!' },
  ];
};

export const Page19: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [stage, setStage] = useState<Page19Stage>('intro');
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [boardScale, setBoardScale] = useState<number>(1);

  const [pileSize, setPileSize] = useState<number>(7);
  const [firstPlayer, setFirstPlayer] = useState<FirstPlayer>('sezy');

  const [piles, setPiles] = useState<{ A: number; B: number }>({ A: 7, B: 7 });
  const [isYourTurn, setIsYourTurn] = useState<boolean>(false);
  const [winner, setWinner] = useState<'you' | 'sezy' | 'mira' | null>(null);
  const [statusMsg, setStatusMsg] = useState<string>('Sezy goes first...');

  const [hoverPick, setHoverPick] = useState<{ pile: PileKey; count: number } | null>(null);
  const [showClue, setShowClue] = useState<boolean>(false);
  const [showAnswer, setShowAnswer] = useState<boolean>(false);
  const [showInfo, setShowInfo] = useState<boolean>(false);
  const [isAutoMode, setIsAutoMode] = useState<boolean>(false);

  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      clearTimers();
      stopTimer();
      setMascotVisible(true);
    };
  }, [setMascotVisible, stopTimer, clearTimers]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const updateScale = () => {
      const rect = el.getBoundingClientRect();
      const padX = rect.width < 520 ? 12 : 24;
      const padY = rect.height < 420 ? 10 : 18;
      const availW = Math.max(200, rect.width - padX);
      const availH = Math.max(160, rect.height - padY);
      setBoardScale(Math.min(availW / BOARD_WIDTH, availH / BOARD_HEIGHT, 1.15));
    };

    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    window.addEventListener('resize', updateScale);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateScale);
    };
  }, [stage]);

  useEffect(() => {
    if (revealAnswers && stage === 'play') {
      setShowClue(false);
      setShowAnswer(true);
    }
  }, [revealAnswers, stage]);

  const startRound = useCallback(
    (nextSize: number, nextFirst: FirstPlayer) => {
      clearTimers();
      setIsAutoMode(false);
      setWinner(null);
      setHoverPick(null);
      setPiles({ A: nextSize, B: nextSize });
      const youStart = nextFirst === 'you';
      setIsYourTurn(youStart);
      setStatusMsg(
        youStart
          ? 'Your turn! Tap any stone to pick it and all stones above it.'
          : 'Sezy goes first...'
      );
    },
    [clearTimers]
  );

  // Sezy AI Turn
  useEffect(() => {
    if (stage !== 'play' || isAutoMode || isYourTurn || winner !== null) return;
    if (piles.A === 0 && piles.B === 0) return;

    const tid = window.setTimeout(() => {
      let takePile: PileKey = 'A';
      let takeCount = 1;

      if (piles.A !== piles.B) {
        // Winning strategy: equalize both piles!
        if (piles.A > piles.B) {
          takePile = 'A';
          takeCount = piles.A - piles.B;
        } else {
          takePile = 'B';
          takeCount = piles.B - piles.A;
        }
      } else {
        // Piles are equal — pick 1..min(3, count) randomly
        takePile = Math.random() < 0.5 ? 'A' : 'B';
        const avail = piles[takePile];
        const maxPick = avail === 1 ? 1 : Math.min(3, avail);
        takeCount = Math.floor(Math.random() * maxPick) + 1;
      }

      const next = {
        ...piles,
        [takePile]: piles[takePile] - takeCount,
      };
      setPiles(next);

      if (next.A === 0 && next.B === 0) {
        setWinner('sezy');
        setStatusMsg(`Sezy took the last ${takeCount} from Pile ${takePile} and won!`);
        const winT = window.setTimeout(() => setStage('complete'), 950);
        timersRef.current.push(winT);
      } else {
        setIsYourTurn(true);
        setStatusMsg(`Sezy took ${takeCount} from Pile ${takePile}. Your turn!`);
      }
    }, 850);

    timersRef.current.push(tid);
    return () => window.clearTimeout(tid);
  }, [stage, isAutoMode, isYourTurn, winner, piles]);

  const handlePlayerPick = (pile: PileKey, count: number) => {
    if (!isYourTurn || isAutoMode || winner !== null || count <= 0 || piles[pile] < count) return;

    setHoverPick(null);
    const next = {
      ...piles,
      [pile]: piles[pile] - count,
    };
    setPiles(next);

    if (next.A === 0 && next.B === 0) {
      setWinner('you');
      setStatusMsg(`You took the last ${count} from Pile ${pile} and WON!`);
      markCompleted('page-19');
      const winT = window.setTimeout(() => setStage('complete'), 850);
      timersRef.current.push(winT);
    } else {
      setIsYourTurn(false);
      setStatusMsg(`You took ${count} from Pile ${pile}. Sezy is thinking...`);
    }
  };

  // Slow Auto Mode demonstrating Sanju vs Mira Mirror Strategy
  const handleToggleAuto = () => {
    if (isAutoMode) {
      startRound(pileSize, firstPlayer);
      return;
    }

    clearTimers();
    setShowAnswer(false);
    setShowClue(false);
    setWinner(null);
    setHoverPick(null);
    setIsAutoMode(true);
    setIsYourTurn(false);

    let simPiles = { A: pileSize, B: pileSize };
    setPiles({ ...simPiles });
    setStatusMsg('Auto Demo: Watch how Mira (2nd player) always wins!');

    const script = buildAutoScript(pileSize);
    script.forEach((step, idx) => {
      const t = window.setTimeout(() => {
        simPiles = {
          ...simPiles,
          [step.pile]: Math.max(0, simPiles[step.pile] - step.count),
        };
        setPiles({ ...simPiles });
        setStatusMsg(step.note);

        if (idx === script.length - 1) {
          setWinner('mira');
          setIsAutoMode(false);
          markCompleted('page-19');
          const endT = window.setTimeout(() => setStage('complete'), 1100);
          timersRef.current.push(endT);
        }
      }, (idx + 1) * 1650);

      timersRef.current.push(t);
    });
  };

  const dynamicClue = (() => {
    if (piles.A !== piles.B) {
      const larger: PileKey = piles.A > piles.B ? 'A' : 'B';
      const diff = Math.abs(piles.A - piles.B);
      return `Make both piles equal! Take ${diff} pebble${diff > 1 ? 's' : ''} from Pile ${larger} so both piles have ${Math.min(
        piles.A,
        piles.B
      )}.`;
    }
    return 'Both piles are equal right now! Whoever goes SECOND can mirror every move on the other pile and always win.';
  })();

  const mascotMood: MascotMood =
    winner === 'you' || winner === 'mira'
      ? 'dance'
      : winner === 'sezy'
      ? 'happy'
      : isYourTurn
      ? 'curious'
      : 'happy';

  const renderPile = (key: PileKey, count: number) => {
    const canInteract = isYourTurn && !isAutoMode && winner === null && count > 0;
    // Render array from bottom (0) to top (count - 1)
    const stones = Array.from({ length: count }, (_, idx) => idx);

    return (
      <div className="flex flex-col items-center justify-end h-full">
        {/* Stacked Pebbles Area */}
        <div className="flex-1 w-full flex flex-col-reverse items-center justify-start pb-3 relative">
          <AnimatePresence initial={false}>
            {stones.map((idxFromBottom) => {
              const pickCount = count - idxFromBottom; // tapping stone i picks i..top
              const isHighlighted =
                canInteract &&
                hoverPick?.pile === key &&
                pickCount <= hoverPick.count;
              const widthPx = getStoneWidth(idxFromBottom, Math.max(pileSize, count));

              return (
                <motion.button
                  key={`${key}-stone-${idxFromBottom}`}
                  type="button"
                  layout
                  initial={{ opacity: 0, y: -14, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -24, scale: 0.75 }}
                  transition={{ duration: 0.22 }}
                  disabled={!canInteract}
                  onMouseEnter={() => {
                    if (canInteract) setHoverPick({ pile: key, count: pickCount });
                  }}
                  onMouseLeave={() => {
                    if (hoverPick?.pile === key) setHoverPick(null);
                  }}
                  onClick={() => handlePlayerPick(key, pickCount)}
                  style={{ width: widthPx }}
                  className={`h-8 -mt-1.5 rounded-full border-2 transition-all relative flex items-center justify-center ${
                    isHighlighted
                      ? 'bg-amber-200 border-amber-500 -translate-y-1 shadow-sm cursor-pointer z-10'
                      : canInteract
                      ? 'bg-gradient-to-b from-stone-300 via-stone-400 to-stone-500 border-stone-700 hover:border-amber-500 cursor-pointer shadow-xs'
                      : 'bg-gradient-to-b from-stone-300 via-stone-400 to-stone-500 border-stone-700 cursor-default shadow-xs'
                  }`}
                >
                  {/* Subtle stone highlight sheen */}
                  <div className="w-[62%] h-1.5 rounded-full bg-white/35 -mt-2 pointer-events-none" />

                  {/* Live Hover Count Badge on the hovered stone */}
                  {canInteract &&
                    hoverPick?.pile === key &&
                    hoverPick.count === pickCount && (
                      <span className="absolute -right-16 px-2 py-0.5 rounded-full bg-blue-600 text-white text-[11px] font-bold shadow-xs whitespace-nowrap pointer-events-none">
                        Pick {pickCount}
                      </span>
                    )}
                </motion.button>
              );
            })}
          </AnimatePresence>

          {count === 0 && (
            <div className="text-xs font-semibold text-slate-400 pb-6">Empty Pile</div>
          )}
        </div>

        {/* Pile Pedestal Label */}
        <div className="w-44 py-2 px-4 rounded-2xl bg-white border border-slate-200 shadow-xs text-center shrink-0">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Pile {key}
          </div>
          <div className="text-lg font-extrabold text-slate-900 tabular-nums">
            {count} pebble{count === 1 ? '' : 's'}
          </div>
        </div>
      </div>
    );
  };

  const handleRootTap = useDoubleTapHandler(
    () => {
      if (stage === 'intro') {
        setStage('play');
      } else if (stage === 'complete') {
        nextTopic();
      }
    },
    () => {
      if (stage === 'complete') {
        setStage('play');
      } else if (stage === 'play') {
        clearTimers();
        setStage('intro');
      } else if (stage === 'intro') {
        prevTopic();
      }
    }
  );

  return (
    <div
      ref={viewportRef}
      onClick={handleRootTap}
      className={`w-full h-full flex flex-col items-center justify-center relative select-none overflow-hidden px-4 ${
        stage === 'intro' ? 'cursor-pointer' : ''
      }`}
    >
      <AnimatePresence mode="wait">
        {/* STAGE 1: INTRO */}
        {stage === 'intro' && (
          <motion.div
            key="p19-intro"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28 }}
            className="w-full max-w-2xl mx-auto flex flex-col items-center justify-center text-center px-4"
          >
            <div className="mb-4">
              <Mascot3D mood="wave" width={144} height={152} />
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold text-slate-900 tracking-tight leading-tight mb-3 text-balance">
              Let&apos;s Play <span className="text-blue-600">Pile of Pebbles</span>!
            </h1>

            <p className="text-base sm:text-lg text-slate-600 max-w-xl mb-7">
              Two equal piles of pebbles. Pick as many as you want from ONE pile — whoever picks
              the last pebble wins!
            </p>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setStage('play');
              }}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-base transition-colors cursor-pointer shadow-sm"
            >
              <Play size={17} />
              <span>Let&apos;s Play</span>
            </button>
          </motion.div>
        )}

        {/* STAGE 2: PLAY ARENA */}
        {stage === 'play' && (
          <motion.div
            key="p19-play"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            className="relative z-10 overflow-visible shrink-0"
            style={{
              width: BOARD_WIDTH * boardScale,
              height: BOARD_HEIGHT * boardScale,
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: BOARD_WIDTH,
                height: BOARD_HEIGHT,
                transform: `scale(${boardScale})`,
                transformOrigin: 'top left',
              }}
              className="absolute top-0 left-0 flex flex-col justify-between px-4 py-3 cursor-default"
            >
              {/* TOP CONTROLS HUD */}
              <div className="flex items-center justify-between gap-4 shrink-0 z-30">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="flex items-center gap-1.5">
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-50 border border-blue-200 text-blue-700">
                      Pile of Pebbles
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setShowInfo(true);
                        setShowClue(false);
                        setShowAnswer(false);
                      }}
                      title="How to Play"
                      aria-label="How to Play"
                      className="w-7 h-7 rounded-full bg-white hover:bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
                    >
                      <Info size={14} />
                    </button>
                  </div>

                  {/* Pile Size Selector (1, 2, 3, 7 per NCERT hint) */}
                  <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl p-1">
                    <span className="text-[11px] font-semibold text-slate-400 px-1.5">
                      Pebbles:
                    </span>
                    {PILE_SIZE_OPTIONS.map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => {
                          setPileSize(sz);
                          startRound(sz, firstPlayer);
                        }}
                        className={`px-2.5 py-0.5 rounded-lg text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                          pileSize === sz
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>

                  {/* Who Goes First Toggle */}
                  <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl p-1">
                    <button
                      type="button"
                      onClick={() => {
                        setFirstPlayer('you');
                        startRound(pileSize, 'you');
                      }}
                      className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        firstPlayer === 'you'
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      You 1st
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFirstPlayer('sezy');
                        startRound(pileSize, 'sezy');
                      }}
                      className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        firstPlayer === 'sezy'
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      Sezy 1st
                    </button>
                  </div>
                </div>

                {/* Right Controls: Clue + Auto + Answer + Reset */}
                <div className="flex items-center gap-2 relative shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setShowClue((v) => !v);
                      setShowAnswer(false);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      showClue
                        ? 'bg-amber-100 border-amber-300 text-amber-900'
                        : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    <Lightbulb size={13} className="text-amber-500" />
                    <span>Clue</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleAuto}
                    title={isAutoMode ? 'Stop Auto Demo' : 'Watch Winning Strategy Auto Demo'}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      isAutoMode
                        ? 'bg-blue-600 border-blue-700 text-white'
                        : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    <Play size={12} className={isAutoMode ? 'fill-white' : 'text-blue-600'} />
                    <span>{isAutoMode ? 'Stop' : 'Auto'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowAnswer((v) => !v);
                      setShowClue(false);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      showAnswer
                        ? 'bg-emerald-100 border-emerald-300 text-emerald-900'
                        : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    <Eye size={13} className="text-emerald-600" />
                    <span>Answer</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => startRound(pileSize, firstPlayer)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
                  >
                    <RotateCcw size={13} />
                    <span>Reset</span>
                  </button>

                  <AnimatePresence>
                    {showClue && (
                      <motion.div
                        key="p19-clue"
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        className="absolute top-10 right-0 z-40 w-[370px] p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 text-xs font-medium shadow-lg text-left"
                      >
                        <strong className="block font-bold mb-1">Strategy Hint:</strong>
                        {dynamicClue}
                      </motion.div>
                    )}

                    {showAnswer && (
                      <motion.div
                        key="p19-ans"
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        className="absolute top-10 right-0 z-40 w-[390px] p-3.5 rounded-2xl bg-white border border-emerald-200 text-slate-800 text-xs font-medium shadow-lg text-left"
                      >
                        <strong className="block font-bold text-emerald-800 mb-1">
                          Winning Mirror Strategy:
                        </strong>
                        Always play <strong>second</strong> (let the other player go first)! Whatever
                        number of pebbles they pick from one pile, pick the{' '}
                        <strong>exact same number</strong> from the <strong>other pile</strong>.
                        Both piles stay equal, so you will always take the last pebble!
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* MAIN PEBBLE ARENA */}
              <div className="flex-1 rounded-3xl bg-white/85 border border-slate-200 shadow-xs px-8 py-5 grid grid-cols-[1fr_260px_1fr] gap-6 items-center my-2">
                {renderPile('A', piles.A)}

                {/* CENTER: SEZY COACH + TURN STATUS */}
                <div className="flex flex-col items-center justify-center text-center">
                  <Mascot3D mood={mascotMood} width={118} height={126} />

                  <div
                    className={`mt-3 px-4 py-2.5 rounded-2xl border text-xs sm:text-sm font-semibold leading-snug ${
                      winner === 'you' || winner === 'mira'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : winner === 'sezy'
                        ? 'bg-amber-50 border-amber-200 text-amber-900'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    {statusMsg}
                  </div>
                </div>

                {renderPile('B', piles.B)}
              </div>

              {/* BOTTOM RULE REMINDER */}
              <div className="text-center text-xs font-medium text-slate-500 shrink-0">
                Rule: Pick any number of stones from <strong>one</strong> pile at a time. The
                player who picks the <strong>last pebble</strong> wins!
              </div>
            </div>
          </motion.div>
        )}

        {/* STAGE 3: GAME OVER + STRATEGY RECAP */}
        {stage === 'complete' && (
          <motion.div
            key="p19-complete"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28 }}
            className="w-full max-w-xl mx-auto flex flex-col items-center justify-center text-center px-4"
          >
            <div className="mb-3">
              <Mascot3D
                mood={winner === 'you' || winner === 'mira' ? 'dance' : 'happy'}
                width={140}
                height={148}
              />
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold text-slate-900 tracking-tight leading-tight mb-3">
              {winner === 'you' ? (
                <>
                  You <span className="text-emerald-600">Won</span>!
                </>
              ) : winner === 'mira' ? (
                <>
                  Mira <span className="text-emerald-600">Won</span> with Mirror Strategy!
                </>
              ) : (
                <>
                  Sezy <span className="text-amber-600">Won</span> This Round!
                </>
              )}
            </h1>

            <p className="text-sm sm:text-base text-slate-600 mb-6 max-w-md">
              {winner === 'sezy'
                ? 'Sezy copied your moves on the opposite pile! Try clicking "Sezy 1st" and copying Sezy instead — you will win every time!'
                : 'Secret unlocked: When both piles are equal, play second and copy every move on the opposite pile to always take the last pebble!'}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3">
              {winner === 'sezy' && (
                <button
                  type="button"
                  onClick={() => {
                    setFirstPlayer('sezy');
                    startRound(pileSize, 'sezy');
                    setStage('play');
                  }}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors cursor-pointer"
                >
                  <Play size={15} />
                  <span>Try Going 2nd (Sezy 1st)</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  startRound(pileSize, firstPlayer);
                  setStage('play');
                }}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 hover:border-slate-300 font-semibold text-sm transition-colors cursor-pointer shadow-xs"
              >
                <RotateCcw size={15} />
                <span>Play Again</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HOW TO PLAY POPUP MODAL (ROOT-LEVEL SO FULL VIEWPORT BACKDROP WORKS AT ANY SCALE) */}
      <AnimatePresence>
        {showInfo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowInfo(false)}
            className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 8 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-2xl p-6 text-left"
            >
              <div className="flex items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center">
                    <Info size={16} />
                  </div>
                  <h2 className="text-lg font-bold text-slate-900">
                    How to Play Pile of Pebbles
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowInfo(false)}
                  className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-3 text-sm text-slate-700 mb-5">
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                  <strong className="text-slate-900 block mb-0.5">1. Two Equal Piles</strong>
                  Both <strong>Pile A</strong> and <strong>Pile B</strong> start with the same
                  number of pebbles (7 each, or try 1, 2, or 3).
                </div>

                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                  <strong className="text-slate-900 block mb-0.5">2. Pick Stones on Your Turn</strong>
                  Hover or tap any stone in <strong>ONE</strong> pile — that stone and all stones
                  stacked above it will be picked!
                </div>

                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200/80 text-emerald-950">
                  <strong className="block mb-0.5">3. Pick the Last Pebble to Win!</strong>
                  Whoever takes the very last stone wins the round. Try switching{' '}
                  <strong>Sezy 1st</strong> and watching the <strong>Auto</strong> demo!
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowInfo(false)}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                Got it, Let&apos;s Play!
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
