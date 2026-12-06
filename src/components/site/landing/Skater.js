// The rigged skater drawing: an inline skater in a comic style (thick dark outlines, t-shirt,
// leggings, inline skates). Animated by the .sk-* rules in landing.css; the .sp-* classes are paint
// only and never animate. Rig space: hip at 0,0, knee 0,21, ankle 0,41, shoulder 0,-20, elbow 0,-8,
// neck 0,-23. The skater faces +x.

// Inline wheel: lime urethane, its bottom on the rig floor line (y 8.5) that the leg keyframes are
// solved against. The axle hides behind the frame's boss; a groove across the tyre spins so the wheel
// visibly rolls (the frame covers its middle, so only its ends show, on the tyre).
export const WHEEL_R = 2.15;
export const WHEEL_Y = 8.5 - WHEEL_R;
export const WHEEL_X = [-3.9, 0.7, 5.3, 9.9];

function Wheel({ x }) {
  return (
    <g>
      <circle cx={x} cy={WHEEL_Y} r={WHEEL_R} className="sk-wheel" />
      <line x1={x - 1.85} y1={WHEEL_Y} x2={x + 1.85} y2={WHEEL_Y} className="sk-spoke" style={{ transformOrigin: `${x}px ${WHEEL_Y}px` }} />
    </g>
  );
}

// The frame's side plate (skate space): straight along the sole from heel to toe, hiding the top of
// every wheel; it comes down round each axle in a round boss, with a shallow arch between bosses, as
// on a real aluminium frame. Built from WHEEL_X at module load (deterministic, so SSR-safe).
export const FRAME = (() => {
  const R = 0.9, top = 3.2, archY = 4.5, f = (n) => +n.toFixed(2);
  const y = f(WHEEL_Y), dx = f(R * Math.cos(Math.PI / 6)), up = f(WHEEL_Y - R / 2); // boss meets arch 30° above the axle
  const last = WHEEL_X.length - 1, rear = f(WHEEL_X[0] - R), front = f(WHEEL_X[last] + R);
  let d = `M${f(rear + 0.55)} ${top}H${f(front - 1.4)}Q${front} ${top} ${front} ${f(top + 1.4)}V${y}`;
  for (let i = last; i >= 0; i--) {
    d += `A${R} ${R} 0 1 1 ${i === 0 ? `${rear} ${y}` : `${f(WHEEL_X[i] - dx)} ${up}`}`;
    if (i > 0) d += `Q${f((WHEEL_X[i] + WHEEL_X[i - 1]) / 2)} ${archY} ${f(WHEEL_X[i - 1] + dx)} ${up}`;
  }
  return d + `V${f(top + 0.55)}Q${rear} ${top} ${f(rear + 0.55)} ${top}Z`;
})();

// The skate's shapes, shared with the front view (SkaterFront.js). Foot parts are in skate space (ankle at
// 0,0); the liner and the hinged cuff in shin space (ankle at 0,41).
export const SKATE = {
  boot: "M-4.7-0.8Q-4.4-3-2.2-3.3L1.4-3.9C3.6-3.2 5.8-1.8 8.4-1Q10.9-0.3 11 1.6Q11 3.4 9.6 3.5H-4.4Q-5 3.3-5 2.2Q-5 0.4-4.7-0.8Z",
  toecap: "M7.6-1.2Q10.9-0.3 11 1.6Q11 3 10 3.4H7.9Q8.6 0.8 7.6-1.2Z",
  sole: "M-4.95 2.4H10.95Q10.8 3.4 9.6 3.5H-4.4Q-5 3.3-4.95 2.4Z",
  stripe: "M4.2 1.2Q6.6 0.6 8.6 1.4",
  strap: "M5-2.3L6.6-1.6L6 1.4L4.4 1Z",
  frameHi: "M-4.4 4.1H10.1",
  liner: "M-3.4 32.4Q0.4 31.2 3.8 32L4 38.6Q4 41.4 2.4 43.4A3.4 3.4 0 0 1-3.4 41Z",
  linerHi: "M-2.6 32.5Q0.4 31.7 3.2 32.3M3.3 33L3.5 37.6",
  cuff: "M-4 32.6Q-2.2 32-0.2 32.6C0.4 35 1.2 37.4 2.22 39.14A2.9 2.9 0 1 1-2.89 41.25C-3.4 38.6-4.2 35.4-4 32.6Z",
  cuffOutline: "M2.22 39.14C1.2 37.4 0.4 35-0.2 32.6Q-2.2 32-4 32.6C-4.2 35.4-3.4 38.6-2.89 41.25",
  cuffStripe: "M-3.3 33.4C-3.2 35.8-3 37.8-2.4 39.4",
  cuffStrap: "M-0.4 34.5L4.2 33.9L4.3 35.4L-0.3 36Z",
};

