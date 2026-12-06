import { FRAME, SKATE, WHEEL_R, WHEEL_X, WHEEL_Y } from "./Skater";

// The skater seen from the front, sitting on the floor with both legs stretched out in a V: where the
// login showcase's skater ends up (LoginSkater turns the side-view rig of Skater.js into this one as it
// sits down). Same comic paint (.sp-*) and the same rig space as Skater.js: hips at 0,0, y down; here the
// hips sit 34.4 below the standing rig's, so the seat rests on the same floor line. The camera looks down a
// little, so the legs come toward the viewer and the skates, toes up, show their inner side and their
// soles. Poses and idle motion are CSS (.sf-* in landing.css); each animated group pivots at its joint.

const f2 = (n) => +n.toFixed(2);

// An SVG arc (endpoint form) as cubic curves (SVG spec, appendix F.6.5), so it can be mapped below.
function arcToCubics(x1, y1, rx, ry, rot, large, sweep, x2, y2) {
  const p = (rot * Math.PI) / 180, c = Math.cos(p), s = Math.sin(p);
  const hx = (x1 - x2) / 2, hy = (y1 - y2) / 2;
  const xp = c * hx + s * hy, yp = -s * hx + c * hy;
  const l = (xp * xp) / (rx * rx) + (yp * yp) / (ry * ry);
  if (l > 1) { rx *= Math.sqrt(l); ry *= Math.sqrt(l); }
  let k = Math.sqrt(Math.max(0, (rx * rx * ry * ry - rx * rx * yp * yp - ry * ry * xp * xp) / (rx * rx * yp * yp + ry * ry * xp * xp)));
  if (large === sweep) k = -k;
  const cxp = (k * rx * yp) / ry, cyp = (-k * ry * xp) / rx;
  const cx = c * cxp - s * cyp + (x1 + x2) / 2, cy = s * cxp + c * cyp + (y1 + y2) / 2;
  const ang = (ux, uy, vx, vy) => Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
  const ux = (xp - cxp) / rx, uy = (yp - cyp) / ry;
  const t1 = ang(1, 0, ux, uy);
  let dt = ang(ux, uy, (-xp - cxp) / rx, (-yp - cyp) / ry);
  if (!sweep && dt > 0) dt -= 2 * Math.PI;
  if (sweep && dt < 0) dt += 2 * Math.PI;
  const n = Math.ceil(Math.abs(dt) / (Math.PI / 2) - 1e-9), h = dt / n, e = (4 / 3) * Math.tan(h / 4);
  const at = (t) => [cx + rx * Math.cos(t) * c - ry * Math.sin(t) * s, cy + rx * Math.cos(t) * s + ry * Math.sin(t) * c];
  const tan = (t) => [-rx * Math.sin(t) * c - ry * Math.cos(t) * s, -rx * Math.sin(t) * s + ry * Math.cos(t) * c];
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = t1 + i * h, A = at(a), B = at(a + h), dA = tan(a), dB = tan(a + h);
    out.push([A[0] + e * dA[0], A[1] + e * dA[1], B[0] - e * dB[0], B[1] - e * dB[1], B[0], B[1]]);
  }
  return out;
}

// A path (absolute M L H V C Q A Z, as the paths here are written) through the affine matrix m = [a b c d
// e f] (as SVG's matrix()). Mapping the points rather than transforming the element keeps strokes even.
function mapPath(path, [a, b, c, d, e, f]) {
  const P = (x, y) => `${f2(a * x + c * y + e)} ${f2(b * x + d * y + f)}`;
  const tok = path.match(/[MLHVCQAZ]|-?(?:\d+\.?\d*|\.\d+)/g);
  let out = "", cmd = "", i = 0, x = 0, y = 0, x0 = 0, y0 = 0;
  const n = () => +tok[i++];
  while (i < tok.length) {
    if (/[A-Z]/.test(tok[i])) cmd = tok[i++];
    if (cmd === "M") { x0 = x = n(); y0 = y = n(); out += `M${P(x, y)}`; cmd = "L"; }
    else if (cmd === "L") { x = n(); y = n(); out += `L${P(x, y)}`; }
    else if (cmd === "H") { x = n(); out += `L${P(x, y)}`; }
    else if (cmd === "V") { y = n(); out += `L${P(x, y)}`; }
    else if (cmd === "C") { const q = [n(), n(), n(), n(), n(), n()]; out += `C${P(q[0], q[1])} ${P(q[2], q[3])} ${P(q[4], q[5])}`; x = q[4]; y = q[5]; }
    else if (cmd === "Q") { const q = [n(), n(), n(), n()]; out += `Q${P(q[0], q[1])} ${P(q[2], q[3])}`; x = q[2]; y = q[3]; }
    else if (cmd === "A") {
      const [rx, ry, rot, large, sweep, x2, y2] = [n(), n(), n(), n(), n(), n(), n()];
      for (const q of arcToCubics(x, y, rx, ry, rot, large, sweep, x2, y2)) out += `C${P(q[0], q[1])} ${P(q[2], q[3])} ${P(q[4], q[5])}`;
      x = x2; y = y2;
    } else if (cmd === "Z") { out += "Z"; x = x0; y = y0; cmd = ""; }
    else break;
  }
  return out;
}
const circle = (cx, cy, r) => `M${cx + r} ${cy}A${r} ${r} 0 1 1 ${cx - r} ${cy}A${r} ${r} 0 1 1 ${cx + r} ${cy}Z`;

