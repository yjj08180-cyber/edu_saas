"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="ko">
      <body className="grid min-h-screen place-items-center bg-soft p-6">
        <div className="surface-card max-w-md p-10 text-center">
          <h1 className="text-2xl font-bold text-deep">문제가 발생했습니다</h1>
          <p className="mt-2 text-sm text-steel">입력한 내용은 다시 확인할 수 있도록 보존됩니다.</p>
          <button className="mt-6 rounded-full bg-deep px-5 py-3 text-sm font-bold text-white" onClick={reset}>다시 시도</button>
        </div>
      </body>
    </html>
  );
}