// The inline skate, part 1 (skate space, ankle at 0,0): wheels, the frame with an axle bolt on each
// boss, and the hard shell of the foot: square heel, toe cap, sole, an instep strap with its buckle.
function SkateFoot() {
  return (
    <g transform="translate(0 41)">
      {WHEEL_X.map((x) => <Wheel key={x} x={x} />)}
      <path d={FRAME} className="sp-frame" />
      <path d={SKATE.frameHi} className="sp-frame-hi" />
      {WHEEL_X.map((x) => <circle key={x} cx={x} cy={WHEEL_Y} r="0.48" className="sp-bolt" />)}
      <path d={SKATE.boot} className="sp-boot" />
      <path d={SKATE.toecap} className="sp-toecap" />
      <path d={SKATE.sole} className="sp-sole" />
      <path d={SKATE.stripe} className="sp-boot-stripe" />
      <path d={SKATE.strap} className="sp-strap" />
      <rect x="5.1" y="-0.6" width="1.5" height="1.6" rx="0.3" transform="rotate(14 5.85 0.2)" className="sp-buckle" />
    </g>
  );
}

// One leg, drawn in rig space (hip at 0,0). The thigh swings at the hip, the shin at the knee and the
// skate at the ankle; the keyframes are solved with inverse kinematics so the planted skate stays flat on
// the floor. `back` = the far leg. Tight leggings; the inline boot's liner and hinged cuff are drawn in
// shin space (the cuff pivots at the ankle, as on a real skate), the shell and frame in skate space.
const THIGH = "M-4.3-2.4C-5.7 1.6-5.1 6.4-4.2 11C-3.6 15-3.4 18.4-3.1 21A3.1 3.1 0 0 0 3.1 21C3.7 17.6 4.9 13 5.1 8C5.3 3.6 4.7 0.4 3.9-2.8Q0-4.2-4.3-2.4Z";
const SHIN = "M-3.1 21A3.1 3.1 0 0 1 3.1 21C3.1 24.4 2.8 28 2.5 31.4L2.4 36H-2.3L-2.5 33.4C-4.7 30-5 25.4-3.1 21Z";

