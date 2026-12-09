import React, {useState} from 'react';
import {Check, Copy, Trash2, Trophy} from 'lucide-react';
import {SpinResult} from '../types/lucky';

interface HistoryPanelProps {
  history: SpinResult[];
  isSpinning: boolean;
  onClearHistory: () => void;
}

export const HistoryPanel: React.FC<HistoryPanelProps> = ({
  history,
  isSpinning,
  onClearHistory,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopyAll = async () => {
    if (history.length === 0) return;
    const text = history
      .map((item) => `Lượt ${item.spinIndex}: ${item.number}`)
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored
    }
  };

  const formatTime = (ts: number) => {
    return new Date(ts).toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  return (
    <section className="bg-white rounded-2xl border border-[#E7E5E0] p-5 shadow-xs">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#141413]">
            Lịch sử quay số
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5 tabular-nums">
            {history.length === 0
              ? 'Chưa có lượt quay nào'
              : `Đã ghi nhận ${history.length} kết quả`}
          </p>
        </div>

        {history.length > 0 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopyAll}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-xl border border-[#E7E5E0] bg-[#FAF9F6] text-xs font-semibold text-[#141413] hover:bg-neutral-100 transition-colors whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  <span>Đã chép</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sao chép</span>
                </>
              )}
            </button>
            <button
              type="button"
              disabled={isSpinning}
              onClick={onClearHistory}
              aria-label="Xóa lịch sử quay"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#E7E5E0] bg-white text-neutral-500 hover:text-[#D92D20] hover:bg-red-50 disabled:opacity-40 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {history.length === 0 ? (
        <div className="mt-5 py-8 px-4 rounded-xl bg-[#FAF9F6] border border-dashed border-[#E7E5E0] text-center">
          <Trophy className="w-6 h-6 text-neutral-400 mx-auto mb-2" aria-hidden="true" />
          <p className="text-sm font-medium text-neutral-600">
            Nhấn Quay Số để bắt đầu
          </p>
          <p className="text-xs text-neutral-500 mt-1">
            Các con số may mắn sẽ tự động lưu tại đây
          </p>
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-[#E7E5E0] max-h-[340px] overflow-y-auto pr-1">
          {history.map((item, idx) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`w-10 h-10 rounded-xl flex items-center justify-center font-mono text-base font-bold tabular-nums shrink-0 ${
                    idx === 0
                      ? 'bg-[#D92D20] text-white'
                      : 'bg-[#FAF9F6] text-[#141413] border border-[#E7E5E0]'
                  }`}
                >
                  {item.number}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#141413] truncate tabular-nums">
                    Số may mắn {item.number}
                  </p>
                  <p className="text-xs text-neutral-500 tabular-nums">
                    Lượt #{item.spinIndex} · {formatTime(item.timestamp)}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
