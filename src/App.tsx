import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  History,
  Infinity as InfinityIcon,
  Minus,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {HistoryPanel} from './components/HistoryPanel';
import {LuckyWheel} from './components/LuckyWheel';
import {OfflineIndicator} from './components/OfflineIndicator';
import {PWAInstallButton} from './components/PWAInstallButton';
import {SpinControls} from './components/SpinControls';
import {LuckySettings, SpinResult, SpinSpeed} from './types/lucky';
import {playWinChime} from './utils/sound';

const STORAGE_KEY = 'quay_so_may_man_v1';

const DEFAULT_SETTINGS: LuckySettings = {
  minNumber: 1,
  maxNumber: 30,
  totalSpins: 5,
  unlimitedSpins: false,
  noRepeat: true,
  soundEnabled: true,
  speed: 'normal',
};

const SPEED_DURATION_MS: Record<SpinSpeed, number> = {
  fast: 1800,
  normal: 3400,
  suspense: 5200,
};

interface PersistedState {
  settings: LuckySettings;
  remainingSpins: number;
  usedNumbers: number[];
  history: SpinResult[];
}

function loadSavedState(): PersistedState {
  if (typeof window === 'undefined') {
    return {
      settings: DEFAULT_SETTINGS,
      remainingSpins: DEFAULT_SETTINGS.totalSpins,
      usedNumbers: [],
      history: [],
    };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        settings: DEFAULT_SETTINGS,
        remainingSpins: DEFAULT_SETTINGS.totalSpins,
        usedNumbers: [],
        history: [],
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const settings: LuckySettings = {
      ...DEFAULT_SETTINGS,
      ...(parsed.settings || {}),
    };
    const remainingSpins =
      typeof parsed.remainingSpins === 'number' && parsed.remainingSpins >= 0
        ? parsed.remainingSpins
        : settings.totalSpins;
    return {
      settings,
      remainingSpins,
      usedNumbers: Array.isArray(parsed.usedNumbers) ? parsed.usedNumbers : [],
      history: Array.isArray(parsed.history) ? parsed.history : [],
    };
  } catch {
    return {
      settings: DEFAULT_SETTINGS,
      remainingSpins: DEFAULT_SETTINGS.totalSpins,
      usedNumbers: [],
      history: [],
    };
  }
}

function pickRandomIndex(length: number): number {
  if (length <= 1) return 0;
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    return arr[0] % length;
  }
  return Math.floor(Math.random() * length);
}

const CONFETTI_PIECES = [
  {tx: '-78px', ty: '-68px', rot: '-42deg', color: '#D92D20'},
  {tx: '82px', ty: '-62px', rot: '48deg', color: '#F59E0B'},
  {tx: '-96px', ty: '-12px', rot: '-75deg', color: '#141413'},
  {tx: '96px', ty: '-18px', rot: '65deg', color: '#D92D20'},
  {tx: '-56px', ty: '-92px', rot: '-25deg', color: '#F59E0B'},
  {tx: '58px', ty: '-90px', rot: '32deg', color: '#141413'},
  {tx: '-42px', ty: '48px', rot: '-55deg', color: '#F59E0B'},
  {tx: '44px', ty: '46px', rot: '50deg', color: '#D92D20'},
];

type MobileTab = 'wheel' | 'settings' | 'history';