// How the skate is seen. 3D: x right, y up, z toward the viewer, who looks down by TILT. The leg lies on the
// floor turned out by SPREAD; the skate stands on its heel, toes up and fallen outward by TURN, its sole
// facing down the leg. T, D, S: the profile skate's axes (heel to toe, ankle to wheels, across it toward
// the outside) as seen on screen, y down; the near (inner) side is -S.
const RAD = Math.PI / 180, SPREAD = 28 * RAD, TILT = 25 * RAD, TURN = 35 * RAD, NEAR = 1.15;
const { T, D, S } = (() => {
  const d = [Math.sin(SPREAD), 0, Math.cos(SPREAD)];
  const t = [Math.cos(SPREAD) * Math.sin(TURN), Math.cos(TURN), -Math.sin(SPREAD) * Math.sin(TURN)];
  const s = [t[1] * d[2] - t[2] * d[1], t[2] * d[0] - t[0] * d[2], t[0] * d[1] - t[1] * d[0]];
  const screen = (v) => [v[0], v[2] * Math.sin(TILT) - v[1] * Math.cos(TILT)];
  return { T: screen(t), D: screen(d), S: screen(s) };
})();
// The leg runs down the screen along D (from the hip to the ankle).
const LEG_ANGLE = f2(Math.atan2(D[0], D[1]) / RAD);
// Profile skate space -> screen, for the plane at depth z across the skate (dy shifts shin space to the ankle).
const view = (z, dy = 0) => [T[0], T[1], D[0], D[1], z * S[0] + dy * D[0], z * S[1] + dy * D[1]].map((v) => v * NEAR);

// The skate, all in the ankle's screen-aligned frame. Back to front: sole, wheels (tread, then the inner
// face), the frame's inner plate with its bolts, the boot shell's inner side, then the liner and the cuff.
const FRONT_SKATE = (() => {
  const shell = view(-3), plate = view(-1.3), wheelIn = view(-0.9), shin = view(-3.2, -41);
  // the sole: the boot's underside, between its inner and outer edge (plane y 3.5 of skate space)
  const sole = mapPath("M-5 0C-5-1.6-4.2-2.5-2.6-2.5L5-3C9.4-3 11.1-1.8 11.1 0C11.1 1.8 9.4 3 5 3L-2.6 2.5C-4.2 2.5-5 1.6-5 0Z",
    [T[0], T[1], S[0], S[1], 3.5 * D[0], 3.5 * D[1]].map((v) => v * NEAR));
  // each wheel: its tread is the hull of the inner and outer face (1.8 apart), drawn in skate space
  const det = T[0] * D[1] - T[1] * D[0];
  const w = [(1.8 * (D[1] * S[0] - D[0] * S[1])) / det, (1.8 * (T[0] * S[1] - T[1] * S[0])) / det];
  const wl = Math.hypot(w[0], w[1]), nx = (-w[1] / wl) * WHEEL_R, ny = (w[0] / wl) * WHEEL_R;
  const wheels = WHEEL_X.map((x) => {
    const y = WHEEL_Y, r = WHEEL_R;
    const hull = `M${f2(x + nx)} ${f2(y + ny)}L${f2(x + w[0] + nx)} ${f2(y + w[1] + ny)}A${r} ${r} 0 0 0 ${f2(x + w[0] - nx)} ${f2(y + w[1] - ny)}L${f2(x - nx)} ${f2(y - ny)}A${r} ${r} 0 0 0 ${f2(x + nx)} ${f2(y + ny)}Z`;
    return { tread: mapPath(hull, wheelIn), face: mapPath(circle(x, y, r), wheelIn), hub: mapPath(circle(x, y, 0.95), wheelIn), bolt: mapPath(circle(x, y, 0.48), plate) };
  });
  return {
    sole, wheels,
    frame: mapPath(FRAME, plate), frameHi: mapPath(SKATE.frameHi, plate),
    boot: mapPath(SKATE.boot, shell), toecap: mapPath(SKATE.toecap, shell), soleEdge: mapPath(SKATE.sole, shell),
    stripe: mapPath(SKATE.stripe, shell), strap: mapPath(SKATE.strap, shell),
    // the two buckles: the side view draws them as (rotated) rects, so here they are their corner points
    buckle: mapPath("M5.32-0.76L6.77-0.4L6.38 1.16L4.93 0.8Z", shell),
    liner: mapPath(SKATE.liner, shin), linerHi: mapPath(SKATE.linerHi, shin),
    cuff: mapPath(SKATE.cuff, shin), cuffOutline: mapPath(SKATE.cuffOutline, shin), cuffStripe: mapPath(SKATE.cuffStripe, shin),
    cuffStrap: mapPath(SKATE.cuffStrap, shin), cuffBuckle: mapPath("M-1.9 34H-0.1V36.4H-1.9Z", shin),
  };
})();

