const CONFETTI_COLORS = ["#D4FF24", "#2F6BE0", "#FFFFFF", "#8EB4F7", "#B9E600", "#1558C9"];

// Little burst of confetti for the finish-line CTA.
export function Confetti({ count = 16 }) {
  return (
    <span className="confetti" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => {
        const angle = (i / count) * Math.PI * 2 + (i % 2 ? 0.2 : -0.1);
        const dist = 34 + (i % 4) * 12;
        return (
          <i
            key={i}
            style={{
              "--dx": `${Math.cos(angle) * dist}px`,
              "--dy": `${Math.sin(angle) * dist - 18}px`,
              "--rot": `${(i * 67) % 360}deg`,
              background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
              animationDelay: `${(i % 3) * 25}ms`,
            }}
          />
        );
      })}
    </span>
  );
}
