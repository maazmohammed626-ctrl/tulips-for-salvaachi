const stage = document.querySelector(".apology-stage");
const bloomButton = document.querySelector(".balloon-button");
const replayButton = document.querySelector(".replay-button");
const letterButton = document.querySelector(".letter-button");
const secretLetter = document.querySelector(".secret-letter");
const tulipField = document.querySelector(".tulip-field");
const petalField = document.querySelector(".petal-field");

let animationFrame = null;
let startedAt = 0;

const flowers = [
  { x: 0.15, h: 0.38, lean: -22, scale: 0.82, delay: 180, depth: 0.62, palette: ["#ffe2e9", "#ff5d8d", "#9d0738"] },
  { x: 0.24, h: 0.47, lean: -30, scale: 1.02, delay: 0, depth: 0.92, palette: ["#ffe2e9", "#ff5d8d", "#9d0738"] },
  { x: 0.34, h: 0.36, lean: 24, scale: 0.82, delay: 220, depth: 0.72, palette: ["#ffe3c6", "#ff8c69", "#a9352c"] },
  { x: 0.47, h: 0.52, lean: -8, scale: 1.24, delay: 420, depth: 1, palette: ["#fff0f6", "#ff82ad", "#bd1550"], special: true },
  { x: 0.58, h: 0.40, lean: 18, scale: 0.96, delay: 620, depth: 0.82, palette: ["#ffd7c6", "#ff6f5e", "#9c2433"] },
  { x: 0.70, h: 0.47, lean: -22, scale: 1.08, delay: 820, depth: 0.95, palette: ["#ffc5d3", "#df275d", "#80042c"] },
  { x: 0.82, h: 0.34, lean: 14, scale: 0.78, delay: 1020, depth: 0.68, palette: ["#fff0ca", "#ff9b70", "#ac3d2e"] },
  { x: 0.90, h: 0.42, lean: 26, scale: 0.92, delay: 1180, depth: 0.8, palette: ["#ffd8e2", "#ef356d", "#8b052e"] }
];

const floatingPetals = Array.from({ length: 34 }, (_, i) => ({
  x: 0.06 + ((i * 0.137) % 0.88),
  y: 0.68 + ((i * 0.091) % 0.24),
  size: 7 + (i % 5) * 2.4,
  drift: -90 + (i % 9) * 22,
  delay: 1800 + i * 100,
  duration: 5200 + (i % 5) * 600
}));

const fireflies = Array.from({ length: 28 }, (_, i) => ({
  x: 0.08 + ((i * 0.173) % 0.84),
  y: 0.34 + ((i * 0.119) % 0.52),
  r: 1.4 + (i % 4) * 0.8,
  delay: i * 113,
  speed: 1600 + (i % 6) * 260
}));

const daisies = [
  { x: 0.49, y: 0.76, size: 38, delay: 1320, tilt: -0.2 },
  { x: 0.54, y: 0.78, size: 32, delay: 1480, tilt: 0.25 },
  { x: 0.44, y: 0.80, size: 30, delay: 1620, tilt: -0.35 },
  { x: 0.51, y: 0.84, size: 26, delay: 1760, tilt: 0.1 }
];

function clamp(value, min = 0, max = 1) {
  return Math.max(min, Math.min(max, value));
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - clamp(t), 3);
}