function FrontSkate() {
  const k = FRONT_SKATE;
  return (
    <>
      <path d={k.liner} className="sp-liner" />
      <path d={k.linerHi} className="sp-liner-hi" />
      <path d={k.sole} className="sp-sole-f" />
      {k.wheels.map((wh, i) => (
        <g key={i}>
          <path d={wh.tread} className="sp-tread" />
          <path d={wh.face} className="sp-wheel" />
          <path d={wh.hub} className="sp-hub" />
        </g>
      ))}
      <path d={k.frame} className="sp-frame" />
      <path d={k.frameHi} className="sp-frame-hi" />
      {k.wheels.map((wh, i) => <path key={i} d={wh.bolt} className="sp-bolt" />)}
      <path d={k.boot} className="sp-boot" />
      <path d={k.toecap} className="sp-toecap" />
      <path d={k.soleEdge} className="sp-sole" />
      <path d={k.stripe} className="sp-boot-stripe" />
      <path d={k.strap} className="sp-strap" />
      <path d={k.buckle} className="sp-buckle" />
      <path d={k.cuff} className="sp-boot-fill" />
      <path d={k.cuffOutline} className="sp-outline" />
      <path d={k.cuffStripe} className="sp-boot-stripe" />
      <path d={k.cuffStrap} className="sp-strap" />
      <path d={k.cuffBuckle} className="sp-buckle" />
    </>
  );
}

// Leg (the screen-right one, the skater's left), in its own frame: hip at 0,0, the leg along +y to the
// ankle at 0,27.5, its outer edge on +x. Nearer parts are drawn a little bigger.
const LEG = "M-4.6-2C-4.6 4-3.6 9-3.4 13.5C-3.3 16-3.6 18.5-3.5 20.5C-3.4 23-2.8 25.5-2.6 28H2.6C2.8 25 3.4 22 3.5 19.5C3.6 17 4 15.5 3.9 13.5C3.8 10.5 4.9 5 4.9-2Z";

// part "ol" = the outline pass, part "fill" = everything else. Both legs' outlines go down before either
// leg's fill, so where the thighs meet there is no seam.
function FrontLeg({ part }) {
  return (
    <g transform={`translate(3.6 0.5) rotate(${-LEG_ANGLE})`}>
      <g className="sf-leg">
        {part === "ol" ? (
          <>
            <ellipse cx="-2.6" cy="16" rx="2.4" ry="13" className="sf-shadow" />
            <path d={LEG} className="sp-pants-ol" />
          </>
        ) : (
          <>
            <path d={LEG} className="sp-pants" />
            <path d="M-4.6-2C-4.6 4-3.6 9-3.4 13.5C-3.3 16-3.6 18.5-3.5 20.5C-3.4 23-2.8 25.5-2.6 28H-1.3C-1.6 25-2 22-2 19.5C-2 16.5-1.9 13.5-2 10C-2.2 6-2.8 2-3-2Z" className="sp-shade" />
            <path d="M1.8 2Q3.2 6.4 2.6 10.4" className="sp-crease" />
            {/* knee guard: two straps and the pad with its white cap, riding on top of the knee */}
            <path d="M-3.4 10.6Q0.2 9.2 3.9 10.4L3.9 11.4Q0.2 10.2-3.4 11.6Z" className="sp-strap" />
            <path d="M-3.5 17.4Q0 16.2 3.6 17.2L3.6 18.2Q0 17.2-3.5 18.4Z" className="sp-strap" />
            <path d="M0.5 10.4C2.5 10.4 3.4 12.2 3.4 14C3.4 16 2.3 17.8 0.5 17.8C-1.4 17.8-2.4 16-2.4 14C-2.4 12.2-1.5 10.4 0.5 10.4Z" className="sp-pad" />
            <path d="M0.8 11.2C2 11.2 2.6 12.3 2.6 13.6C2.6 14.9 1.9 15.9 0.8 15.9C-0.4 15.9-1 14.9-1 13.6C-1 12.3-0.4 11.2 0.8 11.2Z" className="sp-cap" />
            <path d="M0 12.4Q0.9 11.9 1.8 12.4" className="sp-cap-line" />
            <g transform={`translate(0 27.5) rotate(${LEG_ANGLE})`}>
              <g className="sf-skate">
                <FrontSkate />
              </g>
            </g>
          </>
        )}
      </g>
    </g>
  );
}