function SkaterLeg({ back }) {
  return (
    <g className={`sk-thigh ${back ? "sk-back" : ""}`}>
      {/* Outlines first, fills after (the thigh's fill last of all), so the bent knee shows one smooth
          contour instead of two overlapping joint circles. */}
      <path d={THIGH} className="sp-pants-ol" />
      <g className="sk-shin">
        <path d={SHIN} className="sp-pants-ol" />
        <path d={SHIN} className="sp-pants" />
        {/* shin: calf behind, straight shinbone in front, tucked into the boot */}
        <path d="M-4.5 25.4C-4.6 29-3.8 31.4-2.5 33.4L-2.3 36H-1.1C-2.4 31.6-2.8 28.4-2.6 25.4Z" className="sp-shade" />
        {/* liner: the padded inner boot, showing above and in front of the cuff */}
        <path d={SKATE.liner} className="sp-liner" />
        <path d={SKATE.linerHi} className="sp-liner-hi" />
        <g className="sk-skate">
          <SkateFoot />
        </g>
        {/* hard cuff: a C that wraps the back of the ankle and hinges at the ankle; the liner shows in front.
            Its round lower part (always inside the shell's outline) has no outline, so cuff and shell read as
            one boot. */}
        <path d={SKATE.cuff} className="sp-boot-fill" />
        <path d={SKATE.cuffOutline} className="sp-outline" />
        <path d={SKATE.cuffStripe} className="sp-boot-stripe" />
        <path d={SKATE.cuffStrap} className="sp-strap" />
        <rect x="-1.9" y="34" width="1.8" height="2.4" rx="0.35" className="sp-buckle" />
      </g>
      <path d={THIGH} className="sp-pants" />
      {/* thigh: glute and hamstring behind, quad in front; the crease behind the knee */}
      <path d="M-4.3-2.4C-5.7 1.6-5.1 6.4-4.2 11C-3.8 13.6-3.6 15.8-3.5 18L-2.2 18C-2.4 13-2.6 6-1.8-3.2Z" className="sp-shade" />
      <path d="M2 1.8Q3.8 8.4 2.8 13.6M-2.9 19.4Q-2 21.2-2.7 22.8" className="sp-crease" />
      {/* knee guard: strap round the lower thigh; the pad itself rides on the shin (second shin group, drawn
          after the thigh so the thigh never covers it) and wraps the front of the knee whatever the bend */}
      <path d="M-3.6 16.3L3.9 15.9L3.8 17.4L-3.5 17.8Z" className="sp-strap" />
      <g className="sk-shin">
        <path d="M-4.8 24.3L2.9 24.7L2.9 26.1L-4.9 25.8Z" className="sp-strap" />
        <path d="M-0.4 16.8Q4.4 15.8 5.2 20.6Q5.6 25.2 1.2 26.6L-0.2 26.2Q1.2 21.4-0.4 16.8Z" className="sp-pad" />
        <path d="M0.8 17.7Q4.2 17 4.6 20.8Q4.8 24.4 1.8 25.4Q2.6 21.2 0.8 17.7Z" className="sp-cap" />
        <path d="M1.7 18.8Q2.7 21.4 2.3 24.2" className="sp-cap-line" />
      </g>
    </g>
  );
}

// One arm, a child's: slim and smooth (no muscle definition), the upper arm barely tapering to the elbow,
// the forearm slimmer still at the wrist, then a small relaxed hand seen from the back: knuckles, curled
// fingers, the thumb in front. It comes out of a loose short sleeve. Elbow and wrist ends are round about
// their pivots, and every part is outlined first and filled after (the upper arm last), so the bends show
// one contour instead of joint rings.
const UPPER_ARM = "M-1.9-19.6C-1.85-16.6-1.75-13.6-1.6-11.2Q-1.45-9.4-1.4-8A1.4 1.4 0 0 0 1.4-8Q1.55-9.8 1.75-11.6C1.95-14 2-16.8 1.95-19.6Z";
const FOREARM = "M-1.4-8A1.4 1.4 0 0 1 1.4-8C1.6-6.6 1.5-4.8 1.3-3.4C1.15-2.2 1.05-1.1 1-0.2H-1C-1.05-1.4-1.2-2.8-1.3-4.2C-1.4-5.6-1.45-6.8-1.4-8Z";
const HAND = "M-1-0.4C-1.3 0.6-1.45 1.5-1.35 2.4C-1.35 3.4-1.25 4.2-0.85 4.7Q-0.3 5.15 0.3 4.75C0.65 4.45 0.7 3.9 0.7 3.5Q1.15 3.75 1.6 3.65Q2.15 3.45 2 2.85C1.9 2.3 1.75 1.6 1.4 0.9Q1.2 0.35 1-0.4Z";

