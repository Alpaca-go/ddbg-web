// 仅模拟演出。初速度、落点和自旋不参与游戏 RNG，也不决定骰面。
export function simulateThrow(count: number, ten: boolean, seed: number) {
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const radius = ten ? 51 : 36;
  const width = ten ? 460 : Math.max(540, Math.ceil(Math.sqrt(count)) * 145);
  const height = ten ? 300 : Math.max(310, Math.ceil(count / 5) * 101);
  const hand = width * (0.35 + 0.3 * random());
  const drift = (width / 2 - hand) * 2 + (random() - 0.5) * 320;
  const bodies = Array.from({ length: count }, (_, i) => {
    const spread = ((i % 4) - 1.5) / 1.5;
    return {
      x: hand + (count === 1 ? 0 : spread * 82),
      y: height + radius + Math.floor(i / 4) * 57 + random() * 23,
      z: 45 + random() * 25,
      vz: 145 + random() * 160,
      vx: drift + (count === 1 ? 0 : spread * 300) + (random() - 0.5) * 360,
      vy: -840 - random() * 470,
      spin: (random() - 0.5) * 20,
      yaw: (random() - 0.5) * 0.95,
      a: 0,
      b: 0,
    };
  });
  const frames: { x: number; y: number; z: number; a: number; b: number; yaw: number }[][] = [];
  const dt = 1 / 120;
  for (let step = 0; step <= 132; step++) {
    for (const p of bodies) {
      p.yaw += p.spin * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vz -= 2750 * dt;
      p.z += p.vz * dt;
      if (p.z <= 0) {
        p.z = 0;
        if (p.vz < -80) {
          p.vz *= -0.39;
          p.vx *= 0.76;
          p.vy *= 0.76;
          p.spin *= 0.65;
        } else {
          p.vz = 0;
          p.vx *= 0.93;
          p.vy *= 0.93;
          p.spin *= 0.92;
        }
      }
      if (p.x < radius || p.x > width - radius) {
        p.x = Math.max(radius, Math.min(width - radius, p.x));
        p.vx *= -0.49;
        p.spin += p.vy * 0.004;
      }
      if (p.y < radius || (p.y > height - radius && p.vy > 0)) {
        p.y = Math.max(radius, Math.min(height - radius, p.y));
        p.vy *= -0.44;
        p.spin -= p.vx * 0.006;
      }
    }
    for (let pass = 0; pass < 3; pass++)
      for (const [i, p] of bodies.entries()) {
        for (let j = 0; j < i; j++) {
          const q = bodies[j]!,
            dx = q.x - p.x,
            dy = q.y - p.y;
          const d = Math.hypot(dx, dy) || 0.01;
          const gap = radius * 2 - d;
          if (gap <= 0 || p.y > height || q.y > height || Math.abs(p.z - q.z) > radius * 1.6)
            continue;
          const nx = dx / d,
            ny = dy / d;
          const impulse = Math.max(0, ((p.vx - q.vx) * nx + (p.vy - q.vy) * ny) * 0.76);
          p.x -= (nx * gap) / 2;
          p.y -= (ny * gap) / 2;
          q.x += (nx * gap) / 2;
          q.y += (ny * gap) / 2;
          p.vx -= nx * impulse;
          p.vy -= ny * impulse;
          q.vx += nx * impulse;
          q.vy += ny * impulse;
          p.spin += impulse * 0.006;
          q.spin -= impulse * 0.006;
        }
      }
    frames.push(bodies.map(({ x, y, z, a, b, yaw }) => ({ x, y, z, a, b, yaw })));
  }
  // 从落定姿态倒推各帧角度，碰撞后滚动方向随速度改变，不在结尾切换贴图。
  for (let i = frames.length - 2; i >= 0; i--)
    frames[i]!.forEach((p, j) => {
      const next = frames[i + 1]![j]!;
      const slip = p.z > 0 ? 0.57 : 0.93;
      if (ten) p.yaw -= frames.at(-1)![j]!.yaw - Math.sin(j + seed) * 0.28;
      p.a = next.a - ((next.x - p.x) * slip) / radius;
      p.b = next.b + ((next.y - p.y) * slip) / radius;
    });
  if (ten) frames.at(-1)!.forEach((p, j) => (p.yaw = Math.sin(j + seed) * 0.28));
  return { frames, width, height };
}
