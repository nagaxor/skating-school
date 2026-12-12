// Login showcase backdrop: faint rink lanes with light trails gliding round them, like the glow a
// skate's wheels leave on the floor. No figure, only lime and cobalt streaks at different speeds.
// The box is about the panel's shape and slices to cover it, so the lanes keep their curves and
// pathLength holds for the dashes (non-scaling-stroke would break that). Each trail is four dashes of one lane whose fronts line up: the shortest is the
// bright head, the longer ones fade out behind it as the tail. Motion is CSS (.rt-* in globals.css).

// Each lane: [inset in box units, its trails as [colour, seconds per lap, start offset (0..1 of a lap)]].
// Trails sharing a lane share its speed, so they never catch each other.
const LANES = [
  [5, [["#D4FF24", 11, 0], ["#EEF4FF", 11, 0.5]]],
  [12, [["#8EB4F7", 15, 0.35], ["#D4FF24", 15, 0.85]]],
  [19, [["#D4FF24", 19, 0.7]]],
  [26, [["#2F6BE0", 9, 0.15], ["#8EB4F7", 9, 0.65]]],
];
// The tail: [dash length of 1000, opacity, stroke width in box units (1 unit is about 7.5px)]
const TAIL = [
  [14, 1, 0.34],
  [50, 0.55, 0.28],
  [120, 0.25, 0.22],
  [230, 0.1, 0.17],
];
const TRAILS = LANES.flatMap(([inset, trails], li) => trails.map(([color, secs, start], ti) => ({ key: `${li}-${ti}`, inset, color, secs, start })));
const timing = (t) => ({ animationDuration: `${t.secs}s`, animationDelay: `${-t.start * t.secs}s` });

function lane(inset) {
  // a rounded rink inside the 100 x 116 box (corners a third of the short side, like a roller rink)
  const w = 100 - inset * 2, h = 116 - inset * 2;
  return { x: inset, y: inset, width: w, height: h, rx: Math.min(w, h) * 0.34 };
}

export function RinkTrails({ className = "" }) {
  return (
    <svg viewBox="0 0 100 116" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <defs>
        <filter id="rt-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="0.6" />
        </filter>
        <filter id="rt-flare" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="1.3" />
        </filter>
      </defs>

      {/* the lanes themselves, barely there */}
      {LANES.map(([inset], i) => (
        <rect key={i} {...lane(inset)} className="rt-lane" strokeDasharray={i % 2 ? "0.4 1.2" : undefined} />
      ))}
      {/* centre of the rink: a slowly breathing centre circle that rings the motto, and a fainter outer ring */}
      <circle cx="50" cy="58" r="30" className="rt-mark" strokeDasharray="0.4 1.2" />
      <circle cx="50" cy="58" r="23" className="rt-mark rt-centre" />

      {/* the trails: a soft blurred copy underneath for the glow, the crisp streak on top */}
      {[true, false].map((glow) => (
        <g key={glow ? "glow" : "line"} filter={glow ? "url(#rt-glow)" : undefined}>
          {TRAILS.map((t) =>
            TAIL.map(([len, op, sw]) => (
              <rect
                key={`${t.key}-${len}`}
                {...lane(t.inset)}
                pathLength="1000"
                className="rt-trail"
                stroke={t.color}
                strokeOpacity={op}
                strokeWidth={glow ? sw * 3 : sw}
                strokeDasharray={`${len} ${1000 - len}`}
                style={{ "--l": `${len}px`, ...timing(t) }}
              />
            ))
          )}
        </g>
      ))}
      {/* comet heads: a wide flare in the trail's colour with a white-hot core */}
      {TRAILS.map((t) => (
        <g key={`h-${t.key}`}>
          <rect {...lane(t.inset)} pathLength="1000" className="rt-trail" stroke={t.color} strokeWidth="1.4" strokeOpacity="0.7"
            strokeDasharray="5 995" filter="url(#rt-flare)" style={{ "--l": "5px", ...timing(t) }} />
          <rect {...lane(t.inset)} pathLength="1000" className="rt-trail" stroke="#FFFFFF" strokeWidth="0.32"
            strokeDasharray="3 997" style={{ "--l": "3px", ...timing(t) }} />
        </g>
      ))}
    </svg>
  );
}