function SkaterArm({ back }) {
  return (
    <g className={`sk-upper-arm ${back ? "sk-back" : ""}`}>
      <path d={UPPER_ARM} className="sp-skin-ol" />
      <g className="sk-forearm">
        <path d={FOREARM} className="sp-skin-ol" />
        <path d={HAND} className="sp-skin-ol" />
        <path d={FOREARM} className="sp-skin-fill" />
        <path d={HAND} className="sp-skin-fill" />
        {/* knuckles, a finger gap and the thumb's edge */}
        <path d="M-1.35 2.5Q-0.4 2.2 0.65 2.6M-0.5 2.75Q-0.45 3.7-0.1 4.5M0.7 3.5Q1.05 3 1.65 3" className="sp-finger" />
      </g>
      <path d={UPPER_ARM} className="sp-skin-fill" />
      <path d="M-3-20.6Q0-24.9 3.05-20.6L3.15-15Q0-14.1-3.05-14.8Z" className="sp-sleeve" />
      <path d="M-3.05-14.8Q0-14.1 3.15-15L3.12-16.1Q0-15.2-3.02-15.9Z" className="sp-trim" />
    </g>
  );
}

// Shirt and head outlines. Shapes with shading are drawn fill first, then shading, then the outline on top,
// so the shading never tints the outline.
const TORSO = "M-5.3 2.2L-4.7-3C-4.7-5-4.9-6.4-5.1-7.6C-5.6-10.4-6.1-13-5.8-15.6Q-5.6-18.4-4.6-20Q-3.4-22.4-1.6-22.8H2.8Q4.6-22.4 5.3-20.4C6.3-18.6 6.8-16.6 6.6-14.6C6.4-11.6 5.7-9.4 5.3-7.6L5-3L5.3 1.6Q0.2 3.4-5.3 2.2Z";
const HEAD = "M-5.3-29C-5.7-34.6-1.5-37.1 2.4-36.1C5.6-35.2 6.7-32.6 6.6-30.4L7.9-28.3L6.8-27.7Q7-26.7 6.3-26Q6.1-24.4 4.4-24Q1.4-23.4-0.6-24.6Q-4.6-25.4-5.3-29Z";

// The t-shirt's lower part, repeated over the near thigh (which is drawn after the torso), so the shirt
// hem sits on top of the hip. It starts at y -7.6, above the highest point the thigh reaches at any hip
// angle. Fill, shading and folds match the torso; only the outer edges are outlined.
function ShirtHem() {
  return (
    <>
      <path d="M-5.1-7.6H5.3L5-3L5.3 1.6Q0.2 3.4-5.3 2.2L-4.7-3C-4.7-5-4.9-6.4-5.1-7.6Z" className="sp-shirt-fill" />
      <path d="M-5.1-7.6H-3.9L-3.6-3L-4.1 2.5L-5.3 2.2L-4.7-3C-4.7-5-4.9-6.4-5.1-7.6Z" className="sp-shirt-shade" />
      <path d="M-2.4-3.6Q0.4-4.8 3-4" className="sp-fold" />
      <path d="M-5.1-7.6C-4.9-6.4-4.7-5-4.7-3L-5.3 2.2Q0.2 3.4 5.3 1.6L5-3L5.3-7.6" className="sp-outline" />
    </>
  );
}

