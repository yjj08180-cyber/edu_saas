export default function Loading() {
  return (
    <div className="app-page animate-pulse">
      <div className="h-4 w-32 rounded bg-line" />
      <div className="mt-3 h-12 w-64 rounded bg-line" />
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {[0, 1, 2, 3].map((item) => <div key={item} className="h-64 rounded-3xl bg-soft" />)}
      </div>
    </div>
  );
}
