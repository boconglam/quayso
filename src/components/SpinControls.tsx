import React from 'react';
import {Infinity as InfinityIcon, Minus, Plus, RotateCcw, Volume2, VolumeX} from 'lucide-react';
import {LuckySettings, SpinSpeed} from '../types/lucky';

interface SpinControlsProps {
  settings: LuckySettings;
  remainingSpins: number;
  availablePoolCount: number;
  totalPoolCount: number;
  isSpinning: boolean;
  onUpdateSettings: (patch: Partial<LuckySettings>) => void;
  onSetRemainingSpins: (nextRemaining: number, syncTotal?: boolean) => void;
  onResetSpins: () => void;
  onResetPool: () => void;
}

const SPIN_PRESETS = [1, 3, 5, 10, 20];
const RANGE_PRESETS = [
  {label: '1–10', min: 1, max: 10},
  {label: '1–20', min: 1, max: 20},
  {label: '1–30', min: 1, max: 30},
  {label: '1–50', min: 1, max: 50},
  {label: '1–100', min: 1, max: 100},
];

const SPEED_OPTIONS: {value: SpinSpeed; label: string}[] = [
  {value: 'fast', label: 'Nhanh'},
  {value: 'normal', label: 'Chuẩn'},
  {value: 'suspense', label: 'Hồi hộp'},
];

