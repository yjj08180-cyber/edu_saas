"use client";

export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="app-page">
      <div className="surface-card p-10 text-center">
        <h2 className="text-xl font-bold text-deep">화면을 불러오지 못했습니다</h2>
        <button className="mt-5 rounded-full bg-deep px-5 py-2.5 text-sm font-bold text-white" onClick={reset}>다시 시도</button>
      </div>
    </div>
  );
}
