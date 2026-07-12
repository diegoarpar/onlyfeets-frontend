export default function Slider() {
    return (
      <section className="relative overflow-hidden border-b border-border">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -top-24 left-1/4 h-72 w-72 rounded-full bg-accent/20 blur-3xl" />
          <div className="absolute top-10 right-1/4 h-72 w-72 rounded-full bg-accent-2/10 blur-3xl" />
        </div>

        <div className="relative max-w-5xl mx-auto px-4 py-20 md:py-28 text-center flex flex-col items-center gap-5">
          <span className="eyebrow text-xs font-semibold tracking-[0.2em] uppercase text-accent">
            Welcome
          </span>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-foreground">
            Only <span className="text-accent">Feets</span>
          </h1>
          <p className="max-w-xl text-muted text-base md:text-lg">
            A curated gallery of feet, nails and color — fresh sets updated regularly.
          </p>
        </div>
      </section>
    )
  }
