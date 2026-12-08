export default function AccountLoading() {
  return (
    <main className="min-h-[60vh] bg-[#FBF9F4] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl animate-pulse">
        <div className="mb-8">
          <div className="h-8 w-48 rounded-lg bg-slate-200" />
          <div className="mt-3 h-4 w-72 rounded bg-slate-200" />
        </div>

        <div className="grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
          <aside className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="mb-5 h-4 w-24 rounded bg-slate-200" />

            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="h-11 rounded-lg bg-slate-100" />
              ))}
            </div>
          </aside>

          <section className="min-h-64 rounded-xl border border-slate-200 bg-white p-6">
            <div className="h-6 w-40 rounded bg-slate-200" />

            <div className="mt-6 space-y-4">
              {Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="h-12 rounded-lg bg-slate-100" />
              ))}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
