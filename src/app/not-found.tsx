import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-soft p-6">
      <div className="surface-card max-w-md p-10 text-center">
        <div className="text-5xl font-bold text-stone">404</div>
        <h1 className="mt-5 text-2xl font-bold text-deep">페이지를 찾을 수 없습니다</h1>
        <p className="mt-2 text-sm text-steel">주소를 확인하거나 오늘의 업무로 돌아가세요.</p>
        <Link className="mt-6 inline-flex rounded-full bg-deep px-5 py-3 text-sm font-bold text-white" href="/today">오늘의 업무</Link>
      </div>
    </main>
  );
}