// Arm (the screen-right one), its own frame: shoulder at 0,0, the arm straight down +y, propped on the floor
// beside the hip, the hand flat, fingers pointing out. A child's: slim, barely tapering.
const SLEEVE = "M-0.3-2.1Q2.3-2.5 3.2-0.4L3.5 4.4Q1.1 5.5-1.4 4.6Q-0.9 1.2-0.3-2.1Z";
const ARM = "M-1.85 0C-1.82 3.4-1.62 6.6-1.48 9.6C-1.36 12.6-1.18 15.6-1.05 18.4H1.05C1.18 15.6 1.36 12.6 1.48 9.6C1.62 6.6 1.82 3.4 1.85 0Z";
const HAND = "M-1.15 18C-1.4 18.8-2.2 19.2-2.3 20.2Q-2.3 21-1.6 21Q-1.4 21.8-0.6 22.2Q0.4 22.6 1.4 22.4Q2.3 22.2 2.6 21.5Q2.9 20.8 2.3 20.3Q1.6 19.4 1.15 18Z";

function FrontArm({ part }) {
  return (
    <g transform="translate(6.6 -19.4) rotate(-15)">
      <g className="sf-arm">
        {part === "skin" ? (
          <>
            <path d={ARM} className="sp-skin-ol" />
            <path d={HAND} className="sp-skin-ol" />
            <path d={ARM} className="sp-skin-fill" />
            <path d={HAND} className="sp-skin-fill" />
            <path d="M-1.6 21Q-1.1 20.4-0.8 19.6M0.4 22.4L0.6 21.2M1.5 22.2L1.6 21.1" className="sp-finger" />
          </>
        ) : (
          <>
            {/* a set-in sleeve: the seam (a fold line, not an outline) runs from the shoulder point to the armpit */}
            <path d={SLEEVE} className="sp-shirt-fill" />
            <path d="M-0.3-2.1Q-0.9 1.2-1.4 4.6" className="sp-fold" />
            <path d="M-0.3-2.1Q2.3-2.5 3.2-0.4L3.5 4.4" className="sp-outline" />
            <path d="M-1.4 4.6Q1.1 5.5 3.5 4.4L3.45 3.3Q1.1 4.4-1.35 3.5Z" className="sp-trim" />
          </>
        )}
      </g>
    </g>
  );
}

// Mirror a right-side part to the left (CSS rotations mirror with it, so poses stay symmetric).
const Left = ({ children }) => <g transform="scale(-1 1)" className="sf-left">{children}</g>;

const TORSO = "M-2.4-22.8L2.4-22.8Q4.6-22.4 6.1-21.3Q6.9-20.4 6.7-18.4L6.4-15.8C6-12.5 5.6-10 5.7-7.4C5.8-4.6 6.6-1.8 7 1.2Q3.8 4.2 0 4Q-3.8 4.2-7 1.2C-6.6-1.8-5.8-4.6-5.7-7.4C-5.6-10-6-12.5-6.4-15.8L-6.7-18.4Q-6.9-20.4-6.1-21.3Q-4.6-22.4-2.4-22.8Z";
const FACE = "M-5.3-31.4C-5.4-35.6-2.9-37.6 0-37.6C2.9-37.6 5.4-35.6 5.3-31.4C5.3-28.4 4.5-26 2.9-24.8Q1.5-23.8 0-23.8Q-1.5-23.8-2.9-24.8C-4.5-26-5.3-28.4-5.3-31.4Z";
const HAIR = "M-5.5-30.4Q-6.4-32.2-6.2-33.6L-7.6-34.6L-6.3-35.6L-7.2-37.4L-4.9-37.6L-5.2-39.8L-2.8-38.8L-2-40.6L-0.2-39L1.2-40.7L2.4-38.9L4.1-40L4.6-38L6.6-38.2L6-36.2L7.6-35L6.2-33.8Q6.4-32.2 5.5-30.4L5-31.8L4.3-33.6L3.4-34.7L2.6-33.5L1.3-34.9L0.3-33.6L-0.9-34.9L-2-33.6L-3.2-34.7L-4.2-33.5L-4.9-31.8Z";