// The skater itself. Stationary mode (the default) draws a floor line with marks
// streaming past; `travel` mode leaves the floor out so the figure can be moved
// along a track by its container. Draws straight on the page background and picks
// up the theme colours via currentColor.
export function SkaterScene({ travel = false, className = "", viewBox = "0 30 240 100" }) {
  return (
    <svg viewBox={viewBox} className={`skater block text-slate-300 dark:text-slate-500 ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id="sk-fade" gradientUnits="userSpaceOnUse" x1="10" x2="230" y1="0" y2="0">
          <stop offset="0" stopColor="currentColor" stopOpacity="0" />
          <stop offset="0.25" stopColor="currentColor" />
          <stop offset="0.75" stopColor="currentColor" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>

      {!travel && (
        <>
          <g className="sk-speed" stroke="currentColor" strokeLinecap="round">
            <line x1="40" y1="70" x2="72" y2="70" className="sk-line sk-l1" />
            <line x1="28" y1="84" x2="66" y2="84" className="sk-line sk-l2" />
            <line x1="46" y1="98" x2="74" y2="98" className="sk-line sk-l3" />
          </g>
          <line x1="10" y1="116.8" x2="230" y2="116.8" stroke="url(#sk-fade)" strokeWidth="1.2" strokeLinecap="round" />
          <line x1="10" y1="123" x2="230" y2="123" className="sk-lane" />
        </>
      )}
      <ellipse cx="116" cy="116.6" rx="26" ry="2.2" className="sk-shadow" />

      <g transform="translate(124 72.3) scale(1.12)">
        <g className="sk-bob">
          <SkaterLeg back />
          <g className="sk-lean">
            <SkaterArm back />
            {/* t-shirt: rounded back, chest forward, loose hem over the hips; a few folds */}
            <path d={TORSO} className="sp-shirt-fill" />
            <path d="M-5.3 2.2L-4.7-3C-4.7-5-4.9-6.4-5.1-7.6C-5.6-10.4-6.1-13-5.8-15.6Q-5.6-18.4-4.6-20L-3.7-19.4Q-4.5-17.8-4.6-15.4C-4.8-12.8-4.3-10.2-3.9-7.6L-3.6-3L-4.1 2.5Z" className="sp-shirt-shade" />
            <path d="M-2-8Q0.8-9.4 3.6-8.4M-2.4-3.6Q0.4-4.8 3-4M1-17Q3-17.8 4.8-16.8" className="sp-fold" />
            <path d={TORSO} className="sp-outline" />
            {/* neck, then the white crew-neck trim */}
            <path d="M-1.6-20.6L-1.4-24.8H2.6L2.4-20.6Z" className="sp-skin" />
            <path d="M-1.4-23.6Q0.6-22.4 2.5-23.8L2.6-24.8H-1.4Z" className="sp-skin-shade" />
            <path d="M-2-22.4Q0.6-20.8 3.4-22.6L3.1-23.7Q0.6-22-1.7-23.5Z" className="sp-trim" />
            <g className="sk-head-g">
              {/* head in profile: skull, brow, nose, lips, chin and jaw */}
              <path d={HEAD} className="sp-skin-fill" />
              <path d="M-5.3-29Q-4.6-25.4-0.6-24.6Q1.4-23.4 4.4-24Q2.4-24.6 1-26.4Q-3.4-26.6-5.3-29Z" className="sp-skin-shade" />
              <path d={HEAD} className="sp-outline" />
              {/* short spiky hair, swept back by the speed; sideburn in front of the ear */}
              <path d="M-5.4-27.6Q-6.8-30.4-6.2-33.2L-8-33.6L-6-35L-7.4-36.6L-4.6-36.6L-5.4-38.4L-2.4-37.6L-2.2-39.2L0.4-37.8L1.4-39L2.8-37.2L4.8-37.4L4.8-36Q6.6-35 6.8-33.4Q5.8-33.8 4.6-33Q3-33 2-32Q0.8-30.6 0.6-29.8L0.4-27.6Q-1.6-27-3.2-26.9Q-4.4-27-5.4-27.6Z" className="sp-hair" />
              <path d="M-4.2-34.6Q-2-36 0.6-35.6M-5-31.6Q-3.4-33-1.2-33" className="sp-hair-hi" />
              <ellipse cx="-1" cy="-29" rx="1.15" ry="1.65" className="sp-ear" />
              <path d="M-1.4-30.2Q-0.4-29.6-1-28" className="sp-ear-in" />
              <path d="M4-30.8Q4.7-31.4 5.4-30.9Q4.8-30.5 4-30.8Z" className="sp-eye" />
              <path d="M3.6-32.1Q4.7-32.7 5.9-32.1" className="sp-brow" />
              <path d="M6.3-26.6L5.4-26.5" className="sp-mouth" />
            </g>
          </g>
          <SkaterLeg />
          <g className="sk-lean">
            <ShirtHem />
            <SkaterArm />
          </g>
        </g>
      </g>
    </svg>
  );
}
