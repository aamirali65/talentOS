// Skeleton on the real layout, not a spinner on a blank page. The bars carry no
// figures: they only hold the table's place while the server reads the rows.
const BAR = "rounded bg-sunken animate-pulse";

export default function LoadingJobs() {
  return (
    <div
      className="mx-auto w-full max-w-6xl px-6 py-10 sm:px-8 sm:py-12"
      role="status"
      aria-label="Loading jobs"
    >
      <div className="mb-8 flex flex-col gap-2">
        <div className={`h-8 w-40 ${BAR}`} />
        <div className={`h-4 w-72 max-w-full ${BAR}`} />
      </div>
      <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-raised">
        <div className="h-9 bg-sunken" />
        {[0, 1, 2].map((row) => (
          <div
            key={row}
            className="flex h-11 items-center gap-4 border-t border-line px-5"
          >
            <div className={`h-4 w-1/3 ${BAR}`} />
            <div className={`h-4 w-20 ${BAR}`} />
            <div className={`ml-auto h-4 w-16 ${BAR}`} />
            <div className={`h-4 w-24 ${BAR}`} />
          </div>
        ))}
      </div>
    </div>
  );
}
