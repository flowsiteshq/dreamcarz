// A short, non-interactive celebration that can outlive the page that launched it.
const handoffKey = "dc-new-year-burst";
const duration = 1950;
let startedAt: number | undefined;

export function celebrateStart() {
  if (
    startedAt !== undefined ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;
  play(0);
}

// The router deliberately reloads before private forms to leave ad scripts behind.
// Transfer only the animation clock and consume it once, never customer details.
export function saveFireworksBeforeReload() {
  if (startedAt === undefined) return;
  try {
    sessionStorage.setItem(
      handoffKey,
      JSON.stringify([Date.now(), performance.now() - startedAt])
    );
  } catch {
    // Storage is optional, including in private browsing.
  }
}

export function resumeFireworks() {
  try {
    const saved = sessionStorage.getItem(handoffKey);
    if (!saved) return;
    sessionStorage.removeItem(handoffKey);
    const [time, elapsed] = JSON.parse(saved);
    if (
      Date.now() - time < 6000 &&
      elapsed >= 0 &&
      elapsed < duration &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      play(elapsed);
  } catch {
    // The page must also work without session storage.
  }
}

function play(offset: number) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = window.innerWidth,
    h = window.innerHeight;
  const scale = Math.min(
    window.devicePixelRatio || 1,
    1.5,
    1900 / Math.max(w, h)
  );
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText =
    "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483646";
  ctx.scale(scale, scale);
  ctx.lineCap = "round";
  const compact = w < 680;
  const size = Math.min(w, h) * (compact ? 0.27 : 0.235);
  const colors = ["#ffcb61", "#ffedb6", "#ef9634", "#ffae59", "#fff8df"];
  const bursts = [
    [0.81, 0.21, 0, 1],
    [0.17, 0.29, 145, 1.03],
    [0.57, 0.17, 360, 0.73],
    [0.89, 0.49, 525, 0.78],
    [0.26, 0.12, 700, 0.65],
  ].map(([x, y, delay, radius]) => {
    const count = Math.round((compact ? 49 : 77) * radius);
    const sparks = Array.from({ length: count }, (_, i) => {
      const angle = ((i + Math.random() * 0.8) * Math.PI * 2) / count;
      const speed = radius * size * (0.42 + 0.65 * Math.sqrt(Math.random()));
      return {
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.75 + Math.random() * 0.49,
        color: colors[i % colors.length],
        phase: Math.random() * 6.28,
      };
    });
    return { x: x * w, y: y * h, delay, sparks, radius: size * radius };
  });

  document.body.append(canvas);
  const start = (startedAt = performance.now() - offset);
  const distance = (time: number) => 1 - Math.exp(-3.2 * time);
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0;
  function stop() {
    cancelAnimationFrame(frame);
    canvas.remove();
    startedAt = undefined;
    window.removeEventListener("pagehide", stop);
  }
  window.addEventListener("pagehide", stop);
  const paint = (now: number) => {
    const ms = now - start;
    if (ms >= duration || motion.matches || document.hidden) return stop();
    ctx.clearRect(0, 0, w, h);
    for (const burst of bursts) {
      const t = (ms - burst.delay) / 1000;
      if (t < 0 || t >= 1.25) continue;
      const { x, y, radius } = burst;
      const light = ctx.createRadialGradient(x, y, 0, x, y, radius * 1.3);
      light.addColorStop(
        0,
        "rgba(255,220,143," + 0.85 * Math.exp(-8 * t) + ")"
      );
      light.addColorStop(0.42, "rgba(103,55,4,.16)");
      light.addColorStop(1, "rgba(103,55,4,0)");
      ctx.globalAlpha = Math.min(1, 1.25 - t);
      ctx.fillStyle = light;
      ctx.fillRect(
        x - 1.3 * radius,
        y - 1.3 * radius,
        radius * 2.6,
        radius * 2.6
      );
      const head = distance(t);
      const gravity = 0.29 * size;
      for (const spark of burst.sparks) {
        if (t >= spark.life) continue;
        const fade = Math.min(1, (spark.life - t) * 2);
        const shine = 0.8 + 0.2 * Math.sin(31 * t + spark.phase);
        let px = x + spark.vx * head;
        let py = y + spark.vy * head + gravity * t * t;
        ctx.fillStyle = "#fffbea";
        ctx.globalAlpha = fade * shine;
        ctx.fillRect(px - 1.2, py - 1.2, 2.4, 2.4);
        ctx.strokeStyle = spark.color;
        for (let j = 1; j <= 4; j++) {
          const age = Math.max(0, t - j * 0.043);
          const d = distance(age);
          ctx.globalAlpha = fade * shine * (1.21 - 0.23 * j);
          ctx.lineWidth = (compact ? 1.9 : 2.45) - 0.32 * j;
          ctx.beginPath();
          ctx.moveTo(px, py);
          px = x + spark.vx * d;
          py = y + spark.vy * d + gravity * age * age;
          ctx.lineTo(px, py);
          ctx.stroke();
          if (age === 0) break;
        }
      }
    }
    frame = requestAnimationFrame(paint);
  };
  paint(performance.now() + 18);
}
