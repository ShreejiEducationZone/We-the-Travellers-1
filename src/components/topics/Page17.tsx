import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronLeft,
  Minus,
  Play,
  Plus,
  RotateCcw,
  School,
  TreeDeciduous,
  XCircle,
} from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { useDoubleTapHandler } from '../../hooks/useTapNavigation';
import { Mascot3D } from '../mascot/Mascot3D';

type Page17Stage = 'intro' | 'book-lab' | 'school-lab' | 'spotter' | 'complete';

interface SpotterItem {
  id: string;
  context: 'Classroom' | 'A Tree' | 'Village / Town / City';
  title: string;
  exampleEstimate: string;
  digitType: '4-digit' | '5-digit';
  explanation: string;
  badgeClass: string;
  icon: React.ReactNode;
}

const SPOTTER_ITEMS: SpotterItem[] = [
  {
    id: 'cls-4',
    context: 'Classroom',
    title: 'Total pages in 30 student notebooks (100 pages each)',
    exampleEstimate: '30 × 100 = 3,000 pages',
    digitType: '4-digit',
    explanation: '3,000 has 4 digits (from 1,000 to 9,999)!',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    icon: <BookOpen size={15} />,
  },
  {
    id: 'cls-5',
    context: 'Classroom',
    title: 'Total words in 20 storybooks (1,000 words each)',
    exampleEstimate: '20 × 1,000 = 20,000 words',
    digitType: '5-digit',
    explanation: '20,000 has 5 digits (10,000 or more)!',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    icon: <BookOpen size={15} />,
  },
  {
    id: 'tree-4',
    context: 'A Tree',
    title: 'Leaves on a small young mango tree',
    exampleEstimate: 'About 3,500 leaves',
    digitType: '4-digit',
    explanation: 'A young tree usually has a few thousand leaves — a 4-digit number!',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: <TreeDeciduous size={15} />,
  },
  {
    id: 'tree-5',
    context: 'A Tree',
    title: 'Leaves on a huge, old banyan tree',
    exampleEstimate: 'About 45,000 leaves',
    digitType: '5-digit',
    explanation: 'A giant spreading tree holds tens of thousands of leaves — a 5-digit number!',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: <TreeDeciduous size={15} />,
  },
  {
    id: 'town-4',
    context: 'Village / Town / City',
    title: 'Number of houses in a village',
    exampleEstimate: 'About 1,200 houses',
    digitType: '4-digit',
    explanation: 'A village typically has around one to a few thousand houses (4-digit)!',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: <Building2 size={15} />,
  },
  {
    id: 'town-5',
    context: 'Village / Town / City',
    title: 'People living in a busy town',
    exampleEstimate: 'About 35,000 people',
    digitType: '5-digit',
    explanation: 'A town holds tens of thousands of people — a 5-digit number!',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: <Building2 size={15} />,
  },
];

const fmt = (n: number) => n.toLocaleString('en-IN');

const digitCountLabel = (n: number) => {
  const len = String(Math.abs(n)).length;
  return `${len}-digit`;
};

