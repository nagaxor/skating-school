// The rigged skater drawing: an inline skater in a comic style (thick dark outlines, t-shirt,
// leggings, inline skates). Animated by the .sk-* rules in landing.css; the .sp-* classes are paint
// only and never animate. Rig space: hip at 0,0, knee 0,21, ankle 0,41, shoulder 0,-20, elbow 0,-8,
// neck 0,-23. The skater faces +x.

import { useId } from "react";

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
// Head in profile (open path: nape → skull → forehead → nose → lips → chin → throat). It is left open at the neck so the
// head's outline joins the neck's outline instead of drawing a line across the neck; HEAD_FILL closes it for the fill.
const HEAD = "M-1.45-24.62Q-4.6-25.4-5.4-29.4C-5.9-34.8-1.8-37.6 2.6-36.6C5.6-35.9 6.75-34 6.7-32.4Q6.68-31.75 6.78-31.35Q6.82-30.95 6.55-30.62Q6.72-29.9 7.02-29.3C7.3-28.8 7.66-28.6 7.66-28.24C7.66-28.02 7.5-27.96 7.3-27.98Q7.12-27.99 6.98-27.8Q7.08-27.62 7.2-27.36Q7.24-27.18 6.98-27.06Q7.16-26.9 7.08-26.68Q6.98-26.45 6.72-26.28Q6.62-26.1 6.72-25.85Q6.92-25.5 6.75-25.15Q6.45-24.75 5.6-24.62Q4-24.45 2.6-24.25";
const HEAD_FILL = HEAD + "Z";
// the visible eyeball in profile: outer corner at the back, cornea at the front
const EYE = "M4.95-30.52Q5.45-30.98 5.98-30.84Q6.12-30.76 6.15-30.56Q6.12-30.38 5.96-30.3Q5.45-30.22 4.95-30.52Z";
// Helmet strap geometry: flat webbing pulled straight between its anchors. The front strap leaves the shell at the
// temple and runs down in front of the ear, the rear strap leaves the back of the shell and runs forward under the ear;
// both meet in a slider below the earlobe, and the chin strap runs from there along the underside of the jaw and tucks
// under the chin. Each run is a band (quad) with a lit edge (towards the front/top) and a shaded edge.
const STRAP_W = 0.55;
const SLIDER = [-0.4, -26.55];
const STRAP_RUNS = [
  [[2.4, -32.9], SLIDER],
  [[-4.6, -29.85], SLIDER],
  [SLIDER, [5.2, -24.3]],
];
const f3 = (v) => Math.round(v * 1000) / 1000;
const pt = ([x, y]) => `${f3(x)} ${f3(y)}`;
// the run a→b shifted sideways by `off` (positive = the lit side)
const strapSide = ([ax, ay], [bx, by], off) => {
  const len = Math.hypot(bx - ax, by - ay), nx = (by - ay) / len, ny = -(bx - ax) / len;
  return [[ax + nx * off, ay + ny * off], [bx + nx * off, by + ny * off]];
};
const strapLines = (off) => STRAP_RUNS.map(([a, b]) => { const [p, q] = strapSide(a, b, off); return `M${pt(p)}L${pt(q)}`; }).join("");
const STRAP = STRAP_RUNS.map(([a, b]) => {
  const [a1, b1] = strapSide(a, b, STRAP_W / 2), [a2, b2] = strapSide(a, b, -STRAP_W / 2);
  return `M${pt(a1)}L${pt(b1)}L${pt(b2)}L${pt(a2)}Z`;
}).join("");
const STRAP_LIT = strapLines(STRAP_W / 2 - 0.07);
const STRAP_DARK = strapLines(-(STRAP_W / 2 - 0.06));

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
  // Gradient and clip ids are unique to each drawing. A page holds several skaters (navbar rider, hero, programs
  // rider) and url(#id) resolves to the first element with that id; when that one sits under display:none (the
  // navbar rider on phones) Chrome paints nothing, which left the hero's face and helmet see-through.
  const uid = "sk" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const id = (name) => `${uid}-${name}`;
  const url = (name) => `url(#${uid}-${name})`;
  return (
    <svg viewBox={viewBox} className={`skater block text-slate-300 dark:text-slate-500 ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id={id("fade")} gradientUnits="userSpaceOnUse" x1="10" x2="230" y1="0" y2="0">
          <stop offset="0" stopColor="currentColor" stopOpacity="0" />
          <stop offset="0.25" stopColor="currentColor" />
          <stop offset="0.75" stopColor="currentColor" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id("helmet")} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="-39" y2="-29">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#B9C3D2" />
        </linearGradient>
        {/* face painting: skin lit from the front, soft highlight / shadow / blush spots, head and eye clips */}
        <linearGradient id={id("skin")} gradientUnits="userSpaceOnUse" x1="7" y1="-31.5" x2="-1.5" y2="-25.5">
          <stop offset="0" stopColor="#D39769" />
          <stop offset="0.55" stopColor="#C78A5D" />
          <stop offset="1" stopColor="#B4764A" />
        </linearGradient>
        <radialGradient id={id("glow")}>
          <stop offset="0" stopColor="#F8D4AC" stopOpacity="0.75" />
          <stop offset="1" stopColor="#F8D4AC" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id("dim")}>
          <stop offset="0" stopColor="#5E3018" stopOpacity="0.42" />
          <stop offset="1" stopColor="#5E3018" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id("blush")}>
          <stop offset="0" stopColor="#D8705A" stopOpacity="0.28" />
          <stop offset="1" stopColor="#D8705A" stopOpacity="0" />
        </radialGradient>
        {/* shadow under the jaw: runs across the jawline (perpendicular to it), clear above it, darker towards the neck */}
        <linearGradient id={id("jaw")} gradientUnits="userSpaceOnUse" x1="2.556" y1="-25.639" x2="2.129" y2="-24.572">
          <stop offset="0" stopColor="#5E3018" stopOpacity="0" />
          <stop offset="0.15" stopColor="#5E3018" stopOpacity="0.18" />
          <stop offset="1" stopColor="#5E3018" stopOpacity="0.34" />
        </linearGradient>
        <clipPath id={id("head")}><path d={HEAD_FILL} /></clipPath>
        <clipPath id={id("eye")}><path d={EYE} /></clipPath>
      </defs>

      {!travel && (
        <>
          <g className="sk-speed" stroke="currentColor" strokeLinecap="round">
            <line x1="40" y1="70" x2="72" y2="70" className="sk-line sk-l1" />
            <line x1="28" y1="84" x2="66" y2="84" className="sk-line sk-l2" />
            <line x1="46" y1="98" x2="74" y2="98" className="sk-line sk-l3" />
          </g>
          <line x1="10" y1="116.8" x2="230" y2="116.8" stroke={url("fade")} strokeWidth="1.2" strokeLinecap="round" />
          <line x1="10" y1="123" x2="230" y2="123" className="sk-lane" />
        </>
      )}
      <ellipse cx="116" cy="116.6" rx="26" ry="2.2" className="sk-shadow" />

      <g transform="translate(124 72.3) scale(1.12)" className="skater-fig">
        <g className="sk-bob">
          <SkaterLeg back />
          <g className="sk-lean">
            <SkaterArm back />
            {/* t-shirt: rounded back, chest forward, loose hem over the hips; a few folds */}
            <path d={TORSO} className="sp-shirt-fill" />
            <path d="M-5.3 2.2L-4.7-3C-4.7-5-4.9-6.4-5.1-7.6C-5.6-10.4-6.1-13-5.8-15.6Q-5.6-18.4-4.6-20L-3.7-19.4Q-4.5-17.8-4.6-15.4C-4.8-12.8-4.3-10.2-3.9-7.6L-3.6-3L-4.1 2.5Z" className="sp-shirt-shade" />
            <path d="M-2-8Q0.8-9.4 3.6-8.4M-2.4-3.6Q0.4-4.8 3-4M1-17Q3-17.8 4.8-16.8" className="sp-fold" />
            <path d={TORSO} className="sp-outline" />
            {/* neck (its top hides under the head, and only its sides and bottom are outlined, so the head's outline runs
                straight into it), then the white crew-neck trim */}
            <path d="M-1.6-20.6L-1.45-25H2.6L2.4-20.6Z" className="sp-skin-fill" />
            <path d="M-1.45-25L-1.6-20.6H2.4L2.6-25" className="sp-outline" />
            <path d="M-1.4-23.6Q0.6-22.4 2.5-23.8L2.6-24.8H-1.4Z" className="sp-skin-shade" />
            <path d="M-2-22.4Q0.6-20.8 3.4-22.6L3.1-23.7Q0.6-22-1.7-23.5Z" className="sp-trim" />
            <g className="sk-head-g">
              {/* chin-strap buckle under the chin, drawn behind the head so only the part below the chin shows */}
              <g transform="rotate(22 4.7 -24.3)">
                <rect x="4.05" y="-24.65" width="1.3" height="0.7" rx="0.2" className="sp-slider" />
                <path d="M4.25-24.12H5.15" className="sp-slider-hi" />
              </g>
              {/* skin, then soft shading: the side of the face turning away near the ear, eye socket, behind the nose wing,
                  under the nose and lower lip, and the shadow under the jaw */}
              <path d={HEAD_FILL} fill={url("skin")} />
              <ellipse cx="5.5" cy="-30.85" rx="0.95" ry="0.5" fill={url("dim")} />
              <ellipse cx="6.5" cy="-28.2" rx="0.3" ry="0.35" fill={url("dim")} />
              <ellipse cx="7.02" cy="-27.72" rx="0.22" ry="0.1" fill={url("dim")} />
              <ellipse cx="6.68" cy="-26.2" rx="0.3" ry="0.17" fill={url("dim")} />
              <ellipse cx="6.3" cy="-27" rx="0.2" ry="0.2" fill={url("dim")} />
              <rect x="-7" y="-29" width="15" height="5" clipPath={url("head")} fill={url("jaw")} />
              {/* cheek blush and highlights: forehead, brow, nose bridge and tip, cheekbone, lips, chin */}
              <ellipse cx="4.3" cy="-28.5" rx="1.2" ry="0.8" fill={url("blush")} />
              <ellipse cx="5.9" cy="-32.0" rx="0.8" ry="0.3" fill={url("glow")} />
              <ellipse cx="6.5" cy="-31.25" rx="0.25" ry="0.2" fill={url("glow")} />
              <ellipse cx="6.84" cy="-29.62" rx="0.18" ry="0.5" transform="rotate(-32 6.84 -29.62)" fill={url("glow")} />
              <ellipse cx="7.42" cy="-28.32" rx="0.26" ry="0.2" fill={url("glow")} />
              <ellipse cx="4.7" cy="-29.5" rx="0.9" ry="0.38" fill={url("glow")} className="sp-glow-soft" />
              <ellipse cx="7.12" cy="-27.55" rx="0.14" ry="0.14" fill={url("glow")} />
              <ellipse cx="6.55" cy="-25.55" rx="0.32" ry="0.32" fill={url("glow")} />
              {/* lips: upper lip a shade darker (it faces down), lower lip lit, mouth line with a slight smile at the corner */}
              <path d="M7.22-27.38Q7.25-27.18 6.98-27.07Q6.62-27.03 6.28-27.03Q6.72-27.2 7.22-27.38Z" className="sp-lip-u" />
              <path d="M6.98-27.05Q7.17-26.9 7.08-26.68Q6.99-26.47 6.76-26.42Q6.52-26.62 6.3-26.98Q6.66-27 6.98-27.05Z" className="sp-lip-l" />
              <ellipse cx="6.98" cy="-26.76" rx="0.16" ry="0.08" fill={url("glow")} />
              <path d="M6.98-27.06Q6.62-27.02 6.27-27.06" className="sp-mouth-l" />
              <path d="M6.34-27.16Q6.22-27.06 6.3-26.93" className="sp-fine" />
              {/* nose: wing crease and nostril */}
              <path d="M7.02-28.62Q6.64-28.62 6.6-28.3Q6.6-28.1 6.72-28" className="sp-fine sp-fine-soft" />
              <path d="M7.06-27.92Q7.26-28.04 7.44-28Q7.26-27.93 7.06-27.92Z" className="sp-nostril sp-nostril-soft" />
              {/* eye in profile: eyeball shaded under the lid, a narrow iris with a catchlight, dark lash line with lashes,
                  lid crease and lower lid; then the brow, thickest at the front */}
              <path d={EYE} className="sp-sclera" />
              <g clipPath={url("eye")}>
                <path d="M4.9-30.5Q5.45-30.98 6-30.84Q6.14-30.76 6.2-30.6Q5.6-30.66 4.9-30.5Z" className="sp-sclera-sh" />
                <ellipse cx="5.96" cy="-30.56" rx="0.19" ry="0.27" className="sp-iris" />
                <circle cx="6.04" cy="-30.66" r="0.055" className="sp-eye-hi" />
              </g>
              <path d="M4.9-30.5Q5.45-31.02 6-30.86Q6.13-30.8 6.22-30.7" className="sp-lash" />
              <path d="M6.08-30.84L6.34-30.95M5.93-30.9L6.15-31.06M5.77-30.94L5.95-31.12" className="sp-lashes" />
              <path d="M5.02-30.72Q5.5-31.14 6.05-31.02M5-30.47Q5.5-30.2 5.97-30.3" className="sp-fine" />
              <path d="M4.35-31.42Q5.1-31.84 5.85-31.8Q6.3-31.74 6.52-31.56Q6.54-31.4 6.38-31.38Q5.9-31.48 5.12-31.5Q4.7-31.47 4.35-31.42Z" className="sp-brow-f" />
              {/* short hair under the helmet: nape and temple with a sideburn, a few strands */}
              <g clipPath={url("head")}>
                <path d="M-7.2-32.2L-2.5-32.2Q-2.62-30.9-2.75-29.9Q-2.95-28.7-3.5-27.95Q-4.05-27.3-4.75-27L-7.2-26.6Z" className="sp-hair-s" />
                <path d="M-0.3-32.8L0.25-31.95Q0.4-31.05 0.6-30.5Q0.78-30.34 0.9-30.58Q1-31.18 1.48-31.62Q2.15-32.15 3.15-32.5L3.3-33.3Z" className="sp-hair-s" />
                <path d="M-3.4-31.3Q-3.55-29.8-4.1-28.4M-4.5-31Q-4.75-29.6-5.3-28.3M-3-30.6Q-3.1-29.5-3.5-28.6M1-32.2Q0.8-31.5 0.72-30.8M1.9-32.4Q1.5-32 1.25-31.5" className="sp-strand" />
              </g>
              {/* ear: helix rim, inner fold, antihelix, the dark bowl and canal */}
              <path d="M0.1-31.05C-0.5-31.75-1.6-31.65-1.95-30.75C-2.2-30-2.05-29.1-1.7-28.55C-1.45-28.1-1.25-27.75-0.85-27.7C-0.5-27.65-0.35-27.9-0.3-28.2Q-0.15-28.6 0.05-28.75Q0.15-29.2-0.05-29.5Q0-30.4 0.1-31.05Z" className="sp-ear-p" />
              <path d="M-0.98-29.95Q-1.22-29.3-1.06-28.78Q-0.72-28.52-0.38-28.76Q-0.24-29.3-0.4-29.75Q-0.66-30.06-0.98-29.95Z" className="sp-concha" />
              <circle cx="-0.42" cy="-29.12" r="0.11" className="sp-nostril" />
              <path d="M-0.12-30.88C-0.6-31.36-1.45-31.3-1.7-30.68C-1.88-30.05-1.76-29.35-1.52-28.9" className="sp-fine" />
              <path d="M-1.3-28.85Q-1.48-29.7-1.08-30.35Q-0.88-30.62-0.6-30.7" className="sp-ear-hi" />
              <path d="M0.1-31.05C-0.5-31.75-1.6-31.65-1.95-30.75C-2.2-30-2.05-29.1-1.7-28.55C-1.45-28.1-1.25-27.75-0.85-27.7C-0.5-27.65-0.35-27.9-0.3-28.2" className="sp-ear-ol" />
              <g clipPath={url("head")}>
                {/* the helmet's soft shadow on the forehead and hair */}
                <path d="M-4.9-28.8Q-4.2-31.2-1.4-32Q2.6-33 7.1-32.2" className="sp-rs sp-rs1" />
                <path d="M-4.9-28.8Q-4.2-31.2-1.4-32Q2.6-33 7.1-32.2" className="sp-rs sp-rs2" />
                <path d="M-4.9-28.8Q-4.2-31.2-1.4-32Q2.6-33 7.1-32.2" className="sp-rs sp-rs3" />
                {/* helmet strap (see STRAP_RUNS): soft shadow on the skin, the black webbing, its lit and shaded edges */}
                <path d={STRAP} transform="translate(0.06 0.12)" className="sp-strap-sh" />
                <path d={STRAP} className="sp-strap-band" />
                <path d={STRAP_LIT} className="sp-strap-lit" />
                <path d={STRAP_DARK} className="sp-strap-dark" />
              </g>
              {/* the strap divider (slider) where the three straps meet, below the earlobe: black plastic with a slot */}
              <g transform="rotate(-25 -0.4 -26.55)">
                <rect x="-0.76" y="-27.07" width="0.72" height="1.04" rx="0.22" className="sp-slider" />
                <rect x="-0.56" y="-26.84" width="0.32" height="0.58" rx="0.09" className="sp-slider-slot" />
                <path d="M-0.14-26.9V-26.2" className="sp-slider-hi" />
              </g>
              <path d={HEAD} className="sp-head-ol" />
              {/* white hard shell (reads clearly on the dark page), dark rim, cobalt stripe with a lime pinstripe, vents, shine */}
              <path d="M7.1-32.2C7.5-36.6 4.2-39.2 0.2-39.1C-4.3-39-7.1-35.9-7-31.6Q-6.9-29.6-6.2-28.4L-4.9-28.8Q-4.2-31.2-1.4-32Q2.6-33 7.1-32.2Z" fill={url("helmet")} className="sp-helmet" />
              <path d="M-6.1-29.1Q-4.7-32-1.4-32.8Q2.6-33.7 6.9-33.1" className="sp-helmet-rim" />
              <path d="M6.1-35.6C4.2-38.9-4.1-38.9-6.4-34.2" className="sp-helmet-stripe" />
              <path d="M6.7-34.5C4.8-38.1-4.8-38.2-6.8-33.1" className="sp-helmet-pin" />
              <path d="M-4.3-33.6Q-3.4-34.3-2.4-34.6M0.2-35Q1.3-35.3 2.4-35.2M3.9-35Q4.8-34.8 5.5-34.3" className="sp-helmet-vent" />
              <path d="M1.6-38.2Q4.6-38 5.9-36.4" className="sp-helmet-hi" />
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
