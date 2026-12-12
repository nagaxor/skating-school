// Engine of the home page's first-visit intro (markup: IntroCountdown.js, timeline: app/intro.css).
// app/page.js inlines this function's source in a <script nonce> placed before the page content, so it runs
// before the first paint and long before React: the countdown never waits for the JS bundle. Keep it
// self-contained (no imports, no outer variables) and plain ES2019 (no ?. or ??): its source is what ships.
//
// - Shows the intro (html.intro-on) on every full load of the home page (visit or refresh), unless the visitor
//   prefers reduced motion. A client-side navigation back to / doesn't run this script, so it doesn't replay then.
// - Holds it on its first frame (html.intro-hold) until that frame is really on screen: the animations start when
//   the overlay is styled, and on a busy phone the first paint can come much later. The browser's first "paint"
//   entry releases it (a tab opened in the background has none until it is shown), and so does any tap or key;
//   without paint timing, the second animation frame; at the latest, 2.5 s.
// - Tap/click, Space, Enter or → jumps every animation of the intro's timeline to the next beat; Esc or Skip
//   jumps to the end. The beats are read from the --b1…--out variables in intro.css.
// - When the clock (.intro-clock) ends, intro-on becomes intro-out: the frame opens and the hero's entrance,
//   paused until now, starts ("oss:intro-end", RinkStage starts with it). When the opening has played
//   (introGone) the class goes too ("oss:intro-gone", IntroCountdown unmounts).
// - Each step carries data-speed: when it starts, the "introRun*" loops (streaks, floor) speed up to match.
export function introEngine() {
  var h = document.documentElement;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  h.classList.add("intro-on", "intro-hold");

  var on = function () { return h.classList.contains("intro-on"); };
  var screen = function () { return document.querySelector(".intro-screen"); };
  var anims = function () {
    var s = screen();
    return s && s.getAnimations ? s.getAnimations({ subtree: true }) : [];
  };
  // The intro's timeline: every one of its animations that ends (the loops don't).
  var timeline = function () {
    return anims().filter(function (a) { return a.animationName && a.effect && a.effect.getTiming().iterations !== Infinity; });
  };

  var gone = function () {
    if (!h.classList.contains("intro-out")) return;
    h.classList.remove("intro-out");
    window.dispatchEvent(new Event("oss:intro-gone"));
  };
  var end = function () {
    if (!on()) return;
    h.classList.remove("intro-on", "intro-hold");
    h.classList.add("intro-out");
    window.dispatchEvent(new Event("oss:intro-end"));
    setTimeout(gone, 1500); // in case introGone's event never comes
  };
  var started = false;
  var start = function () {
    if (started || document.hidden) return;
    started = true;
    h.classList.remove("intro-hold");
    setTimeout(end, 7000); // never leave the page locked behind the intro, even if an animation event is lost
  };
  // Jump the timeline to the next beat, or to the end.
  var jump = function (toEnd) {
    start();
    var s = screen();
    var list = timeline();
    var clock = list.filter(function (a) { return a.animationName === "introClock"; })[0];
    if (!s || !clock) return;
    var now = Number(clock.currentTime) || 0, css = getComputedStyle(s);
    var beats = toEnd ? ["--out"] : ["--b1", "--b2", "--b3", "--b4", "--out"];
    for (var i = 0; i < beats.length; i++) {
      var t = parseFloat(css.getPropertyValue(beats[i]));
      if (t > now + 40) {
        list.forEach(function (a) { a.currentTime = t; });
        return;
      }
    }
  };

  var paintTiming = false;
  try {
    paintTiming = PerformanceObserver.supportedEntryTypes.indexOf("paint") >= 0;
    if (paintTiming) {
      new PerformanceObserver(function (list, observer) {
        observer.disconnect();
        start();
      }).observe({ type: "paint", buffered: true });
    }
  } catch { /* checked below */ }
  if (!paintTiming) requestAnimationFrame(function () { requestAnimationFrame(start); }); // best guess without paint timing
  setTimeout(start, 2500);
  document.addEventListener("visibilitychange", function () { setTimeout(start, 150); });

  document.addEventListener("animationend", function (e) {
    if (e.animationName === "introClock") end();
    else if (e.animationName === "introGone") gone();
  });
  document.addEventListener("animationstart", function (e) {
    var speed = e.target && e.target.getAttribute && e.target.getAttribute("data-speed");
    if (!speed || !on()) return;
    anims().forEach(function (a) {
      if (!/^introRun/.test(a.animationName || "")) return;
      if (a.updatePlaybackRate) a.updatePlaybackRate(+speed); else a.playbackRate = +speed;
    });
  });
  window.addEventListener("pointerdown", function (e) {
    if (!on() || !e.isPrimary || e.button > 0) return;
    if (e.target.closest && e.target.closest("[data-intro-skip]")) return start(); // Skip acts on click
    jump(false);
  });
  window.addEventListener("click", function (e) {
    if (on() && e.target.closest && e.target.closest("[data-intro-skip]")) jump(true);
  });
  window.addEventListener("keydown", function (e) {
    if (!on() || e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key;
    if (k === "Escape") {
      e.preventDefault();
      jump(true);
    } else if (k === " " || k === "Enter" || k === "ArrowRight" || k === "ArrowDown" || k === "PageDown") {
      if (e.target.closest && e.target.closest("button, a")) return; // let a focused Skip button click
      e.preventDefault();
      jump(false);
    }
  });
}