export function SkaterFront({ className = "", viewBox = "84 30 110 92" }) {
  return (
    <svg viewBox={viewBox} className={`skater block ${className}`} aria-hidden="true">
      <g transform="translate(124 72.3) scale(1.12) translate(0 34.4)">
        <ellipse cx="0" cy="4.4" rx="11" ry="2" className="sf-shadow" />
        <g className="sf-root">
          <g className="sf-upper">
            <FrontArm part="skin" />
            <Left><FrontArm part="skin" /></Left>
          </g>
          <FrontLeg part="ol" />
          <Left><FrontLeg part="ol" /></Left>
          <FrontLeg part="fill" />
          <Left><FrontLeg part="fill" /></Left>
          <g className="sf-upper">
            {/* t-shirt: falls over the lap; shaded on the side away from the light, loose folds at the belly */}
            <path d={TORSO} className="sp-shirt-fill" />
            <path d="M-6.4-15.8C-6-12.5-5.6-10-5.7-7.4C-5.8-4.6-6.6-1.8-7 1.2Q-6 2.2-4.9 2.8C-4.6-1-4.2-4.6-4.3-7.4C-4.4-10-4.7-12.5-5-15.6Z" className="sp-shirt-shade" />
            <path d="M-5.2 0.2Q-4.2-1.6-2.6-2.2M5.1-0.4Q4.4-1.6 3.2-2M3.4-16.4Q4.6-15.2 5-13.4" className="sp-fold" />
            <path d={TORSO} className="sp-outline" />
            <FrontArm part="sleeve" />
            <Left><FrontArm part="sleeve" /></Left>
            {/* neck and the white crew-neck trim */}
            <path d="M-1.9-25.4L-2-22Q0-20.6 2-22L1.9-25.4Z" className="sp-skin" />
            <path d="M-1.95-25.4L-1.98-23.4Q0-22.4 1.98-23.4L1.95-25.4Z" className="sp-skin-shade" />
            <path d="M-2.9-22.7Q0-19 2.9-22.7L2.4-23.5Q0-20.4-2.4-23.5Z" className="sp-trim" />
            <g className="sf-head">
              <ellipse cx="-5.3" cy="-29.9" rx="1.15" ry="1.7" className="sp-ear" />
              <ellipse cx="5.3" cy="-29.9" rx="1.15" ry="1.7" className="sp-ear" />
              <path d="M-5.6-30.6Q-5-29.9-5.5-28.8M5.6-30.6Q5-29.9 5.5-28.8" className="sp-ear-in" />
              <path d={FACE} className="sp-skin-fill" />
              <path d="M-5.3-31.4C-5.3-28.4-4.5-26-2.9-24.8Q-1.5-23.8 0-23.8Q-1.4-24.6-2.2-25.6C-3.6-27.2-4.2-29-4.4-31.4Z" className="sp-skin-shade" />
              <path d={FACE} className="sp-outline" />
              <path d={HAIR} className="sp-hair" />
              <path d="M-3.8-37.2Q-1.2-38.4 1.6-37.8M-4.8-35.6Q-3.2-36.6-1.2-36.4" className="sp-hair-hi" />
              {/* face: brows, eyes with a catchlight, cheeks, nose, an open smile */}
              <path d="M-3.3-32.3Q-2.2-32.9-1.1-32.4M1.1-32.4Q2.2-32.9 3.3-32.3" className="sp-brow" />
              <g className="sf-eyes">
                <ellipse cx="-2.15" cy="-30.1" rx="0.78" ry="1.08" className="sp-eye" />
                <ellipse cx="2.15" cy="-30.1" rx="0.78" ry="1.08" className="sp-eye" />
                <circle cx="-1.9" cy="-30.5" r="0.3" className="sp-eye-hi" />
                <circle cx="2.4" cy="-30.5" r="0.3" className="sp-eye-hi" />
              </g>
              <ellipse cx="-3.6" cy="-27.7" rx="1.15" ry="0.65" className="sp-cheek" />
              <ellipse cx="3.6" cy="-27.7" rx="1.15" ry="0.65" className="sp-cheek" />
              <path d="M-0.5-28.2Q0-27.7 0.5-28.2" className="sp-mouth" />
              <path d="M-1.9-26.5Q0-24.2 1.9-26.5Q0-25.8-1.9-26.5Z" className="sp-lips" />
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}