function easeInOut(t) {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function pointOnCubic(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return {
    x: u ** 3 * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t ** 3 * p3.x,
    y: u ** 3 * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t ** 3 * p3.y
  };
}

function drawPartialCubic(ctx, p0, p1, p2, p3, progress) {
  const steps = Math.max(2, Math.floor(44 * clamp(progress)));
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  for (let i = 1; i <= steps; i += 1) {
    const p = pointOnCubic(p0, p1, p2, p3, i / 44);
    ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
}

function drawPetal(ctx, x, y, w, h, rotate, open, palette, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotate * open);
  ctx.scale(0.42 + 0.58 * open, 0.5 + 0.5 * open);

  const grad = ctx.createLinearGradient(-w * 0.4, -h, w * 0.35, 0);
  grad.addColorStop(0, palette[0]);
  grad.addColorStop(0.44, palette[1]);
  grad.addColorStop(1, palette[2]);

  ctx.globalAlpha = alpha;
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-w * 0.88, -h * 0.34, -w * 0.6, -h * 0.93, 0, -h);
  ctx.bezierCurveTo(w * 0.6, -h * 0.93, w * 0.88, -h * 0.34, 0, 0);
  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < 4; i += 1) {
    const offset = (i - 1.5) * w * 0.13;
    ctx.globalAlpha = alpha * (0.08 + i * 0.025);
    ctx.fillStyle = i % 2 ? palette[0] : "#ffffff";
    ctx.beginPath();
    ctx.ellipse(offset, -h * (0.38 + i * 0.1), w * (0.13 - i * 0.012), h * 0.23, -0.18 + i * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.globalAlpha = alpha * 0.48;
  ctx.strokeStyle = "rgba(255, 245, 235, 0.72)";
  ctx.lineWidth = Math.max(1, w * 0.025);
  ctx.beginPath();
  ctx.moveTo(0, -h * 0.08);
  ctx.bezierCurveTo(-w * 0.07, -h * 0.42, -w * 0.03, -h * 0.74, 0, -h * 0.92);
  ctx.stroke();

  ctx.globalAlpha = alpha * 0.18;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.ellipse(-w * 0.18, -h * 0.72, w * 0.18, h * 0.16, -0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTulipOuterGlow(ctx, x, y, radius, progress, palette) {
  const p = easeOutCubic(progress);
  if (p <= 0) return;
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
  glow.addColorStop(0, `rgba(255, 218, 180, ${0.16 * p})`);
  glow.addColorStop(0.45, `rgba(255, 111, 159, ${0.12 * p})`);
  glow.addColorStop(1, "rgba(255, 111, 159, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawDaisy(ctx, x, y, size, progress, tilt) {
  const p = easeOutCubic(progress);
  if (p <= 0) return;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(0.35 + p * 0.65, 0.35 + p * 0.65);
  ctx.globalAlpha = p;

  for (let i = 0; i < 14; i += 1) {
    const angle = (Math.PI * 2 * i) / 14;
    ctx.save();
    ctx.rotate(angle);
    const grad = ctx.createLinearGradient(0, -size * 0.95, 0, 0);
    grad.addColorStop(0, "#fffdf6");
    grad.addColorStop(0.65, "#ffe8f1");
    grad.addColorStop(1, "rgba(255,255,255,0.72)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, -size * 0.55, size * 0.12, size * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const center = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 0.24);
  center.addColorStop(0, "#fff7a6");
  center.addColorStop(0.7, "#f2b844");
  center.addColorStop(1, "#b96d1f");
  ctx.fillStyle = center;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = p * 0.36;
  ctx.strokeStyle = "rgba(255,255,255,0.8)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.27, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawBud(ctx, x, y, size, palette, progress, tilt) {
  const p = easeOutCubic(progress);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.globalAlpha = 0.92 * p;
  drawPetal(ctx, 0, 0, size * 0.46, size * 0.92, -0.28, p, palette, 0.9);
  drawPetal(ctx, size * 0.15, 1, size * 0.42, size * 0.86, 0.3, p, palette, 0.9);
  drawPetal(ctx, -size * 0.12, 2, size * 0.38, size * 0.82, 0, p, palette, 0.95);
  ctx.restore();
}

function drawLeaf(ctx, base, side, len, progress) {
  const p = easeOutCubic(progress);
  ctx.save();
  ctx.translate(base.x, base.y);
  ctx.scale(side, 1);
  ctx.rotate(-0.44 * p);
  ctx.globalAlpha = 0.9 * p;

  const grad = ctx.createLinearGradient(0, 0, len, -len * 0.55);
  grad.addColorStop(0, "#104f37");
  grad.addColorStop(0.48, "#43c66e");
  grad.addColorStop(1, "#c1ffc4");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(len * 0.22, -len * 0.55, len * 0.72, -len * 0.95, len, -len * 0.62);
  ctx.bezierCurveTo(len * 0.54, -len * 0.54, len * 0.28, -len * 0.18, 0, 0);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "rgba(220,255,212,0.5)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(len * 0.08, -len * 0.06);
  ctx.bezierCurveTo(len * 0.28, -len * 0.42, len * 0.66, -len * 0.68, len * 0.92, -len * 0.62);
  ctx.stroke();
  ctx.restore();
}

function drawFlower(ctx, flower, time, width, height) {
  const baseY = height + 28;
  const baseX = width * flower.x;
  const stemH = height * flower.h;
  const topX = baseX + flower.lean;
  const topY = baseY - stemH;
  const local = time - flower.delay;

  const stemP = easeOutCubic(local / 950);
  const leafP = easeOutCubic((local - 520) / 900);
  const outlineP = easeOutCubic((local - 900) / 850);
  const petalP = easeOutCubic((local - 1250) / 1050);
  const detailP = easeOutCubic((local - 1950) / 900);
  const sway = Math.sin((time + flower.delay) / 1250) * 3;

  const p0 = { x: baseX, y: baseY };
  const p1 = { x: baseX - flower.lean * 0.3, y: baseY - stemH * 0.34 };
  const p2 = { x: topX - flower.lean * 0.26 + sway, y: baseY - stemH * 0.74 };
  const p3 = { x: topX + sway, y: topY + 80 };

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.globalAlpha = flower.depth;
  ctx.strokeStyle = "rgba(205,255,202,0.76)";
  ctx.lineWidth = 6 * flower.scale;
  drawPartialCubic(ctx, p0, p1, p2, p3, stemP);

  if (stemP > 0.45) {
    ctx.strokeStyle = "rgba(39,177,88,0.82)";
    ctx.lineWidth = 3.2 * flower.scale;
    drawPartialCubic(ctx, p0, p1, p2, p3, stemP);
  }

  const leafBase = pointOnCubic(p0, p1, p2, p3, 0.52);
  drawLeaf(ctx, leafBase, -1, 130 * flower.scale, leafP);
  drawLeaf(ctx, { x: leafBase.x + 8, y: leafBase.y - 32 }, 1, 120 * flower.scale, clamp(leafP - 0.12));

  const headX = p3.x;
  const headY = p3.y;
  const w = 56 * flower.scale;
  const h = 116 * flower.scale;

  if (outlineP > 0) {
    ctx.save();
    ctx.globalAlpha = 0.55 * outlineP;
    ctx.strokeStyle = "rgba(255,235,238,0.95)";
    ctx.lineWidth = 2.2 * flower.scale;
    ctx.beginPath();
    ctx.ellipse(headX, headY - h * 0.55, w * 0.86 * outlineP, h * 0.48 * outlineP, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (petalP > 0) {
    ctx.save();
    ctx.translate(headX, headY + 2);
    ctx.rotate((flower.lean / 260) + sway * 0.006);
    ctx.translate(-headX, -headY - 2);

    drawPetal(ctx, headX - w * 0.05, headY, w * 0.82, h * 0.92, -0.72, petalP, flower.palette, 0.86);
    drawPetal(ctx, headX + w * 0.05, headY, w * 0.82, h * 0.92, 0.72, petalP, flower.palette, 0.86);
    drawPetal(ctx, headX - w * 0.36, headY + 4, w * 0.72, h * 0.84, -0.38, petalP, flower.palette, 0.94);
    drawPetal(ctx, headX + w * 0.36, headY + 4, w * 0.72, h * 0.84, 0.38, petalP, flower.palette, 0.94);
    drawPetal(ctx, headX, headY + 2, w * 0.78, h, 0, petalP, flower.palette, 1);
    drawPetal(ctx, headX - w * 0.16, headY + 8, w * 0.46, h * 0.72, -0.12, petalP, [flower.palette[0], "#ffbad0", flower.palette[1]], 0.42);
    drawPetal(ctx, headX + w * 0.16, headY + 8, w * 0.46, h * 0.72, 0.12, petalP, [flower.palette[0], "#ffbad0", flower.palette[1]], 0.38);

    if (flower.special) {
      drawPetal(ctx, headX, headY + 8, w * 0.48, h * 0.76, -0.18, petalP, ["#fff8fb", "#ffc3d8", "#ff70a1"], 0.72);
      drawPetal(ctx, headX + w * 0.08, headY + 9, w * 0.44, h * 0.74, 0.18, petalP, ["#fff8fb", "#ffc3d8", "#ff70a1"], 0.64);
    }

    if (detailP > 0) {
      ctx.globalAlpha = detailP * 0.42;
      ctx.strokeStyle = "rgba(255,245,220,0.8)";
      ctx.lineWidth = 1.1 * flower.scale;
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.moveTo(headX + i * w * 0.16, headY - h * 0.04);
        ctx.bezierCurveTo(headX + i * w * 0.08, headY - h * 0.38, headX + i * w * 0.12, headY - h * 0.68, headX + i * w * 0.2, headY - h * 0.92);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  if (detailP > 0.3) {
    drawTulipOuterGlow(ctx, headX, headY - h * 0.5, h * 0.95, detailP, flower.palette);
    const glow = ctx.createRadialGradient(headX, headY - h * 0.5, 0, headX, headY - h * 0.5, h * 0.95);
    glow.addColorStop(0, `rgba(255, 175, 205, ${0.24 * detailP})`);
    glow.addColorStop(1, "rgba(255, 175, 205, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(headX, headY - h * 0.5, h * 0.95, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawDaisies(ctx, time, width, height) {
  daisies.forEach((daisy) => {
    const p = (time - daisy.delay) / 900;
    if (p <= 0) return;
    const x = width * daisy.x;
    const y = height * daisy.y;

    ctx.save();
    ctx.strokeStyle = "rgba(137,232,128,0.62)";
    ctx.lineWidth = Math.max(1.5, daisy.size * 0.065);
    ctx.beginPath();
    ctx.moveTo(x, height + 18);
    ctx.bezierCurveTo(x - 12, y + 96, x + 8, y + 48, x, y + daisy.size * 0.2);
    ctx.stroke();
    ctx.restore();

    drawDaisy(ctx, x, y, daisy.size, p, daisy.tilt);
  });
}

function drawSmallBuds(ctx, time, width, height) {
  const buds = [
    [0.12, 0.82, 42, -0.4, ["#ffe6ee", "#ff6c9b", "#a1073b"], 1150],
    [0.39, 0.79, 36, 0.25, ["#ffe9ce", "#ff8a67", "#ac3a2f"], 1350],
    [0.63, 0.83, 34, -0.15, ["#ffd7e2", "#e82d63", "#8c052f"], 1520],
    [0.88, 0.81, 40, 0.35, ["#fff0d2", "#ff9c75", "#b64432"], 1700]
  ];

  buds.forEach(([x, y, size, tilt, palette, delay]) => {
    const p = (time - delay) / 950;
    if (p <= 0) return;
    const bx = width * x;
    const by = height * y;
    ctx.save();
    ctx.strokeStyle = "rgba(115,230,140,0.64)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx, height + 20);
    ctx.quadraticCurveTo(bx - 14, by + 80, bx, by + 22);
    ctx.stroke();
    drawBud(ctx, bx, by + 18, size, palette, p, tilt);
    ctx.restore();
  });
}

function drawFloatingPetals(ctx, time, width, height) {
  floatingPetals.forEach((petal) => {
    const p = (time - petal.delay) / petal.duration;
    if (p <= 0 || p >= 1) return;
    const eased = easeInOut(p);
    const x = width * petal.x + petal.drift * eased;
    const y = height * petal.y - height * 0.42 * eased;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(1.2 + eased * 5);
    ctx.globalAlpha = Math.sin(Math.PI * p) * 0.8;
    ctx.fillStyle = "#ff8fb5";
    ctx.beginPath();
    ctx.ellipse(0, 0, petal.size, petal.size * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

function drawFireflies(ctx, time, width, height) {
  fireflies.forEach((fly) => {
    const twinkle = (Math.sin((time + fly.delay) / fly.speed) + 1) / 2;
    const x = width * fly.x + Math.sin((time + fly.delay) / 2100) * 12;
    const y = height * fly.y + Math.cos((time + fly.delay) / 2400) * 10;
    const glow = ctx.createRadialGradient(x, y, 0, x, y, fly.r * 9);
    glow.addColorStop(0, `rgba(255,218,132,${0.22 + twinkle * 0.32})`);
    glow.addColorStop(1, "rgba(255,218,132,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, fly.r * 9, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawScene(time) {
  const canvas = document.querySelector(".bloom-canvas");
  if (!canvas || !stage.classList.contains("is-blooming")) return;
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = window.innerWidth;
  const height = window.innerHeight;

  if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  ctx.clearRect(0, 0, width, height);

  const elapsed = time - startedAt;
  const ground = ctx.createRadialGradient(width / 2, height * 0.96, 0, width / 2, height * 0.96, width * 0.38);
  ground.addColorStop(0, "rgba(255, 130, 150, 0.28)");
  ground.addColorStop(1, "rgba(255, 130, 150, 0)");
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, width, height);

  drawFireflies(ctx, elapsed, width, height);
  flowers.forEach((flower) => drawFlower(ctx, flower, elapsed, width, height));
  drawDaisies(ctx, elapsed, width, height);
  drawSmallBuds(ctx, elapsed, width, height);
  drawFloatingPetals(ctx, elapsed, width, height);

  animationFrame = requestAnimationFrame(drawScene);
}

function buildBloomLayer() {
  tulipField.innerHTML = `
    <div class="bloom-glow" aria-hidden="true"></div>
    <canvas class="bloom-canvas" aria-hidden="true"></canvas>
  `;
  petalField.innerHTML = "";
}

function bloom() {
  if (stage.classList.contains("is-blooming")) return;
  stage.classList.add("is-blooming");
  bloomButton.setAttribute("aria-label", "The tulips are blooming");
  startedAt = performance.now();
  cancelAnimationFrame(animationFrame);
  animationFrame = requestAnimationFrame(drawScene);
}

function replayBloom() {
  cancelAnimationFrame(animationFrame);
  stage.classList.remove("is-blooming", "is-letter-open");
  letterButton.setAttribute("aria-expanded", "false");
  secretLetter.setAttribute("aria-hidden", "true");
  bloomButton.setAttribute("aria-label", "Click the balloon to bloom the tulip garden");
  buildBloomLayer();
  window.setTimeout(bloom, 120);
}

buildBloomLayer();

bloomButton.addEventListener("click", bloom);
replayButton.addEventListener("click", replayBloom);
letterButton.addEventListener("click", () => {
  const isOpen = stage.classList.toggle("is-letter-open");
  letterButton.setAttribute("aria-expanded", String(isOpen));
  secretLetter.setAttribute("aria-hidden", String(!isOpen));
});

bloomButton.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    bloom();
  }
});