export const Page17: React.FC = () => {
  const { setMascot, setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [stage, setStage] = useState<Page17Stage>('intro');

  // Step 1: Book Word Multiplier Lab (default NCERT: 200 pages × 50 words = 10,000)
  const [bookPages, setBookPages] = useState<number>(200);
  const [wordsPerPage, setWordsPerPage] = useState<number>(50);
  const [foundFourDigitBook, setFoundFourDigitBook] = useState<boolean>(false);

  // Step 2: School Estimator ((a) classrooms, (b) students in class, (c) books per student)
  const [classrooms, setClassrooms] = useState<number>(20);
  const [studentsInClass, setStudentsInClass] = useState<number>(35);
  const [booksPerStudent, setBooksPerStudent] = useState<number>(6);

  // Step 3: Real-world 4-digit vs 5-digit Spotter
  const [spotIdx, setSpotIdx] = useState<number>(0);
  const [spotSolved, setSpotSolved] = useState<boolean>(false);
  const [spotWrong, setSpotWrong] = useState<'4-digit' | '5-digit' | null>(null);
  const wrongTimerRef = useRef<number | null>(null);

  const totalBookWords = bookPages * wordsPerPage;
  const bookDigits = String(totalBookWords).length;

  const classBooks = studentsInClass * booksPerStudent;
  const schoolBooks = classBooks * classrooms;
  const classPages = classBooks * 100; // assuming ~100 pages per book

  const currentSpot = SPOTTER_ITEMS[spotIdx];

  useEffect(() => {
    const showCornerMascot = stage === 'book-lab' || stage === 'school-lab' || stage === 'spotter';
    setMascotVisible(showCornerMascot);
    stopTimer();
    if (showCornerMascot) {
      setMascot('curious');
    }
    return () => {
      if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
      stopTimer();
      setMascotVisible(true);
    };
  }, [stage, setMascot, setMascotVisible, stopTimer]);

  // Detect when student discovers a 4-digit book count in Step 1
  useEffect(() => {
    if (stage === 'book-lab' && totalBookWords >= 1000 && totalBookWords <= 9999) {
      setFoundFourDigitBook(true);
      setMascot('happy');
    }
  }, [stage, totalBookWords, setMascot]);

  useEffect(() => {
    if (revealAnswers && stage === 'spotter') {
      setSpotSolved(true);
      setSpotWrong(null);
      setMascot('dance');
    }
  }, [revealAnswers, stage, setMascot]);

  const handleSpotPick = (choice: '4-digit' | '5-digit') => {
    if (spotSolved) return;

    if (choice === currentSpot.digitType) {
      setSpotSolved(true);
      setSpotWrong(null);
      setMascot('dance');
      if (spotIdx === SPOTTER_ITEMS.length - 1) {
        markCompleted('page-17');
      }
    } else {
      setSpotWrong(choice);
      setMascot('sad');
      if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
      wrongTimerRef.current = window.setTimeout(() => {
        setSpotWrong(null);
      }, 1400);
    }
  };

  const handleNextSpot = () => {
    if (spotIdx < SPOTTER_ITEMS.length - 1) {
      setSpotIdx((i) => i + 1);
      setSpotSolved(false);
      setSpotWrong(null);
      setMascot('curious');
    } else {
      markCompleted('page-17');
      setStage('complete');
    }
  };

  const handleResetAll = () => {
    setBookPages(200);
    setWordsPerPage(50);
    setFoundFourDigitBook(false);
    setClassrooms(20);
    setStudentsInClass(35);
    setBooksPerStudent(6);
    setSpotIdx(0);
    setSpotSolved(false);
    setSpotWrong(null);
    setStage('book-lab');
  };

  const handleRootTap = useDoubleTapHandler(
    () => {
      if (stage === 'intro') {
        setStage('book-lab');
      } else if (stage === 'spotter' && spotSolved) {
        handleNextSpot();
      } else if (stage === 'complete') {
        nextTopic();
      }
    },
    () => {
      if (stage === 'complete') {
        setStage('spotter');
      } else if (stage === 'spotter') {
        if (spotIdx > 0) {
          setSpotIdx((i) => i - 1);
          setSpotSolved(false);
          setSpotWrong(null);
          setMascot('curious');
        } else {
          setStage('school-lab');
        }
      } else if (stage === 'school-lab') {
        setStage('book-lab');
      } else if (stage === 'book-lab') {
        setStage('intro');
      } else if (stage === 'intro') {
        prevTopic();
      }
    }
  );

  return (
    <div
      onClick={handleRootTap}
      className="w-full h-full flex flex-col items-center justify-center relative select-none overflow-y-auto px-5 sm:px-8 py-6"
    >
      <AnimatePresence mode="wait">
        {/* INTRO */}
        {stage === 'intro' && (
          <motion.div
            key="p17-intro"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="w-full max-w-2xl mx-auto flex flex-col items-center justify-center text-center px-4"
          >
            <div className="mb-4">
              <Mascot3D mood="wave" width={132} height={140} />
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold text-slate-900 tracking-tight leading-tight mb-3 text-balance">
              Finding <span className="text-blue-600">Large Numbers</span> Around Us
            </h1>

            <p className="text-base sm:text-lg text-slate-600 max-w-xl mb-7">
              Where do 4-digit and 5-digit numbers hide in books, classrooms, trees, and towns?
              Let&apos;s explore and build them!
            </p>

            <button
              type="button"
              onClick={() => setStage('book-lab')}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-base transition-colors cursor-pointer shadow-sm"
            >
              <Play size={17} />
              <span>Let&apos;s Explore</span>
            </button>
          </motion.div>
        )}

        {/* STEP 1: BOOK MULTIPLIER LAB */}
        {stage === 'book-lab' && (
          <motion.div
            key="p17-book-lab"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="w-full max-w-3xl mx-auto flex flex-col items-center text-center"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold mb-3">
              <BookOpen size={14} />
              <span>Part 1 of 3 · Inside a Book</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mb-2 text-balance">
              A book has around <span className="text-blue-600 tabular-nums whitespace-nowrap">{bookPages} pages</span>,
              with about <span className="text-indigo-600 tabular-nums whitespace-nowrap">{wordsPerPage} words</span> on
              each page.
            </h1>

            <p className="text-sm text-slate-500 mb-6">
              Slide or tap + / − to see how a 5-digit number becomes a 4-digit number!
            </p>

            {/* Interactive Book Card */}
            <div className="w-full bg-white rounded-3xl border border-slate-200 shadow-xs p-5 sm:p-6 mb-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
                {/* Pages control */}
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 flex flex-col items-center">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Pages in Book
                  </span>
                  <div className="flex items-center gap-4 my-1">
                    <button
                      type="button"
                      onClick={() => setBookPages((p) => Math.max(20, p - 20))}
                      className="w-9 h-9 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                    >
                      <Minus size={16} />
                    </button>
                    <span className="text-3xl font-extrabold text-blue-600 tabular-nums w-20">
                      {bookPages}
                    </span>
                    <button
                      type="button"
                      onClick={() => setBookPages((p) => Math.min(300, p + 20))}
                      className="w-9 h-9 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={300}
                    step={10}
                    value={bookPages}
                    onChange={(e) => setBookPages(Number(e.target.value))}
                    className="w-full mt-2 accent-blue-600 cursor-pointer"
                  />
                </div>

                {/* Words per page control */}
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 flex flex-col items-center">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Words per Page
                  </span>
                  <div className="flex items-center gap-4 my-1">
                    <button
                      type="button"
                      onClick={() => setWordsPerPage((w) => Math.max(10, w - 10))}
                      className="w-9 h-9 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                    >
                      <Minus size={16} />
                    </button>
                    <span className="text-3xl font-extrabold text-indigo-600 tabular-nums w-20">
                      {wordsPerPage}
                    </span>
                    <button
                      type="button"
                      onClick={() => setWordsPerPage((w) => Math.min(100, w + 10))}
                      className="w-9 h-9 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    step={5}
                    value={wordsPerPage}
                    onChange={(e) => setWordsPerPage(Number(e.target.value))}
                    className="w-full mt-2 accent-indigo-600 cursor-pointer"
                  />
                </div>
              </div>

              {/* Live Result Display */}
              <div
                className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 transition-colors ${
                  bookDigits === 5
                    ? 'bg-indigo-50/70 border-indigo-200'
                    : bookDigits === 4
                    ? 'bg-emerald-50/80 border-emerald-200'
                    : 'bg-amber-50/80 border-amber-200'
                }`}
              >
                <div className="text-base sm:text-xl font-bold text-slate-900 tabular-nums">
                  {bookPages} × {wordsPerPage} ={' '}
                  <span
                    className={
                      bookDigits === 5
                        ? 'text-indigo-700'
                        : bookDigits === 4
                        ? 'text-emerald-700'
                        : 'text-amber-700'
                    }
                  >
                    {fmt(totalBookWords)} words
                  </span>
                </div>

                <span
                  className={`px-3 py-1 rounded-full text-xs font-extrabold border ${
                    bookDigits === 5
                      ? 'bg-indigo-100 text-indigo-800 border-indigo-300'
                      : bookDigits === 4
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                      : 'bg-amber-100 text-amber-800 border-amber-300'
                  }`}
                >
                  {digitCountLabel(totalBookWords)} number
                </span>
              </div>
            </div>

            {/* Mini Discovery Prompt */}
            <div className="w-full flex flex-wrap items-center justify-between gap-3 px-1">
              <p className="text-xs sm:text-sm font-medium text-slate-600 text-left">
                {foundFourDigitBook ? (
                  <span className="text-emerald-700 font-semibold">
                    Nice! You saw how smaller chapters or fewer pages give a 4-digit word count!
                  </span>
                ) : (
                  'Try reducing pages (e.g. 100 pages) to make a 4-digit count!'
                )}
              </p>

              <button
                type="button"
                onClick={() => setStage('school-lab')}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer shrink-0"
              >
                <span>Next: Our School</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </motion.div>
        )}

        {/* STEP 2: OUR SCHOOL ESTIMATOR ((a), (b), (c)) */}
        {stage === 'school-lab' && (
          <motion.div
            key="p17-school-lab"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="w-full max-w-3xl mx-auto flex flex-col items-center text-center"
          >
            <div className="flex items-center gap-2 mb-3">
              <button
                type="button"
                onClick={() => setStage('book-lab')}
                className="p-1.5 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <ChevronLeft size={15} />
              </button>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                <School size={14} />
                <span>Part 2 of 3 · Try This With Our School</span>
              </div>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mb-2">
              Set your own school numbers &amp; watch them grow!
            </h1>
            <p className="text-sm text-slate-500 mb-5">
              Fill in (a), (b), and (c) using + / − to see 3-digit, 4-digit &amp; 5-digit totals.
            </p>

            {/* 3 NCERT Fill-in-the-blank Rows */}
            <div className="w-full bg-white rounded-3xl border border-slate-200 shadow-xs p-5 flex flex-col gap-3 mb-5 text-left">
              {/* (a) */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200">
                <span className="text-sm sm:text-base font-semibold text-slate-800">
                  <strong className="text-blue-600">(a)</strong> Our school has{' '}
                  <strong className="text-blue-700 tabular-nums">{classrooms}</strong> classrooms.
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setClassrooms((c) => Math.max(5, c - 1))}
                    className="w-8 h-8 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-10 text-center font-extrabold text-slate-900 tabular-nums">
                    {classrooms}
                  </span>
                  <button
                    type="button"
                    onClick={() => setClassrooms((c) => Math.min(60, c + 1))}
                    className="w-8 h-8 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>

              {/* (b) */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200">
                <span className="text-sm sm:text-base font-semibold text-slate-800">
                  <strong className="text-indigo-600">(b)</strong> There are{' '}
                  <strong className="text-indigo-700 tabular-nums">{studentsInClass}</strong>{' '}
                  students in my class.
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setStudentsInClass((s) => Math.max(10, s - 1))}
                    className="w-8 h-8 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-10 text-center font-extrabold text-slate-900 tabular-nums">
                    {studentsInClass}
                  </span>
                  <button
                    type="button"
                    onClick={() => setStudentsInClass((s) => Math.min(60, s + 1))}
                    className="w-8 h-8 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>

              {/* (c) */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200">
                <span className="text-sm sm:text-base font-semibold text-slate-800">
                  <strong className="text-emerald-600">(c)</strong> Each student carries{' '}
                  <strong className="text-emerald-700 tabular-nums">{booksPerStudent}</strong>{' '}
                  books → <strong className="tabular-nums whitespace-nowrap">{fmt(classBooks)} books</strong> in our
                  classroom!
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBooksPerStudent((b) => Math.max(2, b - 1))}
                    className="w-8 h-8 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-10 text-center font-extrabold text-slate-900 tabular-nums">
                    {booksPerStudent}
                  </span>
                  <button
                    type="button"
                    onClick={() => setBooksPerStudent((b) => Math.min(15, b + 1))}
                    className="w-8 h-8 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>

              {/* Automatic Large Numbers Discovered */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="rounded-2xl bg-blue-50/70 border border-blue-200 p-3.5">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-blue-700">Books in Whole School</span>
                    <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-white text-blue-700 border border-blue-200">
                      {digitCountLabel(schoolBooks)}
                    </span>
                  </div>
                  <div className="text-xl font-extrabold text-slate-900 tabular-nums">
                    {fmt(schoolBooks)} books
                  </div>
                  <div className="text-[11px] text-slate-600 tabular-nums">
                    {classrooms} classrooms × {fmt(classBooks)} books
                  </div>
                </div>

                <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-3.5">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-emerald-700">
                      Pages in Our Classroom
                    </span>
                    <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-white text-emerald-700 border border-emerald-200">
                      {digitCountLabel(classPages)}
                    </span>
                  </div>
                  <div className="text-xl font-extrabold text-slate-900 tabular-nums">
                    {fmt(classPages)} pages
                  </div>
                  <div className="text-[11px] text-slate-600 tabular-nums">
                    {fmt(classBooks)} books × 100 pages each
                  </div>
                </div>
              </div>
            </div>

            <div className="w-full flex justify-end">
              <button
                type="button"
                onClick={() => setStage('spotter')}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <span>Next: 4-Digit vs 5-Digit Quiz</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </motion.div>
        )}

        {/* STEP 3: 4-DIGIT VS 5-DIGIT SPOTTER (CLASSROOM, TREE, VILLAGE/TOWN) */}
        {stage === 'spotter' && (
          <motion.div
            key={`p17-spot-${currentSpot.id}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            className="w-full max-w-3xl mx-auto flex flex-col items-center text-center px-2"
          >
            <div className="flex items-center gap-2 mb-4">
              <button
                type="button"
                onClick={() => {
                  if (spotIdx > 0) {
                    setSpotIdx((i) => i - 1);
                    setSpotSolved(false);
                    setSpotWrong(null);
                  } else {
                    setStage('school-lab');
                  }
                }}
                className="p-1.5 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <ChevronLeft size={15} />
              </button>

              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${currentSpot.badgeClass}`}
              >
                {currentSpot.icon}
                <span>{currentSpot.context}</span>
              </span>

              <span className="text-xs font-semibold text-slate-400 tabular-nums">
                {spotIdx + 1} / {SPOTTER_ITEMS.length}
              </span>
            </div>

            <p className="text-sm sm:text-base font-medium text-slate-500 mb-2">
              Is this count usually a 4-digit or 5-digit number?
            </p>

            <h1 className="text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight leading-snug mb-3 text-balance">
              {currentSpot.title}
            </h1>

            <p className="text-sm font-semibold text-blue-600 mb-7 tabular-nums">
              Estimate: {currentSpot.exampleEstimate}
            </p>

            {/* 2 Clean Choice Cards */}
            <div className="w-full max-w-xl grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-6">
              {(['4-digit', '5-digit'] as const).map((choice) => {
                const isCorrect = choice === currentSpot.digitType;
                const isWrong = spotWrong === choice;
                const rangeLabel = choice === '4-digit' ? '1,000 – 9,999' : '10,000 – 99,999';

                return (
                  <motion.button
                    key={choice}
                    type="button"
                    disabled={spotSolved}
                    onClick={() => handleSpotPick(choice)}
                    animate={isWrong ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
                    transition={{ duration: 0.3 }}
                    className={`px-6 py-4 rounded-2xl border-2 transition-colors ${
                      spotSolved && isCorrect
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-800 cursor-default'
                        : isWrong
                        ? 'bg-rose-50 border-rose-400 text-rose-700 cursor-pointer'
                        : spotSolved
                        ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-default'
                        : 'bg-white hover:bg-blue-50 border-slate-200 hover:border-blue-400 text-slate-900 cursor-pointer'
                    }`}
                  >
                    <div className="text-2xl font-extrabold">{choice}</div>
                    <div className="text-xs font-semibold opacity-75 tabular-nums mt-0.5">
                      ({rangeLabel})
                    </div>
                  </motion.button>
                );
              })}
            </div>

            <div className="min-h-[60px] flex items-center justify-center">
              <AnimatePresence mode="wait">
                {spotWrong && !spotSolved && (
                  <motion.div
                    key="p17-spot-wrong"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium"
                  >
                    <XCircle size={17} className="shrink-0" />
                    <span>Count the digits in {currentSpot.exampleEstimate}!</span>
                  </motion.div>
                )}

                {spotSolved && (
                  <motion.div
                    key="p17-spot-solved"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="flex flex-wrap items-center justify-center gap-3"
                  >
                    <div className="inline-flex items-center gap-2.5 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-semibold">
                      <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
                      <span>{currentSpot.explanation}</span>
                    </div>

                    <button
                      type="button"
                      onClick={handleNextSpot}
                      className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer"
                    >
                      <span>{spotIdx < SPOTTER_ITEMS.length - 1 ? 'Next' : 'Finish'}</span>
                      <ArrowRight size={16} />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}

        {/* SUMMARY */}
        {stage === 'complete' && (
          <motion.div
            key="p17-complete"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28 }}
            className="w-full max-w-2xl mx-auto flex flex-col items-center justify-center text-center px-4"
          >
            <div className="mb-3">
              <Mascot3D mood="dance" width={128} height={136} />
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight leading-tight mb-2">
              Large Numbers <span className="text-emerald-600">Are Everywhere</span>!
            </h1>

            <p className="text-sm sm:text-base text-slate-600 mb-5 max-w-lg">
              You learned how everyday small counts multiply into 4-digit and 5-digit numbers:
            </p>

            <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-6 text-left">
              {SPOTTER_ITEMS.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold text-blue-600">{item.context}</span>
                    <div className="text-xs font-medium text-slate-700 truncate">{item.title}</div>
                  </div>
                  <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                    {item.digitType}
                  </span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={handleResetAll}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 border border-slate-200 hover:border-slate-300 font-semibold text-sm transition-colors cursor-pointer"
            >
              <RotateCcw size={15} />
              <span>Explore Again</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
