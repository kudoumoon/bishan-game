'use strict';

(() => {
  const tau = Math.PI * 2;
  const gold = '#ffdb91';
  const ink = '#231623';
  const cobalt = '#174d87';
  const paths = new Map();

  function shape(c, data, fill, stroke, thickness = 1) {
    if (!paths.has(data)) paths.set(data, new Path2D(data));
    const path = paths.get(data);
    if (fill) {
      c.fillStyle = fill;
      c.fill(path);
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = thickness;
      c.stroke(path);
    }
  }

  function ellipse(c, x, y, rx, ry, color) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, tau);
    c.fillStyle = color;
    c.fill();
  }

  function glow(c, x, y, radius, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + '00');
    c.fillStyle = g;
    c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function rosette(c, x, y, size, color, center) {
    c.save();
    c.translate(x, y);
    c.scale(size / 13, size / 13);
    for (let i = 0; i < 6; i++) {
      c.rotate(tau / 6);
      shape(c, 'M0 0Q-7 -6 0 -13Q7 -6 0 0', color);
    }
    ellipse(c, 0, 0, 3.2, 3.2, center);
    c.restore();
  }

  function ambience(c, state) {
    const { time, scene, level } = state;
    c.fillStyle = '#102638';
    c.fillRect(0, 0, 1280, 720);
    if (scene.background.naturalWidth) c.drawImage(scene.background, 0, 0, 1280, 720);
    const shade = c.createLinearGradient(0, 0, 0, 720);
    shade.addColorStop(0, '#070c1cbf');
    shade.addColorStop(.19, '#040e1f05');
    shade.addColorStop(.58, '#07163230');
    shade.addColorStop(.82, '#030c1a60');
    shade.addColorStop(1, '#030914ef');
    c.fillStyle = shade;
    c.fillRect(0, 0, 1280, 720);
    for (let i = 0; i < 76; i++) {
      const x = i * 397 % 1300 + Math.sin(i + time * .8) * 14;
      const y = 612 - ((i * 117.7 + time * (8 + i % 17)) % 540);
      c.globalAlpha = .45 + .4 * Math.sin(i + time * 2);
      if (level === 1 && i % 4 === 1) {
        c.save();
        c.translate(x, 670 - y);
        c.rotate(Math.sin(i + time) * 2);
        ellipse(c, 0, 0, 5, 2.2, '#ffad90');
        c.restore();
      } else {
        glow(c, x, y, 7, '#ffca7877');
        ellipse(c, x, y, 1.4, 1.4, '#fff1b3');
      }
    }
    c.globalAlpha = 1;
    for (let i = 0; i < 20; i++) {
      const x = i * 237 % 1280 + Math.sin(i + time) * 15;
      const width = 24 + 20 * Math.cos(time + i * 9);
      ellipse(c, x, 577 + i * 29 % 82, width, .7, '#8fd8ff25');
    }
  }

  function drawRail(c, ledge) {
    const { endX, endY, width, rail } = ledge;
    c.save();
    c.translate(endX + width / 2, endY + 18);
    c.setLineDash([3, 8]);
    c.lineWidth = 3;
    c.strokeStyle = '#ffeba9b0';
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(rail.dx, rail.dy);
    c.stroke();
    c.setLineDash([]);
    ellipse(c, 0, 0, 13, 13, ink);
    shape(c, 'M0 -11L11 0L0 11L-11 0Z', '#78462c', gold, 1.8);
    c.fillStyle = ink;
    c.fillRect(-4, -4, 8, 8);
    c.restore();
  }

  // The thick top edge is the collision line. The suspended fretwork hangs below it.
  function carvedWood(c, width, lit, kind) {
    const half = width / 2;
    const color = lit ? '#fff2aa' : '#ce8b50';
    const wood = c.createLinearGradient(0, 0, 0, 42);
    wood.addColorStop(0, '#b5562e');
    wood.addColorStop(.19, '#6c2924');
    wood.addColorStop(.48, '#321926');
    wood.addColorStop(1, '#140f20');
    c.fillStyle = '#140f1d';
    c.fillRect(-half - 2, 0, width + 4, 14);
    c.fillRect(-half + 5, 8, width - 10, 32);
    c.fillStyle = wood;
    c.fillRect(-half, 1, width, 10);
    c.fillRect(-half + 8, 8, width - 16, 29);
    c.fillStyle = '#1a1c29';
    c.fillRect(-half + 14, 13, width - 28, 18);
    const count = Math.floor((width - 26) / 23);
    const slot = (width - 26) / count;
    for (let j = 0; j < count; j++) {
      c.save();
      c.translate(-half + 13 + (j + .5) * slot, 22);
      c.scale(slot / 22, 1);
      const pattern = kind === 1
        ? 'M-11 -9V5H6V-4H-4V1H1M11 9V-9'
        : 'M-11 0L0 -9L11 0L0 9ZM-4 0L0 -4L4 0L0 4Z';
      shape(c, pattern, null, '#823c26', 3.8);
      shape(c, pattern, null, color, 1.3);
      c.restore();
    }
    c.fillStyle = '#9d4529';
    c.fillRect(-half + 4, 32, width - 8, 5);
    c.fillStyle = color;
    c.fillRect(-half + 5, 32, width - 10, 1);
    c.fillRect(-half + 3, 8, width - 6, 1.4);
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      c.translate(half - 11, 1);
      shape(c, 'M-4 0H5V29L0 34L-5 29Z', '#763220', color, 1.3);
      ellipse(c, 0, 5, 2.4, 2.4, gold);
      shape(c, 'M-44 37H2L-6 43Q-22 39 -28 51Z', '#431f1f', '#a96338');
      c.restore();
    }
    c.fillStyle = lit ? '#fff8c7' : '#ffe4a5';
    c.fillRect(-half, 0, width, 3);
  }

  function bowl(c, scale, lit) {
    c.save();
    c.scale(scale, scale);
    const glaze = c.createLinearGradient(-73, 0, 73, 0);
    glaze.addColorStop(0, '#4180a2');
    glaze.addColorStop(.3, '#d3f0ea');
    glaze.addColorStop(.58, '#fff9e6');
    glaze.addColorStop(.99, '#6cbbcf');
    shape(c, 'M-29 45V55Q0 61 29 55V45Z', glaze, cobalt, 2);
    shape(c, 'M-76 0Q-66 52 0 52Q66 52 76 0Z', glaze, '#102f54', 3);
    shape(c, 'M-73 5Q0 16 73 5M-70 10Q0 21 70 10M-46 37Q0 54 46 37', null, cobalt, 2.6);
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      shape(c, 'M10 31Q20 16 37 28C56 40 64 13 49 18Q41 21 50 24Q41 29 39 23Q32 16 25 20Q18 20 10 31Z', cobalt);
      shape(c, 'M16 34Q24 24 34 35Q28 39 16 34', '#23639b');
      c.restore();
    }
    rosette(c, 0, 29, 13, cobalt, '#f4efd6');
    ellipse(c, 0, 0, 76, 8.5, lit ? '#ffe48c' : '#e4effb');
    ellipse(c, 0, 0, 71, 6.5, cobalt);
    ellipse(c, 0, 1.5, 66, 4.6, lit ? '#ffdf80' : '#459abb');
    c.restore();
  }

  function ledges(c, state) {
    const { progress, time, level, platforms } = state;
    for (const ledge of platforms) {
      const { x, y, id, width, rail, litAt } = ledge;
      const center = x + width / 2;
      const waiting = id === progress + 1;
      const lit = litAt !== null;
      if (rail && !lit) drawRail(c, ledge);
      c.save();
      c.translate(center, y);
      if (id === 4) {
        if (waiting) glow(c, 0, -8, 113, '#ffcf66ce');
        if (level !== 2) {
          c.save();
          c.translate(0, 65);
          carvedWood(c, width, waiting, level);
          c.restore();
        }
        bowl(c, 1.12, waiting);
        for (let i = 0; i < 3; i++) {
          const dx = (i - 1) * 32;
          const dy = -51 + Math.abs(i - 1) * 7 + Math.sin(time * 2) * 3;
          ellipse(c, dx, dy, 12, 12, '#071d2abf');
          rosette(c, dx, dy, 10.5, i < progress ? '#ffe79b' : '#72828e', ink);
        }
        c.restore();
        continue;
      }
      const upcoming = id > progress + 1;
      if (upcoming) c.globalAlpha = level === 0 ? .34 : .65;
      if (level === 0 && waiting && id > 1) {
        const opened = (time - platforms[id - 1].litAt) / .28;
        c.scale(1, Math.min(1, .2 + opened));
      }
      if (waiting) glow(c, 0, -4, 92, '#ffca634e');
      if (level === 2) bowl(c, width / 152, lit);
      else carvedWood(c, width, lit, level);
      if (id > 0 && level !== 2) {
        ellipse(c, 0, 21, 19, 19, ink);
        ellipse(c, 0, 21, 16, 16, lit ? gold : '#82412f');
        rosette(c, 0, 21, 13, lit ? '#913c2e' : gold, ink);
      }
      if (waiting) {
        c.translate(0, -36 + 5 * Math.sin(time * 3));
        glow(c, 0, 0, 40, '#ffb531ae');
        ellipse(c, 0, 0, 15.5, 15.5, '#622e1c');
        ellipse(c, 0, 0, 14, 14, '#ffce6b');
        rosette(c, 0, 0, 12, '#fffbe2', '#ba5420');
        shape(c, 'M-5 20L0 25L5 20', null, '#fff9ce', 2.8);
      }
      c.restore();
    }
  }

  function updraft(c, vent, t) {
    const { x, width, top } = vent;
    const center = x + width / 2;
    const heat = c.createLinearGradient(0, top, 0, 610);
    heat.addColorStop(0, '#ffce7000');
    heat.addColorStop(.9, '#ffb42777');
    heat.addColorStop(1, '#ffae1300');
    c.fillStyle = heat;
    c.fillRect(x, top, width, 610 - top);
    c.save();
    for (let i = 0; i < 28; i++) {
      const phase = (t * .56 + i * .641) % 1;
      const y = 590 - phase * (580 - top);
      const dx = x + (i * 57 % (width - 20)) + 9 + Math.sin(i + t * 4) * 8;
      c.globalAlpha = Math.sin(phase * Math.PI);
      glow(c, dx, y, 8, '#ffb340aa');
      ellipse(c, dx, y, 1.5, 6, '#fff4a6');
    }
    for (let i = 0; i < 3; i++) {
      const phase = (i / 3 + t * .42) % 1;
      c.save();
      c.translate(center, 573 - phase * (550 - top));
      c.globalAlpha = Math.sin(phase * Math.PI);
      shape(c, 'M-19 6L0 -6L19 6', null, '#ffeeba', 3.5);
      c.restore();
    }
    c.restore();
    glow(c, center, 567, 70, '#ff7f0ab6');
    ellipse(c, center, 573, width * .52, 7, '#ffb632');
    ellipse(c, center, 573, width * .47, 4, '#fff3bd');
  }

  window.paintGame = function paintGame(c, state) {
    const { time, player, finishTime } = state;
    ambience(c, state);
    for (const v of state.scene.vents ?? []) updraft(c, v, time);
    ledges(c, state);
    c.save();
    if (finishTime !== null) {
      const sink = Math.min(1, (time - finishTime) / .6);
      const goal = state.platforms[4];
      c.translate((goal.x + goal.width / 2 - player.x) * sink, -54 * Math.sin(sink * Math.PI));
      c.translate(player.x, player.y);
      c.scale(1 - sink, 1 - sink);
      c.translate(-player.x, -player.y);
    }
    if (player.ground) ellipse(c, player.x, player.y, 24, 4.5, '#0d101ba6');
    glow(c, player.x, player.y - 25, 54, '#2edcff53');
    window.drawSpirit(c, player.x, player.y, player.facing, {
      running: Math.abs(player.vx) > 18,
      airborne: !player.ground,
      vy: player.vy,
      active: player.rising,
    }, time);
    c.restore();
    for (const p of state.particles) {
      c.globalAlpha = Math.min(1, p.life * 3);
      ellipse(c, p.x, p.y, 2.4, 2.4, p.color);
    }
    c.globalAlpha = 1;
  };
})();
