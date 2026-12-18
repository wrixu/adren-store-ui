"use client";

import { useEffect } from "react";
import { RefreshCw } from "lucide-react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error boundary:", error);
  }, [error]);

  return (
    <div className="min-h-dvh bg-[#050507] text-white flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl border border-white/12 bg-[#0B0B0F] p-6 text-center space-y-4">
        <h2 className="text-lg font-bold">حدث خطأ غير متوقع</h2>
        <p className="text-xs text-zinc-400">
          يرجى إعادة المحاولة أو تحديث الصفحة.
        </p>
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex items-center gap-2 rounded-full bg-white text-[#050507] px-5 py-2.5 text-xs font-bold hover:bg-emerald-400 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>إعادة المحاولة</span>
        </button>
      </div>
    </div>
  );
}
