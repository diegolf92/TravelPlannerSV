import { Mountain, Sparkles, TreePalm, Waves } from "lucide-react";

const stats = [
  { label: "Volcanoes", value: "20+", icon: Mountain },
  { label: "Pacific beaches", value: "300 km", icon: Waves },
  { label: "Colonial towns", value: "12+", icon: TreePalm },
];

export function Hero() {
  return (
    <section className="space-y-6">
      <div className="inline-flex items-center gap-2 rounded-full border border-navy/10 bg-white px-3.5 py-1.5 text-xs font-medium text-navy/70">
        <Sparkles className="h-3.5 w-3.5 text-electric" strokeWidth={2.25} />
        AI travel planning for El Salvador
      </div>

      <div className="space-y-3">
        <h1 className="max-w-xl text-3xl font-semibold leading-tight tracking-tight text-navy sm:text-4xl">
          Plan your perfect trip to El Salvador
        </h1>
        <p className="max-w-lg text-base leading-relaxed text-navy/60">
          Tell KAI what you&apos;re into — surf, volcanoes, coffee, or
          colonial towns — and get a personalized itinerary built for your
          trip.
        </p>
      </div>

      <div className="flex flex-wrap gap-3 pt-1">
        {stats.map(({ label, value, icon: Icon }) => (
          <div
            key={label}
            className="flex items-center gap-2.5 rounded-xl border border-navy/10 bg-white px-3.5 py-2.5"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-pale text-electric">
              <Icon className="h-4 w-4" strokeWidth={2.25} />
            </span>
            <div className="leading-tight">
              <p className="text-sm font-semibold text-navy">{value}</p>
              <p className="text-[11px] text-navy/50">{label}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
