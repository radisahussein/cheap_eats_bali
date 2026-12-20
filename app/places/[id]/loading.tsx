/** Placeholder blocks in the shape of the place page while it loads. */
export default function Loading() {
  return (
    <main
      id="main"
      aria-hidden="true"
      className="mx-auto w-full max-w-[640px] px-4 pt-8 lg:px-8"
    >
      <div className="skeleton h-[34px] w-[70%] rounded-sm" />
      <div className="skeleton mt-3 h-4 w-1/2 rounded-sm" />
      <div className="mt-5 flex gap-2">
        <div className="skeleton h-12 flex-1 rounded-md" />
        <div className="skeleton h-12 flex-1 rounded-md" />
      </div>
      <div className="mt-8 space-y-2">
        {[0, 1, 2, 3].map((row) => (
          <div key={row} className="skeleton h-6 w-full rounded-sm" />
        ))}
      </div>
    </main>
  );
}
