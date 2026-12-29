// A small blue-and-white porcelain fish. Coordinates are relative to its feet.
(() => {
  const ink = '#102955';
  const cobalt = '#1557a4';
  const rim = '#b7fff7';
  const glaze = '#fffdf0';
  const paths = new Map();

  function draw(ctx, description, fill, stroke, width = 1.5) {
    if (!paths.has(description)) paths.set(description, new Path2D(description));
    const path = paths.get(description);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(path);
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke(path);
    }
  }

  function oval(ctx, x, y, rx, ry, color, tilt = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, tilt, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function drawTail(ctx, t, moving, airborne) {
    ctx.save();
    ctx.translate(-13, -20);
    ctx.rotate(Math.sin(t * (moving ? 14 : 5)) * 0.22 + (airborne ? -0.34 : 0));
    const fin = ctx.createLinearGradient(-20, -10, -3, 5);
    fin.addColorStop(0, '#9ffbeb');
    fin.addColorStop(0.6, '#21c6dd');
    fin.addColorStop(1, cobalt);
    draw(ctx, 'M2 -3 Q-5 -5 -8 -10 Q-13 -16 -22 -14 Q-15 -11 -15 -4 Q-15 1 -9 2 Q-18 3 -19 13 Q-14 9 -9 10 Q-2 10 2 4Z', fin, rim);
    draw(ctx, 'M0 2 Q-10 2 -14 -9 M0 3 Q-7 3 -13 8', null, '#e3fffa', 1.2);
    ctx.restore();
  }

  function drawFace(ctx, t, motion) {
    const blink = Math.min(1, Math.abs((t + 0.4) % 3.7 - 1.85) * 15);
    const gaze = motion.airborne ? Math.sign(motion.vy) * 1.1 : 0;
    for (const x of [2, 17]) {
      oval(ctx, x - 0.5, -22, 3.9, 2.1, '#ffaf93');
      oval(ctx, x, -27, 2.7, Math.max(0.55, blink * 4.25), ink);
      if (blink > 0.7) oval(ctx, x + 0.55, -28.6 + gaze, 1.05, 1.3, 'white');
    }
    if (motion.active) {
      oval(ctx, 9.5, -22, 1.6, 2, ink);
    } else {
      draw(ctx, 'M7.3 -22.8 Q9.5 -20 11.7 -22.8', null, ink, 1.35);
    }
  }

  window.drawSpirit = function drawSpirit(ctx, x, feetY, facing, motion, t) {
    const step = motion.running ? Math.sin(t * 17) : 0;
    const bob = motion.airborne ? 0 : Math.abs(step) * 2 + Math.sin(t * 3.7) * 0.7;
    ctx.save();
    ctx.translate(x, feetY);
    ctx.scale(facing, 1);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    for (const side of [-1, 1]) {
      const stride = motion.airborne ? side * 4 : side * step * 6;
      const lift = motion.airborne ? 3 : Math.max(0, stride * 0.8);
      ctx.save();
      ctx.translate(side * 6 + stride, -4 - lift);
      ctx.rotate(-stride * 0.06);
      draw(ctx, 'M-3 -7 Q-7 0 -3 3 Q1 5 6 2 Q7 -1 3 -3 L3 -7Z', cobalt, rim);
      ctx.restore();
    }

    ctx.translate(0, -bob);
    if (motion.airborne) ctx.rotate(Math.max(-0.16, Math.min(0.16, motion.vy / 1800)));
    if (motion.active) {
      const glow = ctx.createRadialGradient(1, -26, 10, 1, -26, 40);
      glow.addColorStop(0, '#65fffac0');
      glow.addColorStop(1, '#1cdcff00');
      oval(ctx, 1, -26, 40, 40, glow);
    }
    drawTail(ctx, t, motion.running, motion.airborne);

    // The curved crest and the little spiral are painted cobalt under the glaze.
    draw(ctx, 'M-13 -36 Q-10 -44 -16 -49 Q-9 -50 -5 -46 Q-5 -52 -10 -55 Q4 -55 9 -42Z', '#1f9fd0', rim);
    draw(ctx, 'M-5 -49 Q1 -47 1 -41', null, rim, 1.3);
    const ceramic = ctx.createRadialGradient(9, -38, 3, 4, -28, 25);
    ceramic.addColorStop(0, '#ffffff');
    ceramic.addColorStop(0.65, glaze);
    ceramic.addColorStop(0.91, '#a2e0ec');
    ceramic.addColorStop(1, '#5faaca');
    draw(ctx, 'M-20 -25 C-20 -37 -10 -45 3 -45 C16 -45 25 -35 25 -23 C25 -11 15 -7 5 -7 C-9 -6 -20 -11 -20 -25Z', ceramic, motion.active ? '#fffef7' : rim, 2);
    draw(ctx, 'M-19 -22 C-21 -32 -12 -44 2 -44 Q11 -44 16 -39 Q10 -36 5 -38 Q0 -40 -4 -36 Q-10 -27 -19 -22Z', cobalt);
    draw(ctx, 'M-16 -28 Q-9 -29 -9 -35 C-9 -41 -16 -36 -13 -33 M-4 -40 Q0 -43 5 -41', null, rim, 1.45);
    draw(ctx, 'M-15 -13 Q-2 -5 14 -10 M-10 -14 Q-1 -9 7 -11', null, cobalt, 1.25);
    oval(ctx, 10, -38, 4.2, 1.4, '#ffffff', 0.34);
    drawFace(ctx, t, motion);

    ctx.translate(-9, -21);
    ctx.rotate(motion.airborne ? 0.66 : step * 0.42 + Math.sin(t * 5) * 0.1);
    draw(ctx, 'M3 -2 Q-3 -8 -12 3 Q-10 9 -3 7 Q3 5 3 -2Z', '#248dc9', rim);
    draw(ctx, 'M-8 4 L-2 1', null, '#bdf8ff', 1.4);
    ctx.restore();
  };
})();
