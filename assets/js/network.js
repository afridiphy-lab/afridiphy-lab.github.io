/* Fig. 1 on the home page: an amorphous oxide network you can poke.
 *
 * Metal atoms (large) are bridged by oxygen atoms (small), the way a
 * two-dimensional continuous random network is usually drawn. Some
 * metal–oxygen bonds are weak (drawn in the highlight colour). The same
 * number of weak bonds can be arranged two ways:
 *   percolating: linked into one network that spans the figure
 *   clustered:   gathered into small, separate groups
 * A click sends a "radiation hit" into the nearest weak-bond network. Its
 * energy is shared by the atoms that network connects: spread thin when the
 * network percolates, concentrated in a cluster, where the weak bonds break.
 * It illustrates an idea; it is not a simulation.
 */
(function () {
  "use strict";

  var figure = document.querySelector("[data-network]");
  if (!figure || !window.requestAnimationFrame) return;
  var view = figure.querySelector(".specimen-view");
  var canvas = figure.querySelector("canvas");
  var ctx = canvas && canvas.getContext ? canvas.getContext("2d") : null;
  if (!view || !ctx) return;

  var readout = figure.querySelector("[data-readout]");
  var modeButtons = Array.prototype.slice.call(figure.querySelectorAll("[data-mode]"));
  var hitButton = figure.querySelector("[data-hit]");
  var reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  var SEED = 20260402;   // the same network on every visit
  var STEP = 85;         // milliseconds for a hit to travel one bond
  var BREAK_MS = 2600;   // how long broken bonds stay broken
  var TAU = Math.PI * 2;

  var W = 0, H = 0, S = 60, scale = 1;
  var atoms = [], bridges = [], bonds = [];
  var layouts = { percolating: [], clustered: [] };
  var mode = "percolating";
  var spanSize = 0;      // atoms in the percolating network
  var pending = [];      // energy on its way: { atom, at, amount }
  var rings = [];        // circles where hits land
  var raf = 0, lastTs = 0, visible = true;
  var demoDone = false, interacted = false, resizeTimer = 0;
  var gold = [194, 154, 58];

  /* ------------------------------------------------------------ helpers */

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function readGold() {
    var value = getComputedStyle(figure).getPropertyValue("--highlight").trim();
    var m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value);
    if (!m) return gold;
    var h = m[1];
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }

  function rgba(c, a) { return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a.toFixed(3) + ")"; }
  function ease(w) { return w * w * (3 - 2 * w); }
  function say(text) { if (readout) readout.textContent = text; }

  function shuffle(list, rand) {
    for (var i = list.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1)), t = list[i];
      list[i] = list[j]; list[j] = t;
    }
    return list;
  }

  /* Poisson-disc sampling: evenly spread but irregular metal sites */
  function poisson(rand, x0, y0, x1, y1, r) {
    var cell = r / Math.SQRT2;
    var gw = Math.ceil((x1 - x0) / cell), gh = Math.ceil((y1 - y0) / cell);
    var grid = new Int32Array(gw * gh).fill(-1);
    var pts = [], active = [];

    function add(x, y) {
      pts.push([x, y]);
      active.push(pts.length - 1);
      grid[Math.floor((y - y0) / cell) * gw + Math.floor((x - x0) / cell)] = pts.length - 1;
    }

    function fits(x, y) {
      var gx = Math.floor((x - x0) / cell), gy = Math.floor((y - y0) / cell);
      for (var j = Math.max(0, gy - 2); j <= Math.min(gh - 1, gy + 2); j++) {
        for (var i = Math.max(0, gx - 2); i <= Math.min(gw - 1, gx + 2); i++) {
          var k = grid[j * gw + i];
          if (k >= 0) {
            var dx = pts[k][0] - x, dy = pts[k][1] - y;
            if (dx * dx + dy * dy < r * r) return false;
          }
        }
      }
      return true;
    }

    add(x0 + (x1 - x0) * (0.35 + 0.3 * rand()), y0 + (y1 - y0) * (0.35 + 0.3 * rand()));
    while (active.length) {
      var ai = Math.floor(rand() * active.length), p = pts[active[ai]], placed = false;
      for (var n = 0; n < 30; n++) {
        var ang = rand() * TAU, rad = r * (1 + rand());
        var x = p[0] + Math.cos(ang) * rad, y = p[1] + Math.sin(ang) * rad;
        if (x >= x0 && x < x1 && y >= y0 && y < y1 && fits(x, y)) { add(x, y); placed = true; break; }
      }
      if (!placed) active.splice(ai, 1);
    }
    return pts;
  }

  /* Gabriel graph: links neighbours without crossings, like a glass network */
  function gabriel(pts, maxLen) {
    var edges = [], n = pts.length, max2 = maxLen * maxLen;
    for (var i = 0; i < n; i++) {
      for (var j = i + 1; j < n; j++) {
        var dx = pts[j][0] - pts[i][0], dy = pts[j][1] - pts[i][1], d2 = dx * dx + dy * dy;
        if (d2 > max2) continue;
        var mx = (pts[i][0] + pts[j][0]) / 2, my = (pts[i][1] + pts[j][1]) / 2, r2 = d2 / 4, ok = true;
        for (var k = 0; k < n && ok; k++) {
          if (k === i || k === j) continue;
          var ex = pts[k][0] - mx, ey = pts[k][1] - my;
          if (ex * ex + ey * ey < r2) ok = false;
        }
        if (ok) edges.push([i, j]);
      }
    }
    return edges;
  }

  function inView(p, margin) {
    return p[0] > margin && p[0] < W - margin && p[1] > margin && p[1] < H * 0.7;
  }

  /* ------------------------------------------------------ the network */

  function newAtom(rand, x, y, metal) {
    return {
      x0: x, y0: y, x: x, y: y, metal: metal, e: 0, heat: 0, flash: 0,
      p1: rand() * TAU, p2: rand() * TAU, f1: 0.55 + rand() * 0.7, f2: 0.55 + rand() * 0.7
    };
  }

  function build() {
    var rect = view.getBoundingClientRect();
    if (rect.width < 40 || rect.height < 40) return false;
    W = rect.width; H = rect.height;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    gold = readGold();

    var rand = mulberry32(SEED);
    S = Math.max(46, Math.min(70, Math.sqrt((W * H) / 40)));
    scale = S / 60;
    var pad = S * 0.8;
    var sites = poisson(rand, -pad, -pad, W + pad, H + pad, S);
    var links = gabriel(sites, S * 1.85);

    atoms = []; bridges = []; bonds = [];
    sites.forEach(function (p) { atoms.push(newAtom(rand, p[0], p[1], true)); });
    links.forEach(function (l, index) {
      var A = sites[l[0]], B = sites[l[1]];
      var dx = B[0] - A[0], dy = B[1] - A[1], d = Math.sqrt(dx * dx + dy * dy);
      var o = atoms.length;
      atoms.push(newAtom(rand, 0, 0, false));
      bridges.push({
        a: l[0], b: l[1], o: o, d: d,
        mx: (A[0] + B[0]) / 2, my: (A[1] + B[1]) / 2,
        ux: dx / d, uy: dy / d, nx: -dy / d, ny: dx / d,
        side: rand() < 0.5 ? -1 : 1,
        bend0: d * (0.12 + 0.08 * rand()),   // ordinary M–O–M bridge
        bend1: d * (0.30 + 0.06 * rand()),   // weak: oxygen pushed out, bonds stretched
        slide: d * (rand() - 0.5) * 0.14,
        w: 0, target: 0
      });
      bonds.push({ a: l[0], b: o, br: index, brokeAt: 0, healAt: 0 });
      bonds.push({ a: o, b: l[1], br: index, brokeAt: 0, healAt: 0 });
    });

    var adj = sites.map(function () { return []; });
    bridges.forEach(function (br, i) {
      adj[br.a].push({ to: br.b, br: i });
      adj[br.b].push({ to: br.a, br: i });
    });

    layouts.percolating = percolatingLayout(rand, sites, adj);
    layouts.clustered = clusteredLayout(rand, sites, adj, layouts.percolating.length);
    spanSize = weakNetworks(layouts.percolating).groups.reduce(function (m, g) { return Math.max(m, g.length); }, 0);
    pending = []; rings = [];
    setLayout(mode, true);
    return true;
  }

  /* A wandering path of weak bridges from the left edge to the right edge
     (Dijkstra with random weights), plus a few short side branches. */
  function percolatingLayout(rand, sites, adj) {
    var n = sites.length, i;
    var dist = new Float64Array(n).fill(Infinity), done = new Uint8Array(n);
    var prev = new Int32Array(n).fill(-1), prevBr = new Int32Array(n).fill(-1);
    var weight = bridges.map(function (br) {
      var outside = br.my < H * 0.1 || br.my > H * 0.66 ? 8 : 1;
      return br.d * (0.4 + rand() * 1.6) * outside;
    });
    var starts = 0;
    for (i = 0; i < n; i++) {
      if (sites[i][0] < S * 0.4 && sites[i][0] > -S && sites[i][1] > H * 0.22 && sites[i][1] < H * 0.58) { dist[i] = 0; starts++; }
    }
    if (!starts) return [];
    var end = -1;
    for (;;) {
      var u = -1, best = Infinity;
      for (i = 0; i < n; i++) if (!done[i] && dist[i] < best) { best = dist[i]; u = i; }
      if (u < 0) break;
      done[u] = 1;
      if (sites[u][0] > W - S * 0.4) { end = u; break; }
      for (var k = 0; k < adj[u].length; k++) {
        var e = adj[u][k], nd = dist[u] + weight[e.br];
        if (nd < dist[e.to]) { dist[e.to] = nd; prev[e.to] = u; prevBr[e.to] = e.br; }
      }
    }
    if (end < 0) return [];
    var chosen = {}, list = [], path = [];
    for (var v = end; prevBr[v] >= 0; v = prev[v]) { chosen[prevBr[v]] = 1; list.push(prevBr[v]); path.push(v); }
    path.forEach(function (v) {
      if (rand() > 0.38) return;
      var options = adj[v].filter(function (e) { return !chosen[e.br] && inView(sites[e.to], S * 0.3); });
      if (!options.length) return;
      var pick = options[Math.floor(rand() * options.length)];
      chosen[pick.br] = 1;
      list.push(pick.br);
    });
    return list;
  }

  /* About as many weak bridges, gathered into small compact clusters with at
     least one ordinary atom between neighbouring clusters. */
  function clusteredLayout(rand, sites, adj, total) {
    var candidates = [];
    sites.forEach(function (p, i) { if (inView(p, S * 0.9) && p[1] > S * 0.6 && p[1] < H * 0.64) candidates.push(i); });
    shuffle(candidates, rand);
    var blocked = {}, list = [];
    for (var c = 0; c < candidates.length && list.length < total; c++) {
      var seed = candidates[c];
      if (blocked[seed]) continue;
      var arms = shuffle(adj[seed].filter(function (e) {
        return !blocked[e.to] && inView(sites[e.to], S * 0.3);
      }), rand).slice(0, 3);
      if (arms.length < 2) continue;
      var members = [seed];
      arms.forEach(function (e) { members.push(e.to); list.push(e.br); });
      // close a small loop where two arms are linked to each other
      for (var i = 0; i < arms.length; i++) {
        for (var j = i + 1; j < arms.length; j++) {
          adj[arms[i].to].forEach(function (e) {
            if (e.to === arms[j].to && list.indexOf(e.br) < 0) list.push(e.br);
          });
        }
      }
      members.forEach(function (m) {
        blocked[m] = 1;
        adj[m].forEach(function (e) { blocked[e.to] = 1; });
      });
    }
    return list;
  }

  function setLayout(name, instant) {
    mode = name;
    var on = {};
    layouts[name].forEach(function (i) { on[i] = 1; });
    bridges.forEach(function (br, i) {
      br.target = on[i] ? 1 : 0;
      if (instant) br.w = br.target;
    });
    bonds.forEach(function (b) { b.brokeAt = 0; b.healAt = 0; });
    pending = [];
  }

  /* Groups of atoms joined by weak bonds, for a given arrangement. */
  function weakNetworks(list) {
    var id = new Int32Array(atoms.length).fill(-1), groups = [];
    var nb = atoms.map(function () { return []; });
    list.forEach(function (i) {
      var br = bridges[i];
      nb[br.a].push(br.o); nb[br.o].push(br.a);
      nb[br.o].push(br.b); nb[br.b].push(br.o);
    });
    for (var i = 0; i < atoms.length; i++) {
      if (id[i] >= 0 || !nb[i].length) continue;
      var g = groups.length, members = [i];
      id[i] = g;
      for (var q = 0; q < members.length; q++) {
        nb[members[q]].forEach(function (j) { if (id[j] < 0) { id[j] = g; members.push(j); } });
      }
      groups.push(members);
    }
    return { id: id, groups: groups, nb: nb };
  }

  /* ------------------------------------------------------ a radiation hit */

  function hit(px, py) {
    if (!atoms.length || !layouts[mode].length) return;
    var net = weakNetworks(layouts[mode]);
    var best = -1, bestD = Infinity;
    for (var i = 0; i < atoms.length; i++) {
      if (net.id[i] < 0) continue;
      var a = atoms[i];
      if (a.x < 0 || a.x > W || a.y < 0 || a.y > H) continue;
      var dx = a.x - px, dy = a.y - py, d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = i; }
    }
    if (best < 0) return;

    var group = net.id[best], members = net.groups[group];
    var depth = {}, queue = [best];
    depth[best] = 0;
    for (var q = 0; q < queue.length; q++) {
      var u = queue[q];
      net.nb[u].forEach(function (j) { if (depth[j] === undefined) { depth[j] = depth[u] + 1; queue.push(j); } });
    }

    var t0 = performance.now(), share = 1 / members.length;
    members.forEach(function (m) { pending.push({ atom: m, at: t0 + depth[m] * STEP, amount: share }); });
    rings.push({ x: atoms[best].x, y: atoms[best].y, at: t0 });

    var concentrated = members.length * 2 < spanSize, broken = 0;
    if (concentrated) {
      bonds.forEach(function (b) {
        if (bridges[b.br].target === 1 && net.id[b.a] === group) {
          b.brokeAt = t0 + Math.max(depth[b.a], depth[b.b]) * STEP + 180;
          b.healAt = b.brokeAt + BREAK_MS;
          broken++;
        }
      });
    }

    say(concentrated
      ? "The hit stayed on " + members.length + " atoms and broke " + broken + " weak bonds."
      : "The hit spread over " + members.length + " atoms along the weak bonds. No bonds broke.");
    start();
  }

  function hitSomewhere() {
    var net = weakNetworks(layouts[mode]);
    if (!net.groups.length) return;
    var visibleGroups = net.groups.filter(function (g) {
      return g.some(function (i) { return inView([atoms[i].x0, atoms[i].y0], 0); });
    });
    var pool = visibleGroups.length ? visibleGroups : net.groups;
    var g = pool[Math.floor(Math.random() * pool.length)];
    var a = atoms[g[Math.floor(g.length / 2)]];
    hit(a.x, a.y);
  }

  /* ---------------------------------------------------- motion and drawing */

  function step(now, dt) {
    for (var i = pending.length - 1; i >= 0; i--) {
      if (pending[i].at <= now) {
        var arrived = atoms[pending[i].atom];
        arrived.e += pending[i].amount;
        arrived.flash = 1;   // the visible front of the hit as it travels
        pending.splice(i, 1);
      }
    }

    var rate = reduceMotion ? 1 : dt / 0.7;
    bridges.forEach(function (br) {
      if (br.w !== br.target) {
        br.w += (br.target > br.w ? 1 : -1) * rate;
        if (Math.abs(br.w - br.target) <= rate) br.w = br.target;
      }
      var bend = br.bend0 + (br.bend1 - br.bend0) * ease(br.w);
      var o = atoms[br.o];
      o.x0 = br.mx + br.ux * br.slide + br.nx * br.side * bend;
      o.y0 = br.my + br.uy * br.slide + br.ny * br.side * bend;
    });

    var decay = Math.exp(-dt / 0.95), fade = Math.exp(-dt / 0.32), t = now / 1000, span = Math.max(spanSize, 1);
    atoms.forEach(function (a) {
      a.e *= decay;
      if (a.e < 1e-4) a.e = 0;
      a.flash *= fade;
      if (a.flash < 0.01) a.flash = 0;
      a.heat = Math.min(1.25, a.e * span * 0.32);
      var thermal = reduceMotion ? 0 : (a.metal ? 0.8 : 1.2) * scale;
      var shake = reduceMotion ? 0 : a.heat * 5 * scale;
      a.x = a.x0 + thermal * Math.sin(a.f1 * t + a.p1) + shake * Math.sin(a.f1 * 13 * t + a.p2);
      a.y = a.y0 + thermal * Math.cos(a.f2 * t + a.p2) + shake * Math.cos(a.f2 * 13 * t + a.p1);
    });
  }

  function draw(now) {
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = "round";

    // ordinary bonds, all in one stroke
    ctx.beginPath();
    bonds.forEach(function (b) {
      if (bridges[b.br].w >= 0.999) return;
      var A = atoms[b.a], B = atoms[b.b];
      ctx.moveTo(A.x, A.y);
      ctx.lineTo(B.x, B.y);
    });
    ctx.strokeStyle = "rgba(222, 236, 228, 0.3)";
    ctx.lineWidth = 1.5 * scale;
    ctx.stroke();

    // weak bonds
    bonds.forEach(function (b) {
      var br = bridges[b.br];
      if (br.w <= 0.001) return;
      var A = atoms[b.a], B = atoms[b.b];
      var broken = b.brokeAt && now >= b.brokeAt && now < b.healAt;
      var back = b.healAt && now >= b.healAt ? Math.min(1, (now - b.healAt) / 500) : 1;
      var alpha = 0.95 * ease(br.w) * (broken ? 0.5 : back);
      ctx.strokeStyle = rgba(gold, alpha);
      ctx.lineWidth = (2.3 + Math.max(A.heat, B.heat) * 1.4) * scale;
      ctx.beginPath();
      if (broken) {
        var mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
        ctx.moveTo(A.x, A.y); ctx.lineTo(A.x + (mx - A.x) * 0.5, A.y + (my - A.y) * 0.5);
        ctx.moveTo(B.x, B.y); ctx.lineTo(B.x + (mx - B.x) * 0.5, B.y + (my - B.y) * 0.5);
      } else {
        ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y);
      }
      ctx.stroke();

      // a brief spark where a bond snaps
      var since = now - b.brokeAt;
      if (b.brokeAt && since >= 0 && since < 420) {
        var p = since / 420, cx = (A.x + B.x) / 2, cy = (A.y + B.y) / 2;
        ctx.strokeStyle = rgba([255, 244, 214], 0.9 * (1 - p));
        ctx.lineWidth = 1.4 * scale;
        ctx.beginPath();
        for (var k = 0; k < 6; k++) {
          var ang = k * (TAU / 6) + b.br, r0 = (2 + p * 4) * scale, r1 = (4 + p * 11) * scale;
          ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
          ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
        }
        ctx.stroke();
      }
    });

    // the front of a hit, running along the weak bonds it reaches
    ctx.lineWidth = 3.6 * scale;
    bonds.forEach(function (b) {
      var A = atoms[b.a], B = atoms[b.b], f = Math.min(A.flash, B.flash);
      if (f < 0.05 || bridges[b.br].w < 0.5) return;
      if (b.brokeAt && now >= b.brokeAt && now < b.healAt) return;
      ctx.strokeStyle = rgba([255, 238, 200], 0.85 * f);
      ctx.beginPath();
      ctx.moveTo(A.x, A.y);
      ctx.lineTo(B.x, B.y);
      ctx.stroke();
    });

    // glow around atoms carrying energy
    atoms.forEach(function (a) {
      if (a.heat < 0.02) return;
      var r = ((a.metal ? 5.2 : 3.2) + a.heat * 13) * scale;
      var g = ctx.createRadialGradient(a.x, a.y, 0, a.x, a.y, r);
      g.addColorStop(0, rgba(gold, Math.min(0.75, a.heat * 0.6)));
      g.addColorStop(1, rgba(gold, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(a.x, a.y, r, 0, TAU);
      ctx.fill();
    });

    // oxygen, then metal atoms
    ctx.fillStyle = "rgb(138, 188, 166)";
    ctx.beginPath();
    atoms.forEach(function (a) {
      if (a.metal) return;
      ctx.moveTo(a.x + 3 * scale, a.y);
      ctx.arc(a.x, a.y, 3 * scale, 0, TAU);
    });
    ctx.fill();

    ctx.fillStyle = "rgb(236, 243, 239)";
    ctx.beginPath();
    atoms.forEach(function (a) {
      if (!a.metal) return;
      ctx.moveTo(a.x + 5.2 * scale, a.y);
      ctx.arc(a.x, a.y, 5.2 * scale, 0, TAU);
    });
    ctx.fill();

    // hot atoms turn gold
    atoms.forEach(function (a) {
      if (a.heat < 0.05) return;
      ctx.fillStyle = rgba(gold, Math.min(1, a.heat));
      ctx.beginPath();
      ctx.arc(a.x, a.y, (a.metal ? 5.2 : 3) * scale, 0, TAU);
      ctx.fill();
    });

    // a small ring as the front passes each atom
    ctx.lineWidth = 1.3 * scale;
    atoms.forEach(function (a) {
      if (a.flash < 0.05) return;
      ctx.strokeStyle = rgba([255, 238, 200], 0.8 * a.flash);
      ctx.beginPath();
      ctx.arc(a.x, a.y, ((a.metal ? 5.2 : 3) + 2 + (1 - a.flash) * 9) * scale, 0, TAU);
      ctx.stroke();
    });

    // where the hit landed
    rings = rings.filter(function (r) { return now - r.at < 900; });
    rings.forEach(function (r) {
      var p = Math.max(0, (now - r.at) / 900);
      ctx.strokeStyle = rgba(gold, 0.85 * (1 - p));
      ctx.lineWidth = 1.6 * scale;
      ctx.beginPath();
      ctx.arc(r.x, r.y, (6 + p * 64) * scale, 0, TAU);
      ctx.stroke();
    });
  }

  function busy(now) {
    if (pending.length || rings.length) return true;
    for (var i = 0; i < bridges.length; i++) if (bridges[i].w !== bridges[i].target) return true;
    for (i = 0; i < atoms.length; i++) if (atoms[i].e > 0 || atoms[i].flash > 0) return true;
    for (i = 0; i < bonds.length; i++) if (bonds[i].healAt && now < bonds[i].healAt + 500) return true;
    return false;
  }

  function frame(ts) {
    raf = 0;
    if (!visible || document.hidden) { lastTs = 0; return; }
    var dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 1 / 60;
    lastTs = ts;
    step(ts, dt);
    draw(ts);
    if (!reduceMotion || busy(ts)) raf = window.requestAnimationFrame(frame);
    else lastTs = 0;
  }

  function start() {
    if (!raf && visible && !document.hidden) raf = window.requestAnimationFrame(frame);
  }

  function rebuild() {
    if (!build()) return;
    var now = performance.now();
    step(now, 0);
    draw(now);
    view.classList.add("is-live");
    start();
  }

  /* ------------------------------------------------------------- wiring */

  view.addEventListener("click", function (event) {
    var r = view.getBoundingClientRect();
    interacted = true;
    hit(event.clientX - r.left, event.clientY - r.top);
  });

  if (hitButton) {
    hitButton.addEventListener("click", function () { interacted = true; hitSomewhere(); });
  }

  modeButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      var next = button.getAttribute("data-mode");
      interacted = true;
      if (next === mode || !layouts[next]) return;
      modeButtons.forEach(function (b) { b.setAttribute("aria-pressed", b === button ? "true" : "false"); });
      setLayout(next, reduceMotion);
      say(next === "clustered"
        ? "Now the weak bonds sit in small, separate clusters. Click the network to send a hit."
        : "Now the weak bonds link into one network across the figure. Click the network to send a hit.");
      start();
    });
  });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (!visible) return;
      start();
      if (!demoDone && !reduceMotion) {
        demoDone = true;
        window.setTimeout(function () { if (!interacted) hitSomewhere(); }, 1200);
      }
    }, { threshold: 0.3 }).observe(view);
  }

  document.addEventListener("visibilitychange", function () { if (!document.hidden) start(); });

  function scheduleRebuild() {
    var r = view.getBoundingClientRect();
    if (Math.abs(r.width - W) < 1 && Math.abs(r.height - H) < 1) return;
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(rebuild, 120);
  }

  if ("ResizeObserver" in window) new ResizeObserver(scheduleRebuild).observe(view);
  else window.addEventListener("resize", scheduleRebuild);

  rebuild();
})();
