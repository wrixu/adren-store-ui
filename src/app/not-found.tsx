import Link from "next/link";
import { StoreShell } from "@/components/layout/StoreShell";

export default function NotFound() {
  return (
    <StoreShell>
      <div className="max-w-md mx-auto py-16 text-center space-y-4">
        <span dir="ltr" className="font-mono text-xs text-emerald-400">
          HTTP 404
        </span>
        <h1 className="text-xl font-bold text-white">الصفحة غير موجودة</h1>
        <p className="text-xs text-zinc-400">
          الرابط الذي طلبته غير متوفر أو تم نقله.
        </p>
        <Link
          href="/"
          className="inline-flex rounded-full bg-white text-[#050507] px-5 py-2.5 text-xs font-bold hover:bg-emerald-400 transition-colors"
        >
          العودة للمتجر
        </Link>
      </div>
    </StoreShell>
  );
}