export const SpinControls: React.FC<SpinControlsProps> = ({
  settings,
  remainingSpins,
  availablePoolCount,
  totalPoolCount,
  isSpinning,
  onUpdateSettings,
  onSetRemainingSpins,
  onResetSpins,
  onResetPool,
}) => {
  const handleMinChange = (raw: string) => {
    const val = parseInt(raw, 10);
    if (Number.isNaN(val)) return;
    const clamped = Math.max(0, Math.min(val, 9998));
    const nextMax = Math.max(clamped + 1, settings.maxNumber);
    onUpdateSettings({minNumber: clamped, maxNumber: nextMax});
  };

  const handleMaxChange = (raw: string) => {
    const val = parseInt(raw, 10);
    if (Number.isNaN(val)) return;
    const clamped = Math.max(settings.minNumber + 1, Math.min(val, 9999));
    onUpdateSettings({maxNumber: clamped});
  };

  const handleDirectSpinsInput = (raw: string) => {
    const val = parseInt(raw, 10);
    if (Number.isNaN(val)) return;
    const clamped = Math.max(0, Math.min(val, 999));
    onSetRemainingSpins(clamped, true);
  };

  return (
    <div className="space-y-6">
      {/* Section 1: Adjustable Spin Quota */}
      <section className="bg-white rounded-2xl border border-[#E7E5E0] p-5 shadow-xs">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#141413]">
              Điều chỉnh số lượt quay
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5 tabular-nums">
              {settings.unlimitedSpins
                ? 'Chế độ quay không giới hạn lượt'
                : `Còn lại ${remainingSpins} / ${settings.totalSpins} lượt`}
            </p>
          </div>
          <button
            type="button"
            disabled={isSpinning}
            onClick={() =>
              onUpdateSettings({unlimitedSpins: !settings.unlimitedSpins})
            }
            className={`inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 ${
              settings.unlimitedSpins
                ? 'bg-[#141413] text-white border-[#141413]'
                : 'bg-[#FAF9F6] text-neutral-700 border-[#E7E5E0] hover:bg-neutral-100'
            }`}
          >
            <InfinityIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Không giới hạn</span>
          </button>
        </div>

        {!settings.unlimitedSpins && (
          <div className="mt-4 space-y-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isSpinning || remainingSpins <= 0}
                onClick={() =>
                  onSetRemainingSpins(Math.max(0, remainingSpins - 1), true)
                }
                aria-label="Giảm 1 lượt quay"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#E7E5E0] bg-[#FAF9F6] text-[#141413] hover:bg-neutral-100 active:scale-95 disabled:opacity-40 transition-all"
              >
                <Minus className="w-4 h-4" />
              </button>

              <div className="flex-1 relative">
                <label htmlFor="spin-quota-input" className="sr-only">
                  Số lượt quay
                </label>
                <input
                  id="spin-quota-input"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={999}
                  disabled={isSpinning}
                  value={remainingSpins}
                  onChange={(e) => handleDirectSpinsInput(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#E7E5E0] bg-white px-3 text-center font-mono text-lg font-bold tabular-nums text-[#141413] focus:outline-2 focus:outline-[#D92D20]"
                />
              </div>

              <button
                type="button"
                disabled={isSpinning || remainingSpins >= 999}
                onClick={() =>
                  onSetRemainingSpins(Math.min(999, remainingSpins + 1), true)
                }
                aria-label="Tăng 1 lượt quay"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#E7E5E0] bg-[#FAF9F6] text-[#141413] hover:bg-neutral-100 active:scale-95 disabled:opacity-40 transition-all"
              >
                <Plus className="w-4 h-4" />
              </button>

              <button
                type="button"
                disabled={isSpinning}
                onClick={onResetSpins}
                title="Đặt lại về số lượt ban đầu"
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-xl border border-[#E7E5E0] bg-white text-xs font-semibold text-neutral-700 hover:bg-neutral-50 active:scale-95 disabled:opacity-40 transition-all whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Đặt lại</span>
              </button>
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {SPIN_PRESETS.map((preset) => {
                const isActive =
                  remainingSpins === preset && settings.totalSpins === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    disabled={isSpinning}
                    onClick={() => onSetRemainingSpins(preset, true)}
                    className={`min-h-[44px] rounded-xl text-xs font-mono font-bold tabular-nums transition-colors disabled:opacity-50 ${
                      isActive
                        ? 'bg-[#D92D20] text-white'
                        : 'bg-[#FAF9F6] text-neutral-700 border border-[#E7E5E0] hover:bg-neutral-100'
                    }`}
                  >
                    {preset} lượt
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Section 2: Number Range */}
      <section className="bg-white rounded-2xl border border-[#E7E5E0] p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#141413]">
              Khoảng số may mắn
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5 tabular-nums">
              {settings.noRepeat
                ? `Còn ${availablePoolCount} / ${totalPoolCount} số chưa quay`
                : `Tổng cộng ${totalPoolCount} số trong vòng quay`}
            </p>
          </div>
          {settings.noRepeat && availablePoolCount < totalPoolCount && (
            <button
              type="button"
              disabled={isSpinning}
              onClick={onResetPool}
              className="min-h-[44px] px-3 rounded-xl text-xs font-semibold text-[#D92D20] hover:bg-red-50 transition-colors whitespace-nowrap shrink-0 disabled:opacity-40"
            >
              Làm mới dãy số
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="min-number-input"
              className="block text-xs font-medium text-neutral-600 mb-1.5"
            >
              Từ số
            </label>
            <input
              id="min-number-input"
              type="number"
              inputMode="numeric"
              min={0}
              max={9998}
              disabled={isSpinning}
              value={settings.minNumber}
              onChange={(e) => handleMinChange(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#E7E5E0] bg-[#FAF9F6] px-3 font-mono text-base font-bold tabular-nums text-[#141413] focus:bg-white focus:outline-2 focus:outline-[#D92D20]"
            />
          </div>
          <div>
            <label
              htmlFor="max-number-input"
              className="block text-xs font-medium text-neutral-600 mb-1.5"
            >
              Đến số
            </label>
            <input
              id="max-number-input"
              type="number"
              inputMode="numeric"
              min={1}
              max={9999}
              disabled={isSpinning}
              value={settings.maxNumber}
              onChange={(e) => handleMaxChange(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#E7E5E0] bg-[#FAF9F6] px-3 font-mono text-base font-bold tabular-nums text-[#141413] focus:bg-white focus:outline-2 focus:outline-[#D92D20]"
            />
          </div>
        </div>

        <div className="grid grid-cols-5 gap-1.5">
          {RANGE_PRESETS.map((preset) => {
            const isActive =
              settings.minNumber === preset.min &&
              settings.maxNumber === preset.max;
            return (
              <button
                key={preset.label}
                type="button"
                disabled={isSpinning}
                onClick={() =>
                  onUpdateSettings({
                    minNumber: preset.min,
                    maxNumber: preset.max,
                  })
                }
                className={`min-h-[44px] rounded-xl text-xs font-mono font-semibold tabular-nums transition-colors whitespace-nowrap disabled:opacity-50 ${
                  isActive
                    ? 'bg-[#141413] text-white'
                    : 'bg-[#FAF9F6] text-neutral-700 border border-[#E7E5E0] hover:bg-neutral-100'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Section 3: Spin Behavior & Sound */}
      <section className="bg-white rounded-2xl border border-[#E7E5E0] p-5 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-[#141413]">Tùy chọn quay</h2>

        {/* No Repeat Toggle */}
        <div className="flex items-center justify-between gap-4 py-1">
          <div>
            <p className="text-sm font-semibold text-[#141413]">
              Không trùng số đã quay
            </p>
            <p className="text-xs text-neutral-500 mt-0.5">
              Tự động loại số đã trúng ở các lượt tiếp theo
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.noRepeat}
            disabled={isSpinning}
            onClick={() => onUpdateSettings({noRepeat: !settings.noRepeat})}
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D92D20] disabled:opacity-50 ${
              settings.noRepeat ? 'bg-[#D92D20]' : 'bg-neutral-300'
            }`}
          >
            <span className="sr-only">Không trùng số đã quay</span>
            <span
              className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-sm transition-transform ${
                settings.noRepeat ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="border-t border-[#E7E5E0] pt-4">
          <p className="text-xs font-medium text-neutral-600 mb-2">
            Tốc độ vòng quay
          </p>
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#FAF9F6] rounded-xl border border-[#E7E5E0]">
            {SPEED_OPTIONS.map((opt) => {
              const active = settings.speed === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={isSpinning}
                  onClick={() => onUpdateSettings({speed: opt.value})}
                  className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap disabled:opacity-50 ${
                    active
                      ? 'bg-white text-[#141413] shadow-xs border border-[#E7E5E0]'
                      : 'text-neutral-600 hover:text-[#141413]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-t border-[#E7E5E0] pt-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#141413]">
              Âm thanh vòng quay
            </p>
            <p className="text-xs text-neutral-500 mt-0.5">
              Tiếng gõ chốt và nhạc chuông khi có kết quả
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({soundEnabled: !settings.soundEnabled})
            }
            className={`inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
              settings.soundEnabled
                ? 'bg-[#FAF9F6] text-[#141413] border-[#E7E5E0] hover:bg-neutral-100'
                : 'bg-neutral-100 text-neutral-500 border-transparent'
            }`}
          >
            {settings.soundEnabled ? (
              <>
                <Volume2 className="w-4 h-4 text-[#D92D20]" aria-hidden="true" />
                <span>Đang bật</span>
              </>
            ) : (
              <>
                <VolumeX className="w-4 h-4" aria-hidden="true" />
                <span>Đã tắt</span>
              </>
            )}
          </button>
        </div>
      </section>
    </div>
  );
};
