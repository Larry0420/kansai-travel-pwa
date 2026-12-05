import React from 'react';
import { X, ExternalLink, WifiOff } from 'lucide-react';

interface OfflineImageModalProps {
  assetPath: string | null;
  title?: string;
  onClose: () => void;
}

export const OfflineImageModal: React.FC<OfflineImageModalProps> = ({
  assetPath,
  title,
  onClose,
}) => {
  if (!assetPath) return null;

  const isPdf = assetPath.toLowerCase().endsWith('.pdf');

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label={title || '離線參考圖'}
    >
      <div className="flex items-center justify-between px-4 py-3 bg-[#141E2E] text-white border-b border-white/15">
        <div className="min-w-0 pr-3">
          <p className="text-xs text-emerald-300 font-semibold flex items-center gap-1">
            <WifiOff className="w-3.5 h-3.5" /> 離線已快取資源
          </p>
          <h3 className="text-sm font-bold truncate">{title || '交通及住宿參考圖'}</h3>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={assetPath}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            新分頁開啟
          </a>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white"
            aria-label="關閉預覽"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-3 flex items-center justify-center">
        {isPdf ? (
          <iframe
            src={assetPath}
            title={title || 'PDF 文件'}
            className="w-full h-full min-h-[75vh] bg-white rounded-xl"
          />
        ) : (
          <img
            src={assetPath}
            alt={title || '交通圖'}
            className="max-w-full max-h-full object-contain rounded-lg shadow-2xl bg-white"
          />
        )}
      </div>
    </div>
  );
};