export default function App() {
  const initial = useMemo(() => loadSavedState(), []);

  const [settings, setSettings] = useState<LuckySettings>(initial.settings);
  const [remainingSpins, setRemainingSpins] = useState<number>(
    initial.remainingSpins,
  );
  const [usedNumbers, setUsedNumbers] = useState<number[]>(initial.usedNumbers);
  const [history, setHistory] = useState<SpinResult[]>(initial.history);

  const [activeTab, setActiveTab] = useState<MobileTab>('wheel');
  const [isSpinning, setIsSpinning] = useState(false);
  const [targetNumber, setTargetNumber] = useState<number | null>(null);
  const [spinRequestId, setSpinRequestId] = useState(0);
  const [lastWinningNumber, setLastWinningNumber] = useState<number | null>(
    initial.history[0]?.number ?? null,
  );
  const [celebrationKey, setCelebrationKey] = useState(0);

  const pendingTargetRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        settings,
        remainingSpins,
        usedNumbers,
        history,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings, remainingSpins, usedNumbers, history]);

  const fullPool = useMemo(() => {
    const start = Math.min(settings.minNumber, settings.maxNumber);
    const end = Math.max(settings.minNumber, settings.maxNumber);
    const size = Math.min(end - start + 1, 10000);
    return Array.from({length: size}, (_, idx) => start + idx);
  }, [settings.minNumber, settings.maxNumber]);

  const availablePool = useMemo(() => {
    if (!settings.noRepeat) return fullPool;
    const usedSet = new Set(usedNumbers);
    return fullPool.filter((n) => !usedSet.has(n));
  }, [fullPool, settings.noRepeat, usedNumbers]);

  const hasSpinsLeft = settings.unlimitedSpins || remainingSpins > 0;
  const hasNumbersLeft = availablePool.length > 0;
  const canSpin = !isSpinning && hasSpinsLeft && hasNumbersLeft;

  const handleUpdateSettings = useCallback((patch: Partial<LuckySettings>) => {
    setSettings((prev) => {
      const next = {...prev, ...patch};
      if (
        patch.minNumber !== undefined ||
        patch.maxNumber !== undefined
      ) {
        setUsedNumbers([]);
      }
      return next;
    });
  }, []);

  const handleSetRemainingSpins = useCallback(
    (nextRemaining: number, syncTotal = false) => {
      const clamped = Math.max(0, Math.min(999, nextRemaining));
      setRemainingSpins(clamped);
      if (syncTotal) {
        setSettings((prev) => ({
          ...prev,
          unlimitedSpins: false,
          totalSpins: Math.max(1, clamped),
        }));
      }
    },
    [],
  );

  const handleResetSpins = useCallback(() => {
    setRemainingSpins(Math.max(1, settings.totalSpins));
  }, [settings.totalSpins]);

  const handleResetPool = useCallback(() => {
    setUsedNumbers([]);
  }, []);

  const handleClearHistory = useCallback(() => {
    setHistory([]);
    setUsedNumbers([]);
    setLastWinningNumber(null);
    setCelebrationKey(0);
  }, []);

  const handleSpin = useCallback(() => {
    if (!canSpin) return;
    const chosenIndex = pickRandomIndex(availablePool.length);
    const chosenNumber = availablePool[chosenIndex];
    pendingTargetRef.current = chosenNumber;
    setTargetNumber(chosenNumber);
    setIsSpinning(true);
    setSpinRequestId((prev) => prev + 1);
  }, [availablePool, canSpin]);

  const handleSpinComplete = useCallback(() => {
    const won = pendingTargetRef.current;
    setIsSpinning(false);
    if (won === null) return;

    setLastWinningNumber(won);
    setCelebrationKey((k) => k + 1);

    if (settings.soundEnabled) {
      playWinChime();
    }

    if (!settings.unlimitedSpins) {
      setRemainingSpins((prev) => Math.max(0, prev - 1));
    }

    if (settings.noRepeat) {
      setUsedNumbers((prev) => (prev.includes(won) ? prev : [...prev, won]));
    }

    setHistory((prev) => {
      const nextIndex = (prev[0]?.spinIndex ?? 0) + 1;
      const entry: SpinResult = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        number: won,
        spinIndex: nextIndex,
        timestamp: Date.now(),
      };
      return [entry, ...prev].slice(0, 200);
    });
  }, [settings.noRepeat, settings.soundEnabled, settings.unlimitedSpins]);

  const handlePrimaryButtonAction = () => {
    if (!hasNumbersLeft) {
      handleResetPool();
      return;
    }
    if (!hasSpinsLeft) {
      handleResetSpins();
      return;
    }
    handleSpin();
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[#FAF9F6] text-[#141413]">
      {/* Compact Sticky Top App Bar (56px) */}
      <header className="sticky top-0 z-30 h-14 bg-[#FAF9F6]/90 backdrop-blur-md border-b border-[#E7E5E0]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <a
            href="/"
            className="flex items-center gap-2.5 min-w-0 whitespace-nowrap shrink-0"
          >
            <img
              src="/icon.svg"
              alt=""
              width={32}
              height={32}
              className="w-8 h-8 rounded-lg shrink-0"
            />
            <span className="text-base sm:text-lg font-extrabold tracking-tight text-[#141413] whitespace-nowrap">
              Quay Số May Mắn
            </span>
          </a>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                handleUpdateSettings({soundEnabled: !settings.soundEnabled})
              }
              aria-label={
                settings.soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'
              }
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#E7E5E0] bg-white text-neutral-700 hover:bg-neutral-50 transition-colors"
            >
              {settings.soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#D92D20]" />
              ) : (
                <VolumeX className="w-4 h-4 text-neutral-400" />
              )}
            </button>
            <PWAInstallButton />
          </div>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-24 lg:py-8">
        <div className="lg:grid lg:grid-cols-12 lg:gap-8 items-start">
          {/* Left Column: Lucky Wheel Stage (Always visible on desktop, active tab on mobile) */}
          <div
            className={`lg:col-span-7 ${
              activeTab === 'wheel' ? 'block' : 'hidden lg:block'
            }`}
          >
            <div className="bg-white rounded-3xl border border-[#E7E5E0] p-5 sm:p-8 shadow-xs">
              {/* Clean unboxed metadata summary */}
              <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs sm:text-sm text-neutral-600 mb-5 tabular-nums">
                <span className="font-semibold text-[#141413]">
                  {settings.unlimitedSpins
                    ? 'Không giới hạn lượt'
                    : `Còn ${remainingSpins} / ${settings.totalSpins} lượt quay`}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Dãy số {settings.minNumber}–{settings.maxNumber}
                </span>
                {settings.noRepeat && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Còn {availablePool.length} số</span>
                  </>
                )}
              </div>

              {/* Lucky Wheel Component */}
              <LuckyWheel
                pool={availablePool}
                isSpinning={isSpinning}
                targetNumber={targetNumber}
                spinRequestId={spinRequestId}
                durationMs={SPEED_DURATION_MS[settings.speed]}
                soundEnabled={settings.soundEnabled}
                canSpin={canSpin}
                onSpinClick={handleSpin}
                onSpinComplete={handleSpinComplete}
                lastWinningNumber={lastWinningNumber}
              />

              {/* Winning Result Banner */}
              <div className="mt-6 min-h-[72px] flex items-center justify-center relative">
                {celebrationKey > 0 && !isSpinning && (
                  <div
                    key={celebrationKey}
                    className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible"
                    aria-hidden="true"
                  >
                    {CONFETTI_PIECES.map((piece, idx) => (
                      <span
                        key={idx}
                        className="animate-confetti absolute w-2.5 h-2.5 rounded-xs"
                        style={
                          {
                            backgroundColor: piece.color,
                            '--tx': piece.tx,
                            '--ty': piece.ty,
                            '--rot': piece.rot,
                          } as React.CSSProperties
                        }
                      />
                    ))}
                  </div>
                )}

                {isSpinning ? (
                  <div className="text-center py-2">
                    <p className="text-sm font-semibold text-neutral-600">
                      Đang chọn con số may mắn...
                    </p>
                  </div>
                ) : lastWinningNumber !== null ? (
                  <div className="w-full rounded-2xl bg-[#FAF9F6] border border-[#E7E5E0] px-4 py-3 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                        <Sparkles className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="text-xs font-medium text-neutral-500">
                          Kết quả vừa quay
                        </p>
                        <p className="text-sm font-bold text-[#141413]">
                          Chúc mừng con số may mắn
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-3xl font-extrabold tabular-nums text-[#D92D20]">
                      {lastWinningNumber}
                    </span>
                  </div>
                ) : (
                  <div className="text-center py-2">
                    <p className="text-sm text-neutral-500">
                      Điều chỉnh số lượt bên dưới và chạm nút Quay Số
                    </p>
                  </div>
                )}
              </div>

              {/* Inline Quick Spin Quota Adjuster */}
              <div className="mt-5 pt-5 border-t border-[#E7E5E0] flex flex-wrap items-center justify-between gap-3">
                <span className="text-sm font-semibold text-[#141413]">
                  Số lượt quay
                </span>

                <div className="flex items-center gap-1.5">
                  {!settings.unlimitedSpins && (
                    <>
                      <button
                        type="button"
                        disabled={isSpinning || remainingSpins <= 0}
                        onClick={() =>
                          handleSetRemainingSpins(
                            Math.max(0, remainingSpins - 1),
                            true,
                          )
                        }
                        aria-label="Giảm 1 lượt quay"
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#E7E5E0] bg-[#FAF9F6] text-[#141413] hover:bg-neutral-100 active:scale-95 disabled:opacity-40 transition-all"
                      >
                        <Minus className="w-4 h-4" />
                      </button>

                      <span className="min-w-[54px] text-center font-mono text-base font-bold tabular-nums text-[#141413]">
                        {remainingSpins}
                      </span>

                      <button
                        type="button"
                        disabled={isSpinning || remainingSpins >= 999}
                        onClick={() =>
                          handleSetRemainingSpins(
                            Math.min(999, remainingSpins + 1),
                            true,
                          )
                        }
                        aria-label="Tăng 1 lượt quay"
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#E7E5E0] bg-[#FAF9F6] text-[#141413] hover:bg-neutral-100 active:scale-95 disabled:opacity-40 transition-all"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    disabled={isSpinning}
                    onClick={() =>
                      handleUpdateSettings({
                        unlimitedSpins: !settings.unlimitedSpins,
                      })
                    }
                    aria-label="Chuyển chế độ không giới hạn lượt"
                    className={`inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 ${
                      settings.unlimitedSpins
                        ? 'bg-[#141413] text-white border-[#141413]'
                        : 'bg-white text-neutral-700 border-[#E7E5E0] hover:bg-neutral-50'
                    }`}
                  >
                    <InfinityIcon className="w-4 h-4" aria-hidden="true" />
                    <span>{settings.unlimitedSpins ? 'Vô hạn' : 'Vô hạn'}</span>
                  </button>
                </div>
              </div>

              {/* Primary Thumb-Zone CTA */}
              <div className="mt-4">
                <button
                  type="button"
                  disabled={isSpinning}
                  onClick={handlePrimaryButtonAction}
                  className={`w-full min-h-[52px] rounded-2xl text-base font-bold flex items-center justify-center gap-2 shadow-sm active:scale-[0.99] transition-all whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D92D20] ${
                    !hasNumbersLeft || !hasSpinsLeft
                      ? 'bg-[#141413] text-white hover:bg-neutral-800'
                      : 'bg-[#D92D20] text-white hover:bg-[#B91C1C]'
                  }`}
                >
                  {isSpinning ? (
                    <span>Đang quay số...</span>
                  ) : !hasNumbersLeft ? (
                    <>
                      <RotateCcw className="w-4 h-4" aria-hidden="true" />
                      <span>Đã quay hết dãy số · Làm mới ngay</span>
                    </>
                  ) : !hasSpinsLeft ? (
                    <>
                      <RotateCcw className="w-4 h-4" aria-hidden="true" />
                      <span>
                        Hết lượt · Nạp lại {settings.totalSpins} lượt
                      </span>
                    </>
                  ) : (
                    <span>Quay Số Ngay</span>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Settings & History (Stacked on desktop, tabbed on mobile) */}
          <div className="lg:col-span-5 space-y-6 mt-4 lg:mt-0">
            <div
              className={
                activeTab === 'settings' ? 'block' : 'hidden lg:block'
              }
            >
              <SpinControls
                settings={settings}
                remainingSpins={remainingSpins}
                availablePoolCount={availablePool.length}
                totalPoolCount={fullPool.length}
                isSpinning={isSpinning}
                onUpdateSettings={handleUpdateSettings}
                onSetRemainingSpins={handleSetRemainingSpins}
                onResetSpins={handleResetSpins}
                onResetPool={handleResetPool}
              />
            </div>

            <div
              className={activeTab === 'history' ? 'block' : 'hidden lg:block'}
            >
              <HistoryPanel
                history={history}
                isSpinning={isSpinning}
                onClearHistory={handleClearHistory}
              />
            </div>
          </div>
        </div>
      </main>

      {/* Mobile Bottom Tab Bar (Hidden on desktop lg+, 64px height) */}
      <nav
        aria-label="Điều hướng chính"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E7E5E0] pb-safe"
      >
        <div className="grid grid-cols-3 h-16">
          <button
            type="button"
            onClick={() => setActiveTab('wheel')}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
              activeTab === 'wheel'
                ? 'text-[#D92D20]'
                : 'text-neutral-500 hover:text-[#141413]'
            }`}
          >
            <Sparkles className="w-5 h-5" aria-hidden="true" />
            <span>Quay Số</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
              activeTab === 'settings'
                ? 'text-[#D92D20]'
                : 'text-neutral-500 hover:text-[#141413]'
            }`}
          >
            <SlidersHorizontal className="w-5 h-5" aria-hidden="true" />
            <span>Điều Chỉnh</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors relative ${
              activeTab === 'history'
                ? 'text-[#D92D20]'
                : 'text-neutral-500 hover:text-[#141413]'
            }`}
          >
            <History className="w-5 h-5" aria-hidden="true" />
            <span className="tabular-nums">
              Lịch Sử{history.length > 0 ? ` (${history.length})` : ''}
            </span>
          </button>
        </div>
      </nav>

      <OfflineIndicator />
    </div>
  );
}
