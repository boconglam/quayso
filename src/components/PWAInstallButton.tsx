import React, {useState} from 'react';
import {Download, Share, PlusSquare, MoreVertical, X, Smartphone} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#141413] text-white text-xs sm:text-sm font-semibold hover:bg-neutral-800 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D92D20]"
      >
        <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{isInstallable ? 'Cài App' : 'Cài đặt'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl border border-[#E7E5E0] p-6 pb-8 sm:pb-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-neutral-300 rounded-full mx-auto mb-4 sm:hidden" />
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-red-50 border border-red-100 flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5 text-[#D92D20]" aria-hidden="true" />
                </div>
                <div>
                  <h3
                    id="install-guide-title"
                    className="text-base font-bold text-[#141413]"
                  >
                    Cài đặt lên điện thoại
                  </h3>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Dùng như ứng dụng gốc, mở nhanh và quay offline
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Đóng hướng dẫn"
                className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-xl text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-5 space-y-4 text-sm text-neutral-700">
              {isIOS ? (
                <div className="rounded-xl bg-[#FAF9F6] border border-[#E7E5E0] p-4 space-y-3">
                  <p className="font-semibold text-[#141413]">
                    Trên iPhone / iPad (Safari):
                  </p>
                  <ol className="space-y-2.5 text-sm">
                    <li className="flex items-start gap-2.5">
                      <span className="font-mono text-xs font-bold text-[#D92D20] mt-0.5">
                        01.
                      </span>
                      <span>
                        Chạm nút{' '}
                        <span className="inline-flex items-center gap-1 font-semibold text-[#141413]">
                          <Share className="w-3.5 h-3.5" aria-hidden="true" /> Chia sẻ
                        </span>{' '}
                        ở thanh công cụ trình duyệt Safari.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="font-mono text-xs font-bold text-[#D92D20] mt-0.5">
                        02.
                      </span>
                      <span>
                        Cuộn xuống và chọn{' '}
                        <span className="inline-flex items-center gap-1 font-semibold text-[#141413]">
                          <PlusSquare className="w-3.5 h-3.5" aria-hidden="true" /> Thêm vào MH chính
                        </span>
                        .
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="font-mono text-xs font-bold text-[#D92D20] mt-0.5">
                        03.
                      </span>
                      <span>
                        Nhấn <strong className="text-[#141413]">Thêm</strong> ở góc phải trên để hoàn tất.
                      </span>
                    </li>
                  </ol>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-xl bg-[#FAF9F6] border border-[#E7E5E0] p-4 space-y-2.5">
                    <p className="font-semibold text-[#141413]">
                      Trên Android (Chrome / Edge):
                    </p>
                    <p className="text-sm leading-relaxed">
                      Mở menu{' '}
                      <span className="inline-flex items-center font-semibold text-[#141413]">
                        <MoreVertical className="w-3.5 h-3.5" aria-hidden="true" /> (ba chấm)
                      </span>{' '}
                      ở góc trên bên phải, sau đó chọn{' '}
                      <strong className="text-[#141413]">Cài đặt ứng dụng</strong> hoặc{' '}
                      <strong className="text-[#141413]">Thêm vào màn hình chính</strong>.
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#FAF9F6] border border-[#E7E5E0] p-4 space-y-2.5">
                    <p className="font-semibold text-[#141413]">
                      Trên iPhone / iPad (Safari):
                    </p>
                    <p className="text-sm leading-relaxed">
                      Nhấn nút <strong className="text-[#141413]">Chia sẻ</strong> rồi chọn{' '}
                      <strong className="text-[#141413]">Thêm vào MH chính</strong>.
                    </p>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full min-h-[48px] rounded-xl bg-[#141413] text-white text-sm font-semibold hover:bg-neutral-800 active:scale-[0.99] transition-all"
            >
              Đã hiểu
            </button>
          </div>
        </div>
      )}
    </>
  );
};
