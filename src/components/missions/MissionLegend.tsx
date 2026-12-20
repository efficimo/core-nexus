export function MissionLegend() {
  return (
    <div className="flex items-start gap-[1.2rem] flex-wrap px-[0.8rem] py-[0.6rem] bg-surface border border-border [clip-path:polygon(0_0,calc(100%-10px)_0,100%_10px,100%_100%,10px_100%,0_calc(100%-10px))] mt-auto w-full max-w-[820px]">
      <div className="flex flex-col gap-[0.4rem]">
        <span className="font-display text-2xs font-bold tracking-ultra text-text-faint uppercase">
          FRONT PROGRESSION
        </span>
        <div className="flex items-center gap-[0.5rem]">
          <span className="font-mono text-xs text-text-faint tracking-wide whitespace-nowrap">
            edge
          </span>
          <div className="flex gap-[3px] items-center">
            {[0.2, 0.4, 0.6, 0.8].map((o) => (
              <span
                key={o}
                className="block w-[6px] h-[6px] bg-accent [transform:rotate(45deg)]"
                style={{ opacity: o }}
              />
            ))}
          </div>
          <span className="font-mono text-xs text-text-faint tracking-wide whitespace-nowrap">
            center
          </span>
        </div>
        <p className="font-mono text-xs text-text-faint m-0 leading-snug max-w-[160px]">
          Directives progress from the edge toward the Core Nexus.
        </p>
      </div>

      <div className="w-px self-stretch bg-border" />

      <div className="flex flex-col gap-[0.4rem]">
        <span className="font-display text-2xs font-bold tracking-ultra text-text-faint uppercase">
          FINAL STATE
        </span>
        <div className="flex items-center gap-[0.3rem]">
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
            <circle cx="10" cy="10" r="9" fill="var(--lime)" fillOpacity="0.15" />
            <polygon points="10,4 16,10 10,16 4,10" fill="var(--lime)" />
            <circle cx="10" cy="10" r="2" fill="white" fillOpacity="0.9" />
          </svg>
          <span className="font-mono text-sm tracking-wide" style={{ color: "var(--connected)" }}>
            Integrated into the Core
          </span>
        </div>
      </div>
    </div>
  );
}
