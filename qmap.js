/* The question map.
   A living node map in the spirit of a friend's node map, dressed somewhere between
   Dr. Tamsin's sites and the Coevolution Conference.
   Center -> branches -> questions -> replies. A reply is either an answer
   (a small bead) or a follow-up question (a new node people can answer),
   so questions can grow questions upon questions. Tiny ants walk the
   trails, some carrying leaves, like the ants in the TEEMLab logo.
   Data comes from questions.js; replies are saved through store.js. */
(function () {
  "use strict";
  var Q = window.QMAP, store = window.QStore, GEO = window.QGeo || { on: false };

  var NS = "http://www.w3.org/2000/svg";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var STANCE = {
    agree: { label: "Agree", color: "#6f9b2f" },
    disagree: { label: "Disagree", color: "#c4603f" },
    depends: { label: "It depends", color: "#d08a1a" }
  };
  var FOLLOW = "#8a5ab8";

  var host = document.getElementById("qmap");
  var svg = document.getElementById("qsvg");
  var panel = document.getElementById("qpanel");
  var inner = document.getElementById("qinner");
  var list = document.getElementById("qlist");
  var sky = el("g", { "class": "sky" });
  var world = el("g"), gRealm = el("g", { "class": "realms" }), gEdges = el("g", { "class": "edges" }), gBeads = el("g", { "class": "beads" }), gNodes = el("g", { "class": "nodes" });
  world.appendChild(gRealm); world.appendChild(gEdges); world.appendChild(gBeads); world.appendChild(gNodes);
  svg.appendChild(defs()); haloFill("#f2c45f"); svg.appendChild(sky); svg.appendChild(world);

  var nodes = [], byId = {}, edges = [], kids = {}, pending = [];
  var OPENED = {}; try { OPENED = JSON.parse(localStorage.getItem("qmap:opened") || "{}"); } catch (e) {}
  /* A seed opens for good: when you tap it, or once anyone has replied to it */
  function openBud(n, mine) {
    if (!n.bud || n.open) return;
    n.open = true; n.grow = 0; n.g.classList.remove("bud");
    if (n.edge) n.edge.p.classList.remove("budedge");
    if (mine) { OPENED[n.id] = 1; try { localStorage.setItem("qmap:opened", JSON.stringify(OPENED)); } catch (e) {} }
  }
  var selected = null, highlight = null, frozen = false, linking = null;
  var W = 0, H = 0, cam = { x: 0, y: 0, k: 1 }, goal = { x: 0, y: 0, k: 1 }, home = { x: 0, y: 0, k: 1 }, camSet = false;

  /* ---------- helpers ---------- */
  function el(tag, attrs) {
    var e = document.createElementNS(NS, tag);
    for (var a in attrs || {}) e.setAttribute(a, attrs[a]);
    return e;
  }
  function h(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  var haloDefs, haloSeen = haloSeen || {};   // defs() runs before this line, so don't reset haloDefs here
  function haloFill(color) {
    var k = String(color).replace(/[^0-9a-z]/gi, "");
    haloSeen = haloSeen || {};
    if (!haloSeen[k] && haloDefs) {
      var g = el("radialGradient", { id: "halo-" + k });
      [["0", "1"], [".35", ".85"], [".7", ".3"], ["1", "0"]].forEach(function (st) { g.appendChild(el("stop", { offset: st[0], "stop-color": color, "stop-opacity": st[1] })); });
      haloDefs.appendChild(g); haloSeen[k] = true;
    }
    return "url(#halo-" + k + ")";
  }
  function defs() {
    var d = el("defs"), f = el("filter", { id: "soft", x: "-100%", y: "-100%", width: "300%", height: "300%" });
    haloDefs = d;
    f.appendChild(el("feGaussianBlur", { stdDeviation: "8" }));
    d.appendChild(f);
    var fog = el("radialGradient", { id: "realmfog" });
    [["0", "#141b2b", ".92"], [".55", "#1e2740", ".78"], [".8", "#2b2a4a", ".35"], ["1", "#2b2a4a", "0"]].forEach(function (s) { fog.appendChild(el("stop", { offset: s[0], "stop-color": s[1], "stop-opacity": s[2] })); });
    d.appendChild(fog);
    // one ant, facing right; the trail ants are copies of it
    var ant = el("g", { id: "ant" });
    ant.appendChild(el("path", { d: "M-1 0L-2.6-2.7M-1 0L-2.6 2.7M0 0L-.2-3M0 0L-.2 3M1 0L2.5-2.5M1 0L2.5 2.5M3 -.6L4.6-2M3 .6L4.6 2", stroke: "#3b2b22", "stroke-width": ".55", fill: "none", "stroke-linecap": "round" }));
    ant.appendChild(el("ellipse", { cx: "-3.3", cy: "0", rx: "2.5", ry: "1.75", fill: "#3b2b22" }));
    ant.appendChild(el("ellipse", { cx: "0", cy: "0", rx: "1.5", ry: "1", fill: "#3b2b22" }));
    ant.appendChild(el("circle", { cx: "2.5", cy: "0", r: "1.25", fill: "#3b2b22" }));
    d.appendChild(ant);
    // the same ant with its legs wiggling, shown while someone presses and holds it
    var wig = el("g", { id: "antwig" });
    wig.appendChild(el("path", { "class": "wiglegs", d: "M-1 0L-2.6-2.7M-1 0L-2.6 2.7M0 0L-.2-3M0 0L-.2 3M1 0L2.5-2.5M1 0L2.5 2.5M3 -.6L4.6-2M3 .6L4.6 2", stroke: "#3b2b22", "stroke-width": ".55", fill: "none", "stroke-linecap": "round" }));
    wig.appendChild(el("ellipse", { cx: "-3.3", cy: "0", rx: "2.5", ry: "1.75", fill: "#3b2b22" }));
    wig.appendChild(el("ellipse", { cx: "0", cy: "0", rx: "1.5", ry: "1", fill: "#3b2b22" }));
    wig.appendChild(el("circle", { cx: "2.5", cy: "0", r: "1.25", fill: "#3b2b22" }));
    d.appendChild(wig);
    var leaf = el("g", { id: "leafant" });
    leaf.appendChild(el("use", { href: "#ant" }));
    leaf.appendChild(el("path", { d: "M2.2-1.2C3-6 8-7.5 10-6.5C8.5-3 5-1 2.2-1.2Z", fill: "#7fb236" }));
    leaf.appendChild(el("path", { d: "M2.6-1.5L9-6", stroke: "#5c8a22", "stroke-width": ".35" }));
    d.appendChild(leaf);
    // an enlightened ant: gold, with a soft glow around it
    // the glow is a gradient, not a blur filter: blurring moving ants every frame made
    // phones flash once zoomed in close, where each glow covers much of the screen
    var zg = el("radialGradient", { id: "zenglow" });
    zg.appendChild(el("stop", { offset: "0", "stop-color": "#ffd76a", "stop-opacity": ".75" }));
    zg.appendChild(el("stop", { offset: ".45", "stop-color": "#fff1c2", "stop-opacity": ".45" }));
    zg.appendChild(el("stop", { offset: "1", "stop-color": "#fff1c2", "stop-opacity": "0" }));
    d.appendChild(zg);
    var zen = el("g", { id: "zenant" });
    zen.appendChild(el("circle", { r: "14", fill: "url(#zenglow)" }));
    zen.appendChild(el("path", { d: "M-1 0L-2.6-2.7M-1 0L-2.6 2.7M0 0L-.2-3M0 0L-.2 3M1 0L2.5-2.5M1 0L2.5 2.5M3 -.6L4.6-2M3 .6L4.6 2", stroke: "#b07a1a", "stroke-width": ".55", fill: "none", "stroke-linecap": "round" }));
    zen.appendChild(el("ellipse", { cx: "-3.3", cy: "0", rx: "2.5", ry: "1.75", fill: "#e8b04a" }));
    zen.appendChild(el("ellipse", { cx: "0", cy: "0", rx: "1.5", ry: "1", fill: "#e8b04a" }));
    zen.appendChild(el("circle", { cx: "2.5", cy: "0", r: "1.25", fill: "#e8b04a" }));
    d.appendChild(zen);
    return d;
  }
  function rad(deg) { return deg * Math.PI / 180; }
  function clip(s, n) { s = String(s || ""); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "\u2026" : s; }
  function ago(iso) {
    var s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (s < 60) return "just now";
    if (s < 3600) return Math.floor(s / 60) + " min ago";
    if (s < 86400) return Math.floor(s / 3600) + " hr ago";
    var d = Math.floor(s / 86400); return d === 1 ? "yesterday" : d + " days ago";
  }
  function wobble(r) {
    // a slightly hand-drawn circle, like a friend's node map
    var pts = [], k = 10, ph = Math.random() * 6.28, i;
    for (i = 0; i < k; i++) {
      var a = i / k * 6.283, rr = r * (1 + .09 * Math.sin(a * 3 + ph) + .05 * Math.sin(a * 5 - ph));
      pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
    }
    var d = "M" + ((pts[0][0] + pts[k - 1][0]) / 2).toFixed(1) + " " + ((pts[0][1] + pts[k - 1][1]) / 2).toFixed(1);
    for (i = 0; i < k; i++) {
      var p = pts[i], q = pts[(i + 1) % k];
      d += "Q" + p[0].toFixed(1) + " " + p[1].toFixed(1) + " " + ((p[0] + q[0]) / 2).toFixed(1) + " " + ((p[1] + q[1]) / 2).toFixed(1);
    }
    return d + "Z";
  }
  function stars() {
    // drifting gold and lavender dust instead of a night sky
    sky.textContent = "";
    var n = Math.round(W * H / 6500), cols = ["#e3a72f", "#b48ee8", "#ffffff", "#9ccc5a", "#5fb7c0"];
    for (var i = 0; i < n; i++) {
      var c = el("circle", { cx: (Math.random() * W).toFixed(1), cy: (Math.random() * H).toFixed(1), r: (Math.random() < .1 ? 1.8 : .7 + Math.random() * .8).toFixed(2), fill: cols[i % cols.length] });
      c.style.opacity = (.25 + Math.random() * .5).toFixed(2);
      if (!reduce && Math.random() < .35) { c.setAttribute("class", "tw"); c.style.animationDelay = (Math.random() * 6).toFixed(1) + "s"; }
      sky.appendChild(c);
    }
  }

  /* ---------- graph ---------- */
  function addNode(n) {
    n.x = n.x0; n.y = n.y0; n.phase = Math.random() * 6.28; n.grow = n.fresh ? 0 : 1;
    n.amp = reduce ? 0 : ({ center: 3, branch: 7, q: 7, fq: 5, ans: 3 })[n.kind];
    nodes.push(n); byId[n.id] = n;
    var g = el("g", { "class": n.kind === "ans" ? "reply" : "node" });
    if (n.kind !== "ans") {
      g.setAttribute("tabindex", "0");
      g.setAttribute("role", "button");
      g.setAttribute("aria-label", n.label);
      // a soft glow made with a gradient, not a blur filter: blurring 100+ moving circles every
      // frame made phones flash and stutter (Chipper, Dec 21)
      g.appendChild(el("circle", { "class": "halo", r: n.r * 2.7, fill: haloFill(n.color) }));
      g.appendChild(el("circle", { "class": "ring", r: n.r + 8, stroke: n.color }));
      g.appendChild(el("path", { "class": "core", d: wobble(n.r), fill: n.color, "fill-opacity": ".22", stroke: n.color, "stroke-width": n.kind === "center" ? 2 : 1.6 }));
      g.appendChild(el("circle", { "class": "pip", r: n.r * (n.kind === "center" ? .34 : .42), fill: n.color }));
      var t = el("text", { "class": "lbl " + n.kind, fill: n.kind === "center" ? "#1d4e5c" : n.color });
      var side = n.parent ? (n.x0 >= n.parent.x0 ? 1 : -1) : 0;
      if (n.kind === "center") { t.setAttribute("text-anchor", "middle"); t.setAttribute("x", 0); t.setAttribute("y", n.r + 36); }
      else { t.setAttribute("text-anchor", side > 0 ? "start" : "end"); t.setAttribute("x", side * (n.r + 11)); t.setAttribute("y", 5); }
      t.textContent = n.short || n.label;
      g.appendChild(t);
      if (n.kind !== "center") { n.lbl = t; n.side = side || 1; n.flip = 0; }
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(n); } });
    } else {
      var c = el("circle", { r: n.r, fill: n.color, "fill-opacity": ".85" });
      var tt = el("title"); tt.textContent = n.label; c.appendChild(tt);
      g.appendChild(c);
    }
    if (n.big) g.classList.add("big");
    if (n.bud) { n.open = !!OPENED[n.id]; if (!n.open) g.classList.add("bud"); }
    g.__node = n; n.g = g;
    gNodes.appendChild(g);
    return n;
  }
  function addEdge(a, b) {
    var w = { branch: 8, q: 3, fq: 2, ans: 1.3 }[b.kind];
    var p = el("path", { fill: "none", stroke: b.color, "stroke-width": w, "stroke-linecap": "round", opacity: ".42" });
    gEdges.appendChild(p);
    var e = { a: a, b: b, p: p, bend: (Math.random() - .5) * .45, beads: [] };
    if (b.bud && !b.open) { p.classList.add("budedge"); b.edge = e; }
    // Ants are born, not placed: one per thing the class adds (see bornAnt). Answer trails keep a small dot.
    var nb = { ans: 1 }[b.kind] || 0;
    e.w0 = w;
    for (var i = 0; i < nb; i++) addBead(e, i / nb + Math.random() * .12, i % 2 === 1);
    edges.push(e);
    return e;
  }
  function addBead(e, off, back) {
    var b = e.b;
    var bd = { off: off, sp: .000045 + Math.random() * .00003, back: back };
    if (b.kind === "ans") {
      bd.c = el("circle", { r: 1.8, fill: b.color });
    } else {
      // ants: those heading out along big trails carry a leaf
      var sc = { branch: 1.7, q: 1.3, fq: 1.05 }[b.kind];
      bd.c = el("use", { href: !bd.back && b.kind !== "fq" ? "#leafant" : "#ant" });
      bd.sc = sc; bd.ant = true;
    }
    gBeads.appendChild(bd.c);
    e.beads.push(bd);
    return bd;
  }

  /* ---------- born ants (Chipper's rule, Dec 21) ----------
     One ant comes into existence for every thing the class adds: an answer, a
     follow-up, a flip or a connection. Its home hill is the thing it came FROM
     (the question that got answered), so a question only becomes a hill once
     somebody answers it. A new ant sets off from its hill straight away carrying
     a leaf to the new thing, then shuttles back and forth. Its name comes from
     its reply's id (no AI), so it is the same ant for everyone, every visit. */
  var ANTNAMES = ["Wren", "Moss", "Pip", "Fern", "Juniper", "Clover", "Sorrel", "Bramble", "Tansy", "Nettle", "Basil", "Sage", "Rue", "Yarrow", "Bean", "Pebble", "Twig", "Burr", "Thistle", "Hazel", "Rowan", "Maple", "Olive", "Pepper", "Sprout", "Dot", "Crumb", "Button", "Acorn", "Mallow", "Lichen", "Quill", "Tuft", "Sedge", "Midge", "Bodhi", "Chicory", "Fennel", "Marigold", "Nutmeg"];
  function idHash(str) { var x = 2166136261; for (var i = 0; i < str.length; i++) { x ^= str.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; }
  var bornCount = 0;
  function bornAnt(e, home, r, fresh, lvl) {
    var hsh = idHash(String(r.id) + (lvl ? ":" + lvl : ""));
    var bd = { born: true, ant: true, sc: 1.15, home: home, row: r, name: ANTNAMES[hsh % ANTNAMES.length],
      sp: .00005 + (hsh % 1000) / 1000 * .00003, off: fresh ? 0 : (hsh % 997) / 997, t0: fresh ? performance.now() : 0 };
    // about one in three is one of the motley crew: walks a bit, forgets why, turns back
    if (hsh % 3 === 2 && !fresh) { bd.dither = .05 + (hsh % 7) / 100; bd.ph = (hsh % 628) / 100; bd.dsp = .0009 + (hsh % 8) / 10000; }
    bd.c = el("use", { href: "#leafant" });
    if (lvl) { bd.up = true; bd.home = null; }   // its hill is whatever the trail starts from (refold can move it)
    gBeads.appendChild(bd.c); e.beads.push(bd); bornCount++;
    return bd;
  }
  /* Chipper: when something is added, every question up the chain that led to it
     (follow-up, statement, branch, the center) also gets an ant, walking the trail
     one step toward the new thing. Answers in the chain don't add extra ants. */
  function upChain(from, r, fresh) {
    var child = from, x = from.parent, lvl = 1;
    while (x && lvl < 8) {
      if (x.kind !== "ans") {
        for (var i = 0; i < edges.length; i++) { var e = edges[i]; if (e.a === x && e.b === child && !e.link) { bornAnt(e, x, r, fresh, lvl); break; } }
      }
      child = x; x = x.parent; lvl++;
    }
  }

  /* ---------- pheromone trails and mood rings ----------
     Like real ant trails, a path gets stronger the more it is used: its width
     comes from how many ants walk it (every reply sends one up each trail it hangs from).
     Each question also wears a thin ring split by how people answered:
     agree, disagree, it depends. */
  var MOOD = ["agree", "depends", "disagree"];
  function heat() {
    edges.forEach(function (e) {
      if (e.link) return;
      if (e.b.isFlip) return;
      // Chipper: the ants decide how big a path is. More ants walking it, thicker and brighter.
      var n = (e.beads || []).filter(function (bd) { return bd.born; }).length;
      var k = Math.min(1, Math.sqrt(n) / 5);           // 25+ ants = full strength
      e.p.setAttribute("stroke-width", Math.min(14, 1 + 1.5 * Math.sqrt(n)).toFixed(2));
      e.p.setAttribute("opacity", (.3 + .5 * k).toFixed(2));
    });
    nodes.forEach(function (n) {
      if (n.kind === "ans" && !n.big && (kids[n.id] || []).length) { n.big = true; n.r = 7; n.g.querySelector("circle").setAttribute("r", 7); }
      if (n.kind === "q" || n.kind === "fq" || (n.kind === "ans" && n.big)) mood(n);
    });
  }
  function mood(n) {
    var c = { agree: 0, disagree: 0, depends: 0 }, tot = 0;
    (kids[n.id] || []).forEach(function (r) { if (r.kind !== "question" && c[r.stance] != null) { c[r.stance]++; tot++; } });
    if (n.moodG) { n.moodG.remove(); n.moodG = null; }
    if (!tot) return;
    var R = n.r + 4.5, C = 2 * Math.PI * R, at = 0, gap = tot > 1 ? 1.6 : 0;
    var g = el("g", { "class": "mood", transform: "rotate(-90)" });
    var t = el("title"); t.textContent = MOOD.filter(function (k) { return c[k]; }).map(function (k) { return c[k] + " " + STANCE[k].label.toLowerCase(); }).join(", ");
    g.appendChild(t);
    MOOD.forEach(function (k) {
      if (!c[k]) return;
      var len = C * c[k] / tot;
      g.appendChild(el("circle", { r: R, fill: "none", stroke: STANCE[k].color, "stroke-width": 2.6, "stroke-linecap": "round",
        "stroke-dasharray": Math.max(.1, len - gap).toFixed(2) + " " + C.toFixed(2), "stroke-dashoffset": (-at).toFixed(2) }));
      at += len;
    });
    n.g.insertBefore(g, n.g.querySelector(".pip") || n.g.firstChild);
    n.moodG = g;
  }

  var center = addNode({ id: "center", kind: "center", x0: 0, y0: 0, r: 26, color: "#e3a72f", label: Q.center.title, data: { id: "center", text: Q.center.title } });
  var NB = Q.branches.length;
  var angles = NB === 4 ? [-112, -22, 62, 158] : Q.branches.map(function (_, i) { return -112 + i * 360 / NB; });
  var fan = NB > 4 ? 27 : 44, BR = NB > 4 ? 1.22 : 1;
  Q.branches.forEach(function (b, bi) {
    var a = rad(angles[bi % angles.length]);
    var bn = addNode({ id: "b:" + b.id, kind: "branch", x0: Math.cos(a) * 250 * BR, y0: Math.sin(a) * 215 * BR, r: 15, color: b.color, label: b.title, data: b, parent: center });
    addEdge(center, bn);
    var main = b.questions.filter(function (q) { return !q.bud; }), buds = b.questions.filter(function (q) { return q.bud; });
    // a branch made only of buds lays them out like ordinary questions
    if (!main.length) { main = buds; buds = []; }
    var n = main.length, m = buds.length;
    main.forEach(function (q, qi) {
      var qa = a + rad((qi - (n - 1) / 2) * fan);
      var dist = (NB > 4 ? 160 : 185) + (qi % 2) * (NB > 4 ? 85 : 26);
      var qn = addNode({ id: "q:" + q.id, kind: "q", x0: bn.x0 + Math.cos(qa) * dist, y0: bn.y0 + Math.sin(qa) * dist * .9,
        r: 10, color: b.color, label: q.text, short: q.short, data: q, branch: b, parent: bn, bud: !!q.bud });
      addEdge(bn, qn);
    });
    // seeds from Tamsin's Live Lab wait on an outer arc until someone opens them
    buds.forEach(function (q, j) {
      var qa = a + rad((j - (m - 1) / 2) * (NB > 4 ? 15 : 20));
      var dist = (NB > 4 ? 330 : 300) + (j % 2) * 55;
      var qn = addNode({ id: "q:" + q.id, kind: "q", x0: bn.x0 + Math.cos(qa) * dist, y0: bn.y0 + Math.sin(qa) * dist * .9,
        r: 10, color: b.color, label: q.text, short: q.short, data: q, branch: b, parent: bn, bud: true });
      addEdge(bn, qn);
    });
  });

  /* ---------- the motley crew ----------
     Tamsin, Dec 20 call: most ants are pretty bad at their work. Some just go
     around in circles, and some wait behind a rock for an ant carrying food,
     take it, and carry it to the nest. "It's okay because collectively
     everyone does better." So a few ants here are not helping. */
  var trails = edges.filter(function (e) { return e.a.kind === "branch" && e.b.kind === "q"; });
  var qnodes = nodes.filter(function (n) { return n.kind === "q"; });
  var crew = [];
  var rockTrails = trails.filter(function (e) { return !e.b.bud; }); if (rockTrails.length < 2) rockTrails = trails;
  function antUse(id, sc) { var u = el("use", { href: id }); gBeads.appendChild(u); return { c: u, sc: sc }; }
  function onTrail(ed, s) {
    var a = ed.a, b = ed.b, q = quad(a, b, ed.bend), u = 1 - s;
    return {
      x: u * u * a.x + 2 * u * s * q.cx + s * s * b.x, y: u * u * a.y + 2 * u * s * q.cy + s * s * b.y,
      ang: Math.atan2(2 * u * (q.cy - a.y) + 2 * s * (b.y - q.cy), 2 * u * (q.cx - a.x) + 2 * s * (b.x - q.cx)) * 180 / Math.PI,
      nx: -(2 * u * (q.cy - a.y) + 2 * s * (b.y - q.cy)), ny: 2 * u * (q.cx - a.x) + 2 * s * (b.x - q.cx)
    };
  }
  // where an ant has been: the hills it visited, newest last (kept short)
  function remember(m, n) {
    if (!n) return;
    var v = m.visits || (m.visits = []);
    if (v.length && v[v.length - 1].n === n) { v[v.length - 1].times++; return; }
    v.push({ n: n, times: 1 }); if (v.length > 8) v.shift();
  }
  function nearestHill(x, y) {
    var best = null, bd = 140;
    nodes.forEach(function (n) {
      if ((n.kind !== "q" && n.kind !== "fq" && n.kind !== "center") || n.hidden || (n.bud && !n.open)) return;
      var d = Math.hypot(n.x - x, n.y - y); if (d < bd) { bd = d; best = n; }
    });
    return best;
  }
  function put(a, x, y, ang, op) {
    if (a.hold) return holdWiggle(a);
    a.x = x; a.y = y; a.ang = ang;
    if (cull(a.c, x < view.x0 || x > view.x1 || y < view.y0 || y > view.y1)) return;
    a.c.setAttribute("transform", "translate(" + x.toFixed(1) + " " + y.toFixed(1) + ") rotate(" + ang.toFixed(1) + ") scale(" + a.sc + ")");
    a.c.setAttribute("opacity", op == null ? ".9" : op.toFixed(2));
  }
  // spinners: chase their own tails next to a question
  [2, 7, 10].forEach(function (i, k) {
    var n = qnodes[i % qnodes.length]; if (!n) return;
    crew.push({ kind: "spin", n: n, a: antUse("#ant", 1.15), r: 7 + k, sp: (k % 2 ? -1 : 1) * (.0035 + k * .0008), ox: (k % 2 ? -1 : 1) * 4, oy: 20 + k * 3 });
  });
  // pacers: walk a little way, change their mind, walk back
  [4, 9].forEach(function (i, k) {
    var ed = trails[i % trails.length]; if (!ed) return;
    crew.push({ kind: "pace", ed: ed, a: antUse("#ant", 1.25), s0: .42 + k * .12, sp: .0011 + k * .0004 });
  });
  /* Rocks. The real one hides the thief (and, tapped five times, opens host
     mode). Decoys look exactly the same and turn up as the map grows. Now and
     then a few ants pick a rock up and carry it somewhere new: never back to a
     spot it was just at or one another rock holds, and more often toward
     trails where the conversation is busy. */
  var ROCK_D = "M-7 3C-8-2-4-6 0-6C5-6 8-2 7 3C5 5-5 5-7 3Z";
  /* Every rock has a name and likes being petted (Chipper's idea). Gerald is
     Chipper's pet rock from the curiosity cabinet at raerae.org; the others
     follow his pattern: each pat makes them happier, and they remember. */
  var ROCKS = [
    { name: "Massimo", hint: "Massimo is Tamsin\u2019s rock. Something is always hiding behind Massimo." },
    { name: "Gerald", hint: "Gerald is a rock. Gerald would like to be petted.", link: { href: "https://raerae.org/", text: "Gerald\u2019s first home is Chipper\u2019s cabinet of curiosities at raerae.org (opens in a new tab)" } },
    { name: "Ricky", hint: "Ricky is a rock from the desert near the BILD lab. Ricky keeps an eye on Lucy." },
    { name: "Doris", hint: "Doris is a rock. Doris naps in the sun between trips." },
    { name: "Agnes", hint: "Agnes is a rock. Agnes was here before the ants." },
    { name: "Mortimer", hint: "Mortimer is a rock. Mortimer is mostly moss on one side." },
    { name: "Sylvia", hint: "Sylvia is a rock. Sylvia loves being carried somewhere new." },
    { name: "Clive", hint: "Clive is a rock. Clive is shy, but would like a pat." },
    { name: "Gertrude", hint: "Gertrude is a rock. Gertrude has seen things." },
    { name: "Lucy", hint: "Lucy is a rock. Lucy used to be Tamsin\u2019s rock, until Massimo turned up." }
  ];
  var ROCKFACES = ["\u2022\u1d17\u2022", "^\u1d17^", "\u25d5\u1d17\u25d5", "\u1d54\u1d25\u1d54", "\u2267\u1d17\u2266", "\u2665\u1d17\u2665"];
  // a petted rock wears its face on the rock itself, like Gerald at raerae.org (Chipper),
  // and keeps it: the face comes from how many times you've petted it on this device
  var rockEls = {};
  function petsOf(R) { try { return parseInt(localStorage.getItem("qmap:pets:" + R.name.toLowerCase()), 10) || 0; } catch (e) { return 0; } }
  function moodFace(p) { return ROCKFACES[Math.min(Math.floor(p / 5), ROCKFACES.length - 1)]; }
  function showRockFace(R, txt) { (rockEls[R.name] || []).forEach(function (g) { g.__face.textContent = txt; }); }
  function nameRock(r, R) {
    r.__name = r.__path.__name = R; var t = el("title"); t.textContent = R.name + " (pet me)"; r.appendChild(t);
    (rockEls[R.name] = rockEls[R.name] || []).push(r);
    var p = petsOf(R); if (p) r.__face.textContent = moodFace(p);
  }
  var rockCard = null, rockCardT = 0;
  /* Tapping a rock opens its card; petting is its own button, so nobody pets a rock
     by accident while looking for its name (Chipper). Pets are kept on this device only,
     so everyone else still gets their own first pet. */
  function petRock(R, doPet) {
    var key = "qmap:pets:" + R.name.toLowerCase(), pets = R.count ? 0 : petsOf(R);
    if (doPet && !R.count) { pets++; try { localStorage.setItem(key, String(pets)); } catch (e) {} }
    var mood = pets ? R.name + " remembers." : R.name + " hasn\u2019t been petted by you yet.";
    if (pets >= 100) mood = R.name + " has ascended.";
    else if (pets >= 30) mood = R.name + " considers you family.";
    else if (pets >= 10) mood = R.name + " is warming up to you.";
    if (!rockCard) {
      rockCard = h("div", "antcard rockcard"); rockCard.setAttribute("aria-live", "polite"); host.appendChild(rockCard);
      rockCard.addEventListener("pointerenter", function () { clearTimeout(rockCardT); });
      rockCard.addEventListener("pointerdown", function () { clearTimeout(rockCardT); });
    }
    rockCard.textContent = "";
    var x = h("button", "x", "\u00d7"); x.type = "button"; x.setAttribute("aria-label", "Close");
    x.addEventListener("click", function () { rockCard.hidden = true; });
    rockCard.appendChild(x);
    var who = h("p", "who"); if (R.face) who.appendChild(h("span", "rockface", R.face + " ")); who.appendChild(document.createTextNode(R.name)); rockCard.appendChild(who);
    rockCard.appendChild(h("p", "job", R.hint));
    var bd = rockBirthday(R); if (bd) rockCard.appendChild(h("p", "born", bd));
    rockCard.appendChild(h("p", "home", R.count || (pets ? "Petted " + pets + " time" + (pets === 1 ? "" : "s") + " from this device. " : "") + mood));
    if (!R.count) {
      // the first tap only opens the card; with it open, tapping the rock itself pets it (Chipper)
      var row = h("div", "rockbtns");
      row.appendChild(h("span", "pethint", "Tap " + R.name + " again to pet " + (R.name === "Lucy" || R.name === "Doris" || R.name === "Agnes" || R.name === "Sylvia" || R.name === "Gertrude" ? "her" : R.name === "Massimo" || R.name === "Gerald" || R.name === "Ricky" || R.name === "Mortimer" || R.name === "Clive" ? "him" : "them") + "."));
      if (pets) {
        var forget = h("button", "inline forgetpets", "Forget my pets"); forget.type = "button";
        forget.title = "Clears your pets for " + R.name + " on this device only";
        forget.addEventListener("click", function () { try { localStorage.removeItem(key); } catch (e) {} showRockFace(R, ""); petRock(R, false); });
        row.appendChild(forget);
      }
      rockCard.appendChild(row);
    }
    if (R.link) {
      var a = h("a", "rocklink", R.link.text + " \u2197"); a.href = R.link.href; a.target = "_blank"; a.rel = "noopener";
      rockCard.appendChild(a);
    }
    rockCard.hidden = false; rockCard.__R = R;
    // a pat gets a big grin, which settles back to how they feel about you
    if (!R.face && doPet) { showRockFace(R, "\u2267\u1d17\u2266"); setTimeout(function () { showRockFace(R, moodFace(pets)); }, 900); }
    clearTimeout(rockCardT); rockCardT = setTimeout(function () { rockCard.hidden = true; }, doPet ? 9000 : 8000);
  }
  /* A rock's birthday: Lucy came with the map; each other rock arrives when the
     class has added another 12 replies (one more rock per 12, up to 6). */
  function rockOpen(R) { return !!(rockCard && !rockCard.hidden && rockCard.__R === R); }
  function rockBirthday(R) {
    if (R === ROCKS[0]) return "Born Sun, Dec 20, with the map.";
    if (R === ROCKS[1]) return "Born Sun, Dec 20, with the map. The first stray rock.";
    if (START_ROCKS.indexOf(ROCKS.indexOf(R)) >= 0) return "Born Sun, Dec 20, with the map.";
    return R.bornTxt || "";
  }
  function makeRock(kind) {
    var g = el("g", { "class": "rockg" });
    var r = el("path", { d: ROCK_D, fill: "#a99a8a", stroke: "#7d6e60", "stroke-width": ".8", "class": "hostrock" });
    var f = el("text", { "class": "rockfacetxt", x: "0", y: "1.3", "text-anchor": "middle" });
    g.appendChild(r); g.appendChild(f);
    r.__rock = g.__rock = kind; g.__path = r; g.__face = f; return g;
  }
  /* A patch of grass you can touch (Chipper: "we have petting rocks now, so we
     should have touching grass"). It sits in the quietest spot near the middle. */
  var grassCount = 0; try { grassCount = parseInt(localStorage.getItem("qmap:grass"), 10) || 0; } catch (e) {}
  var GRASS_LINES = ["You touched grass. Well done.", "Grass, touched. Again.", "The grass appreciates you.", "This is a very small yard. Trees and forests are bigger, and they\u2019re out there too.", "You are now an expert grass toucher."];
  var grassAt = null, grassG = null;
  var grass = (function () {
    var best = null, bestD = -1;
    for (var k = 0; k < 48; k++) {
      // lower half only, so the toolbar card never covers it
      var ang = .25 + k / 48 * (Math.PI - .5), rr = 140 + (k % 3) * 45, x = Math.cos(ang) * rr, y = Math.sin(ang) * rr, d = 1e9;
      nodes.forEach(function (n) { if (n.kind !== "center") d = Math.min(d, Math.hypot(n.x0 - x, n.y0 - y)); });
      edges.forEach(function (e) { for (var f = .25; f < 1; f += .25) d = Math.min(d, Math.hypot(e.a.x0 + (e.b.x0 - e.a.x0) * f - x, e.a.y0 + (e.b.y0 - e.a.y0) * f - y) + 10); });
      if (d > bestD) { bestD = d; best = { x: x, y: y }; }
    }
    grassAt = best;
    var g = el("g", { "class": "grass", transform: "translate(" + best.x.toFixed(1) + " " + best.y.toFixed(1) + ") scale(1.5)" });
    var hit = el("ellipse", { cx: 0, cy: -4, rx: 22, ry: 12, fill: "transparent" }); g.appendChild(hit);
    g.appendChild(el("ellipse", { cx: 0, cy: 1, rx: 19, ry: 3.2, fill: "#6f9b2f", opacity: ".25" }));
    for (var i = 0; i < 15; i++) {
      var bx = -16 + i * 2.3 + (i % 2) * .8, hgt = 9 + ((i * 7) % 6) * 1.6, lean = ((i * 5) % 7 - 3) * 1.1;
      var b = el("path", { d: "M" + (bx - 1).toFixed(1) + " 0 Q" + (bx + lean * .4).toFixed(1) + " " + (-hgt * .6).toFixed(1) + " " + (bx + lean).toFixed(1) + " " + (-hgt).toFixed(1) + " Q" + (bx + lean * .3 + .6).toFixed(1) + " " + (-hgt * .5).toFixed(1) + " " + (bx + 1).toFixed(1) + " 0Z",
        fill: i % 3 ? "#5f8f2f" : "#7bab3c", "class": "blade" });
      b.style.animationDelay = (-(i * .37) % 3).toFixed(2) + "s";
      g.appendChild(b);
    }
    var lbl = el("text", { x: 0, y: 11, "text-anchor": "middle", "class": "grasslbl" }); lbl.textContent = "touch me"; g.appendChild(lbl);
    var t = el("title"); t.textContent = "A patch of grass. Touch it."; g.appendChild(t);
    [g].concat([].slice.call(g.childNodes)).forEach(function (c) { c.__grass = true; });
    gEdges.appendChild(g); grassG = g;
    return g;
  })();
  function touchGrass() {
    grassCount++; try { localStorage.setItem("qmap:grass", String(grassCount)); } catch (e) {}
    grass.classList.remove("touched"); void grass.getBoundingClientRect(); grass.classList.add("touched");
    petRock({ name: "Grass", face: "\u2618", hint: GRASS_LINES[(grassCount - 1) % GRASS_LINES.length], count: "Touched " + grassCount + " time" + (grassCount === 1 ? "" : "s") + " from this device." });
  }
  function liveTrails() { var l = trails.filter(function (e) { return !e.b.bud || e.b.open; }); return l.length > 1 ? l : trails; }
  function pickSpot(m) {
    var taken = [];
    crew.forEach(function (x) { if (x.rock && x !== m) { taken.push(x.ed); if (x.next) taken.push(x.next.ed); } });
    var all = liveTrails();
    var cand = all.filter(function (e) { return e !== m.ed && taken.indexOf(e) < 0 && m.recent.indexOf(e) < 0; });
    if (!cand.length) cand = all.filter(function (e) { return e !== m.ed; });
    if (!cand.length) return null;
    var w = cand.map(function (e) { return 1 + Math.min(12, countAll(e.b.id)) * 1.5; });
    var r = Math.random() * w.reduce(function (a, b) { return a + b; }, 0), i = 0;
    while (i < cand.length - 1 && (r -= w[i]) > 0) i++;
    return { ed: cand[i], s: .38 + Math.random() * .3 };
  }
  // true while this rock is being carried (and draws it)
  function carry(m, t) {
    var tt = t + m.off, cyc = Math.floor(tt / m.period), ph = (tt % m.period) / m.period;
    if (cyc !== m.c) {
      if (m.next) { m.recent.push(m.ed); if (m.recent.length > 4) m.recent.shift(); m.ed = m.next.ed; m.rockS = m.next.s; m.next = null; remember(m, m.ed.b); }
      if (m.c != null && cyc % m.every === m.every - 1 && !reduce) m.next = pickSpot(m);
      m.c = cyc;
    }
    if (!m.next) { m.carriers.forEach(function (c) { c.c.setAttribute("opacity", "0"); }); return false; }
    var A = rockAt(m.ed, m.rockS), B = rockAt(m.next.ed, m.next.s);
    var e2 = Math.min(1, Math.max(0, (ph - .12) / .76)); e2 = e2 < .5 ? 2 * e2 * e2 : 1 - Math.pow(-2 * e2 + 2, 2) / 2;
    var px = A.x + (B.x - A.x) * e2, py = A.y + (B.y - A.y) * e2, dirA = Math.atan2(B.y - A.y, B.x - A.x), dd = dirA * 180 / Math.PI;
    var lift = ph > .1 && ph < .9 ? -2 + Math.sin(t * .03) * .8 : 0;
    m.rock.setAttribute("transform", "translate(" + px.toFixed(1) + " " + (py + lift).toFixed(1) + ") rotate(" + (Math.sin(t * .01) * 4).toFixed(1) + ") scale(1.7)");
    var cs = Math.cos(dirA), sn = Math.sin(dirA);
    [[-4, -9], [-4, 9], [10, 0]].forEach(function (o, j) {
      put(m.carriers[j], px + o[0] * cs - o[1] * sn, py + o[0] * sn + o[1] * cs, dd + Math.sin(t * .03 + j) * 10, ph < .04 || ph > .96 ? 0 : .9);
    });
    if (m.thief) {
      var lag = 22 + Math.sin(t * .004) * 4;
      put(m.thief, px - cs * lag, py - sn * lag, dd + Math.sin(t * .025) * 9, .9);
      if (!m.thief.hold && m.thief.c.getAttribute("href") !== "#ant") m.thief.c.setAttribute("href", "#ant");
      put(m.victim, px, py, 0, 0);
    }
    return true;
  }
  var heist = (trails.filter(function (e) { return !e.b.bud; })[0]) || trails[0];
  if (heist) {
    var victim = antUse("#leafant", 1.3), thief = antUse("#ant", 1.3);
    var carriers = [antUse("#ant", 1.2), antUse("#ant", 1.2), antUse("#ant", 1.2)];
    var rock = makeRock("real"); nameRock(rock, ROCKS[0]);
    gBeads.appendChild(rock); // drawn after the thief, so the thief hides behind it
    crew.push({ kind: "heist", ed: heist, rock: rock, victim: victim, thief: thief, carriers: carriers, rockS: .6, period: 15000, off: 0, every: 4, recent: [] });
  }
  var decoys = 0;
  /* Rocks come from agreement (Chipper, Dec 22): the opposite of the gold ants,
     which come from disagreement. A statement or question grows a rock when at
     least 3 different people take the same side on it (agree, disagree or it
     depends) and that side is at least two thirds of everyone who took a side
     there. At most 6 agreement rocks. Gerald, the first stray, stays. A new rock
     starts on that statement's own trail and its card says why it was made. */
  var AGREE_MIN = 3, AGREE_SHARE = 2 / 3;
  // the board starts with Massimo, Tamsin's real rock (Chipper: "that's Tamsin's rock name"), plus these strays; Lucy is a stray now.
  // Agreement rocks take the names left over, in order, so at most four of them.
  var START_ROCKS = [1, 2, 4, 5, 9], AGREE_ROCKS = [3, 6, 7, 8], AGREE_MAX = AGREE_ROCKS.length;
  var STANCE_WORD = { agree: "Agree", disagree: "Disagree", depends: "It depends" };
  function agreements() {
    var out = [];
    nodes.forEach(function (n) {
      var by = {}, all = {};
      (kids[n.id] || []).forEach(function (r) {
        if (r.kind === "question" || !STANCE_WORD[r.stance] || onFlipSide(r)) return; // a stance on the flip isn't a vote on the original
        var who = (r.name || "").trim(), key = who ? who.toLowerCase() : "anon:" + r.id;
        all[key] = 1;
        var b = by[r.stance] = by[r.stance] || { list: [], seen: {} };
        if (!b.seen[key]) { b.seen[key] = 1; b.list.push({ who: who || "someone", at: r.created_at || "" }); }
      });
      var tot = Object.keys(all).length;
      Object.keys(by).forEach(function (st) {
        var l = by[st].list.slice().sort(function (a, b) { return a.at < b.at ? -1 : 1; });
        if (l.length >= AGREE_MIN && l.length / tot >= AGREE_SHARE) out.push({ n: n, stance: st, people: l, at: l[AGREE_MIN - 1].at });
      });
    });
    return out.sort(function (a, b) { return a.at < b.at ? -1 : 1; }).slice(0, AGREE_MAX);
  }
  function agreeWhy(a) {
    var names = a.people.map(function (p) { return p.who; });
    var said = names.length > 3 ? names.slice(0, 3).join(", ") + " and " + (names.length - 3) + " more" : names.slice(0, -1).join(", ") + " and " + names[names.length - 1];
    var what = a.n.kind === "q" ? (a.n.short || a.n.label) : (nodeText(a.n) || a.n.label || "");
    if (what.length > 70) what = what.slice(0, 68) + "\u2026";
    return said + " all said \u201c" + STANCE_WORD[a.stance] + "\u201d to \u201c" + what + "\u201d.";
  }
  function homeTrail(n) {
    var e = null; trails.forEach(function (t) { if (!e && t.b === n) e = t; });
    if (!e) trails.forEach(function (t) { if (!e && t.a === n) e = t; });
    return e;
  }
  function addDecoy(R, ed, s) {
    var m = { kind: "decoy", carriers: [antUse("#ant", 1.2), antUse("#ant", 1.2), antUse("#ant", 1.2)], period: 11000 + decoys * 1700, off: 4000 + decoys * 2600, every: 3, recent: [], tilt: Math.random() * 30 - 15 };
    m.rock = makeRock("decoy"); m.rock.__m = m.rock.__path.__m = m; nameRock(m.rock, R); gBeads.appendChild(m.rock);
    var sp = ed ? { ed: ed, s: s } : (pickSpot(m) || { ed: trails[0], s: .5 });
    m.ed = sp.ed; m.rockS = sp.s;
    crew.push(m); decoys++;
  }
  var agreeHave = 0;
  function syncDecoys() {
    if (!trails.length) return;
    if (!decoys) START_ROCKS.forEach(function (i) { addDecoy(ROCKS[i]); });   // Gerald, Ricky, Agnes, Mortimer
    var ag = agreements();
    for (; agreeHave < ag.length && agreeHave < AGREE_MAX; agreeHave++) {
      var a = ag[agreeHave], R = ROCKS[AGREE_ROCKS[agreeHave]], d = a.at ? new Date(a.at) : null;
      R.why = agreeWhy(a);
      R.bornTxt = (d && !isNaN(d) ? "Born " + d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }) : "Born") + " because people agreed: " + R.why;
      addDecoy(R, homeTrail(a.n), .72);
    }
  }
  heat(); syncDecoys();

  /* Enlightened ants (a class member's idea, Chipper's rules): enjoyable disagreement
     enlightens ants. Each agree-and-disagree pair a question gathers (up to 6)
     does two things at once: a tiny gold star appears in the sky beside that
     question, and one of the ants already walking that question's trail starts
     to glow gold. It is the same ant as before, it just keeps walking its trail
     like everyone else, glowing. One pair, one star, one enlightened ant. */
  var gStars = el("g", { "class": "zenstars" }); world.insertBefore(gStars, world.firstChild);
  var gZen = el("g", { "class": "zenlayer" }); world.appendChild(gZen);   // hold rings and bursts float above the labels
  var zenSeen = {}; try { zenSeen = JSON.parse(localStorage.getItem("qmap:zen") || "{}"); } catch (e) {}
  var zenHave = {};
  function zenLevel(n) {
    var a = 0, d = 0;
    (kids[n.id] || []).forEach(function (r) { if (r.kind !== "question") { if (r.stance === "agree") a++; if (r.stance === "disagree") d++; } });
    return Math.min(6, a, d);
  }
  function starSpot(n, k) {
    var px = n.parent ? n.parent.x0 : 0, py = n.parent ? n.parent.y0 : 0;
    var out = Math.atan2(n.y0 - py, n.x0 - px) + (k % 2 ? 1 : -1) * (.35 + Math.floor(k / 2) * .3);
    var r = 60 + k * 8;
    return { x: n.x0 + Math.cos(out) * r, y: n.y0 + Math.sin(out) * r };
  }
  function addStar(n, k, fresh) {
    var p = starSpot(n, k);
    var st = el("circle", { "class": "zenstar" + (fresh ? " born" : ""), cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: "1.8" });
    st.style.animationDelay = fresh ? "0s" : (-Math.random() * 6).toFixed(2) + "s";
    gStars.appendChild(st);
  }
  // pick one ant already walking this question's trail (or the nearest ant) and let it glow
  function enlighten(n, fresh) {
    var pick = null;
    edges.forEach(function (e) { (e.beads || []).forEach(function (bd) { if (!pick && bd.ant && !bd.zen && (bd.home === n || e.b === n)) pick = bd; }); });
    if (!pick) {
      var best = 1e9;
      edges.forEach(function (e) {
        if (e.b.bud && !e.b.open) return;
        (e.beads || []).forEach(function (bd) {
          if (!bd.ant || bd.zen || bd.x == null) return;
          var d = Math.hypot(bd.x - n.x, bd.y - n.y); if (d < best) { best = d; pick = bd; }
        });
      });
    }
    if (!pick) return;
    pick.zen = true; pick.zenHome = n;
    pick.c.setAttribute("href", "#zenant");
    if (fresh && pick.x != null) {
      // a soft gold flash where it happens
      var burst = el("circle", { "class": "zenburst", cx: pick.x.toFixed(1), cy: pick.y.toFixed(1), r: "6" });
      gZen.appendChild(burst); setTimeout(function () { burst.remove(); }, 2200);
    }
  }
  function syncZen() {
    nodes.forEach(function (n) {
      if (n.kind !== "q" && n.kind !== "fq") return;
      var lv = zenLevel(n), have = zenHave[n.id] || 0;
      for (var k = have; k < lv; k++) {
        var fresh = !reduce && (zenSeen[n.id] || 0) <= k;
        addStar(n, k, fresh); enlighten(n, fresh);
      }
      if (lv > have) {
        zenHave[n.id] = lv;
        zenSeen[n.id] = Math.max(zenSeen[n.id] || 0, lv);
        try { localStorage.setItem("qmap:zen", JSON.stringify(zenSeen)); } catch (er) {}
      }
    });
  }

  /* Wanderers: now and then an ant leaves the trails and explores. There is one
     wanderer to start and one more for every 10 replies (up to 5), so the map
     gets more curious as it grows. A brand-new reply or connection calls a
     resting wanderer, which goes to see it first. */
  var wanderers = 0, beacons = [];
  function syncWander() {
    if (!trails.length || reduce) return;
    var replies = nodes.filter(function (n) { return n.kind === "ans" || n.kind === "fq"; }).length;
    var want = Math.min(5, 1 + Math.floor(replies / 10));
    for (; wanderers < want; wanderers++) {
      var lt = liveTrails();
      // each scout belongs to one hill (a question): it sets off from there and comes back there
      crew.push({ kind: "wander", a: antUse("#ant", 1.2), rest: 6000 + wanderers * 9000 + Math.random() * 15000, seed: Math.random() * 99, homeEd: lt[(wanderers * 5 + 3) % lt.length] });
    }
  }
  syncWander();
  function mapBox() {
    var b = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
    nodes.forEach(function (n) { if (n.kind === "branch" || n.kind === "q") { b.x0 = Math.min(b.x0, n.x); b.y0 = Math.min(b.y0, n.y); b.x1 = Math.max(b.x1, n.x); b.y1 = Math.max(b.y1, n.y); } });
    return b;
  }
  function wanderFrame(m, t) {
    var dt = Math.min(60, t - (m.lt || t)); m.lt = t;
    if (!m.out) {
      m.a.c.setAttribute("opacity", "0");
      if (beacons.length && !m.called) { m.rest = Math.min(m.rest, t + 300); m.called = true; }
      if (t < m.rest) return;
      // set off from a random trail, visit a few spots (a new reply first, if any), then go home
      var tr = liveTrails(), ed = m.homeEd || tr[Math.floor(Math.random() * tr.length)], p = onTrail(ed, .55 + Math.random() * .3);
      var B = mapBox(), goals = [];
      if (beacons.length) goals.push({ n: beacons.shift() });
      for (var i = goals.length; i < 2 + Math.floor(Math.random() * 3); i++) goals.push({ x: B.x0 - 60 + Math.random() * (B.x1 - B.x0 + 120), y: B.y0 - 60 + Math.random() * (B.y1 - B.y0 + 120) });
      goals.push({ home: ed, s: .6 + Math.random() * .3 });
      remember(m, ed.b);
      m.out = true; m.called = false; m.x = p.x; m.y = p.y; m.h = rad(p.ang); m.goals = goals; m.pause = 0; m.fade = 0;
    }
    var g = m.goals[0], gx, gy;
    if (g.n) { gx = g.n.x; gy = g.n.y + 12; }
    else if (g.home) { var hp = onTrail(g.home, g.s); gx = hp.x; gy = hp.y; }
    else { gx = g.x; gy = g.y; }
    var dx = gx - m.x, dy = gy - m.y, dist = Math.hypot(dx, dy);
    if (m.pause > 0) {
      // stops to sniff around
      m.pause -= dt;
      put(m.a, m.x, m.y, m.h * 180 / Math.PI + Math.sin(t * .02) * 30, .9);
      return;
    }
    if (dist < 6) {
      var seen = nearestHill(m.x, m.y); if (seen) remember(m, seen);
      m.goals.shift();
      if (!m.goals.length) { m.out = false; m.rest = t + 25000 + Math.random() * 35000; m.a.c.setAttribute("opacity", "0"); return; }
      m.pause = 700 + Math.random() * 1500;
      return;
    }
    var want = Math.atan2(dy, dx), diff = Math.atan2(Math.sin(want - m.h), Math.cos(want - m.h));
    m.h += diff * .06 + Math.sin(t * .0023 + m.seed) * .05;
    var sp = .012 * dt;
    m.x += Math.cos(m.h) * sp; m.y += Math.sin(m.h) * sp;
    var fadeIn = Math.min(1, (m.fade += dt) / 500);
    var last = m.goals.length === 1 && g.home ? Math.min(1, dist / 30) : 1;
    put(m.a, m.x, m.y, m.h * 180 / Math.PI, .9 * fadeIn * last);
  }
  function rockAt(ed, s) {
    var R = onTrail(ed, s), nl = Math.hypot(R.nx, R.ny) || 1;
    return { x: R.x + R.nx / nl * 13, y: R.y + R.ny / nl * 13 };
  }
  function crewFrame(t) {
    if (reduce) t = 2500;
    crew.forEach(function (m) {
      if (m.kind === "wander") return wanderFrame(m, t);
      if (m.kind === "spin") {
        var th = t * m.sp, x = m.n.x + m.ox + Math.cos(th) * m.r, y = m.n.y + m.oy + Math.sin(th) * m.r * .8;
        put(m.a, x, y, th * 180 / Math.PI + (m.sp > 0 ? 90 : -90));
      } else if (m.kind === "pace") {
        var w = Math.sin(t * m.sp), s = m.s0 + .13 * w, p = onTrail(m.ed, s);
        var dir = Math.cos(t * m.sp) >= 0 ? 0 : 180; // facing the way it's walking
        put(m.a, p.x, p.y, p.ang + dir + Math.sin(t * .02) * 8);
      } else if (m.kind === "decoy") {
        if (carry(m, t)) return;
        var D = rockAt(m.ed, m.rockS), wob = m.wig && t < m.wig ? Math.sin(t * .06) * 14 : 0;
        m.rock.setAttribute("transform", "translate(" + D.x.toFixed(1) + " " + D.y.toFixed(1) + ") rotate(" + (m.tilt + wob).toFixed(1) + ") scale(1.7)");
      } else if (m.kind === "heist") {
        if (carry(m, t)) return;
        var ph = ((t + m.off) % m.period) / m.period;
        var R = onTrail(m.ed, m.rockS);
        var nl = Math.hypot(R.nx, R.ny) || 1, side = 13, rx = R.x + R.nx / nl * side, ry = R.y + R.ny / nl * side;
        m.rock.setAttribute("transform", "translate(" + rx.toFixed(1) + " " + ry.toFixed(1) + ") scale(1.7)");
        var hideX = rx + R.nx / nl * 3, hideY = ry + R.ny / nl * 3;
        // 1) a hard-working ant walks in from the question with a leaf
        // 2) the thief pops out from behind the rock and takes it
        // 3) the thief runs off toward the nest; the victim stands there, then wanders back
        var vS, vHref = "#leafant", vOp = .9, tx, ty, tang, tHref = "#ant", tOp = .9;
        if (ph < .38) { vS = 1 - (ph / .38) * (1 - m.rockS); }
        else { vS = m.rockS; }
        if (ph >= .46) vHref = "#ant";
        var V = onTrail(m.ed, vS);
        var vAng = V.ang + 180;
        if (ph >= .46 && ph < .7) vAng += Math.sin(t * .03) * 25;            // confused
        if (ph >= .7) { var back = (ph - .7) / .3; V = onTrail(m.ed, m.rockS + back * (1 - m.rockS)); vAng = V.ang; vOp = .9 * Math.min(1, (1 - back) * 4); }
        put(m.victim, V.x, V.y, vAng + Math.sin(t * .02) * 6, vOp);
        if (!m.victim.hold && m.victim.c.getAttribute("href") !== vHref) m.victim.c.setAttribute("href", vHref);
        if (ph < .38) { tx = hideX; ty = hideY; tang = R.ang + 180 + Math.sin(t * .006) * 20; }
        else if (ph < .46) { var k2 = (ph - .38) / .08; tx = hideX + (V.x - hideX) * k2 * .8; ty = hideY + (V.y - hideY) * k2 * .8; tang = Math.atan2(V.y - hideY, V.x - hideX) * 180 / Math.PI; }
        else {
          tHref = "#leafant";
          var run = Math.min(1, (ph - .46) / .4), T = onTrail(m.ed, m.rockS * (1 - run));
          tx = T.x; ty = T.y; tang = T.ang + 180; tOp = .9 * Math.min(1, (1 - run) * 5);
        }
        put(m.thief, tx, ty, tang + Math.sin(t * .025) * 7, tOp);
        if (!m.thief.hold && m.thief.c.getAttribute("href") !== tHref) m.thief.c.setAttribute("href", tHref);
      }
    });
  }

  /* children fan outward, away from where their parent came from */
  function childPos(p, i, kind) {
    if (p.kind === "center") {
      // big questions sit in the gaps between the branches, in a widening ring
      var gaps = [], ang = Q.branches.map(function (b) { return Math.atan2(byId["b:" + b.id].y0, byId["b:" + b.id].x0); }).sort(function (a, b) { return a - b; });
      ang.forEach(function (a, k) { var nx = k + 1 < ang.length ? ang[k + 1] : ang[0] + 2 * Math.PI; gaps.push((a + nx) / 2); });
      var gi = i % gaps.length, lap = Math.floor(i / gaps.length);
      var ga = gaps[gi] + (lap % 2 ? 1 : -1) * Math.min(lap, 3) * rad(9);
      var gr = 150 + lap * 38;
      return { x: Math.cos(ga) * gr, y: Math.sin(ga) * gr * .9 };
    }
    // fan out to either side of the parent's label (which points straight outward)
    var out = Math.atan2(p.y0 - p.parent.y0, p.x0 - p.parent.x0);
    var ring = Math.floor(i / 8), slot = i % 8;
    var ang = out + (slot % 2 ? 1 : -1) * (rad(62) + Math.floor(slot / 2) * rad(24) + ring * rad(10));
    var rr = (kind === "fq" ? 92 : 40) + ring * 17;
    return { x: p.x0 + Math.cos(ang) * rr, y: p.y0 + Math.sin(ang) * rr };
  }
  /* Lowercase the first letter on the map, like Tamsin's short labels (keeps acronyms like "AI"). */
  function soft(s) { s = String(s || ""); return /^[A-Z][^A-Z]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s; }
  var BIGQ = "#c7891b"; // big questions share the center's gold
  function look(r, p) {
    var isQ = r.kind === "question";
    return {
      color: isQ ? (p.kind === "center" ? BIGQ : FOLLOW) : r.stance && STANCE[r.stance] ? STANCE[r.stance].color : p.color,
      label: isQ ? r.body : r.name + (r.stance ? " \u00b7 " + STANCE[r.stance].label : "") + (r.body ? ": " + clip(r.body, 90) : ""),
      short: isQ ? soft(clip(r.body, 30)) : null
    };
  }
  /* After an edit: refresh a reply node's label and color. */
  function restyle(n) {
    var L = look(n.data, n.parent);
    n.color = L.color; n.label = L.label; n.short = L.short;
    var t = n.g.querySelector("text"), c = n.g.querySelector("circle"), tt = n.g.querySelector("title");
    if (t) { t.textContent = n.short || n.label; t.setAttribute("fill", n.color); n.g.setAttribute("aria-label", n.label); }
    if (n.kind === "ans" && c) { c.setAttribute("fill", n.color); if (tt) tt.textContent = n.label; }
    if (n.kind === "fq") flipLabel(n);
  }
  function parentKey(r) { return r.parent_id ? "r:" + r.parent_id : r.question_id === "center" ? "center" : r.question_id.indexOf("branch-") === 0 ? "b:" + r.question_id.slice(7) : "q:" + r.question_id; }
  // what a root node is called in the database: a statement id, "center", or "branch-<id>" (Chipper, Dec 22)
  function qidOf(root) { return root.kind === "branch" ? "branch-" + root.data.id : root.data.id; }
  function addRow(r, fresh) {
    var p = byId[parentKey(r)];
    if (!p) return false;
    (kids[p.id] = kids[p.id] || []).push(r);
    var top = p.kind === "q" ? p : p.root;
    if (top && top.bud) openBud(top, false);
    var isQ = r.kind === "question";
    var pos = childPos(p, kids[p.id].length - 1, isQ ? "fq" : "ans");
    var L = look(r, p);
    var n = addNode({
      id: "r:" + r.id, kind: isQ ? "fq" : "ans", x0: pos.x, y0: pos.y, r: p.kind === "center" ? 11 : p.kind === "branch" ? 9 : isQ ? 7.5 : 5.2, fresh: fresh,
      color: L.color, label: L.label, short: L.short,
      data: r, parent: p, root: p.kind === "q" || p.kind === "center" || p.kind === "branch" ? p : p.root, big: p.kind === "center"
    });
    var ne = addEdge(p, n);
    if (isQ) flipLabel(n);
    if (p.realm) { n.realm = ne.realm = p.realm; }
    bornAnt(ne, p, r, fresh); upChain(p, r, fresh);
    return true;
  }
  /* Copy an edited reply onto the one already on the map. True if anything changed. */
  function update(r) {
    var n = byId["r:" + r.id];
    if (!n || (n.data.body === r.body && n.data.stance === r.stance && !!n.data.stance_on === !!r.stance_on)) return false;
    n.data.body = r.body; n.data.stance = r.stance; n.data.edited_at = r.edited_at; n.data.stance_on = r.stance_on;
    restyle(n);
    return true;
  }
  function ingest(rs, fresh) {
    var added = false;
    rs = rs.filter(function (r) {
      if (r.kind !== "flip") return true;
      var k = flipKey(r), list = FLIPS[k] = FLIPS[k] || [], n = byId[k];
      if (list.some(function (x) { return x.id === r.id; })) return false;
      list.push(r); added = true;
      if (n && n.kind === "q") { markFlipped(n, fresh); addFlipNode(n, r, fresh); }
      if (n) flipLabel(n);
      return false;
    });
    rs.forEach(function (r) { if (update(r)) added = true; });
    pending = pending.concat(rs.filter(function (r) { return !byId["r:" + r.id]; }));
    for (var pass = 0; pass < 6 && pending.length; pass++) {
      pending = pending.filter(function (r) {
        if (byId["r:" + r.id]) return false;
        if (addRow(r, fresh)) { added = true; return false; }
        return true;
      });
    }
    if (added) {
      heat(); applyRealms(); syncDecoys(); syncZen(); syncWander(); lodDirty = true; refreshEchoes();
      if (frozen && card.hidden) drawSugg();   // new replies can mean new suggestions
      if (fresh) rs.forEach(function (r) { var n = byId["r:" + r.id]; if (n && beacons.length < 3) beacons.push(n); });
    }
    return added;
  }
  function countAll(key) {
    var c = 0;
    (kids[key] || []).forEach(function (r) { c += 1 + countAll("r:" + r.id); });
    return c;
  }

  /* ---------- camera ---------- */
  function size() {
    var top = host.getBoundingClientRect().top + window.scrollY;
    host.style.height = Math.max(480, window.innerHeight - top) + "px";
    W = host.clientWidth; H = host.clientHeight;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    stars(); fit();
  }
  /* Opening view (Chipper's idea): the page opens on the whole map, then glides in
     to the middle, so newcomers start with the center and its nearest questions. */
  var userMoved = false, slowCamUntil = 0;
  // the center and its nearest questions; Center comes back here too (Chipper's ask)
  function centerView() {
    var R = 200, top = W < 700 ? 70 : 90;            // world radius to show around the center
    var k = Math.min(W, H - top) / 2 / R;
    k = Math.max(home.k, Math.min(1.6, k));
    return { x: 0, y: -(W < 700 ? 30 : 20) / k, k: k };
  }
  function introZoom() {
    if (userMoved || selected || location.hash || list.classList.contains("open")) return;
    goal = centerView();
    slowCamUntil = performance.now() + 3500;
  }
  function fit() {
    var minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
    nodes.forEach(function (n) { if ((n.kind !== "center" && n.kind !== "branch" && n.kind !== "q") || n.bud) return; minX = Math.min(minX, n.x0); maxX = Math.max(maxX, n.x0); minY = Math.min(minY, n.y0); maxY = Math.max(maxY, n.y0); });
    var bw = maxX - minX + 300, bh = maxY - minY + 150;
    var k = Math.max(.42, Math.min(1.15, Math.min(W / bw, (H - (W < 700 ? 70 : 90)) / bh)));
    home = { x: (minX + maxX) / 2, y: (minY + maxY) / 2 - (W < 700 ? 40 : 30) / k, k: k };
    if (!selected) { goal = Object.assign({}, home); if (!camSet) { cam = Object.assign({}, home); camSet = true; } }
  }
  function focusOn(n) {
    var k = Math.max(goal.k, n.kind === "center" ? goal.k : .9);
    var gx = n.x0, gy = n.y0;
    if (W < 700) gy += (H * .74) / 2 / k * .85;
    else gx += panel.offsetWidth / 2 / k;
    goal = { x: gx, y: gy, k: k };
  }

  /* ---------- animation ---------- */
  function quad(a, b, bend) {
    var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y;
    return { cx: mx - dy * bend, cy: my + dx * bend };
  }
  var view = { x0: -1e9, x1: 1e9, y0: -1e9, y1: 1e9 };
  // hide an element that's off screen (and say so), touching the DOM only when that changes
  function cull(elm, out) {
    if (elm._out !== out) { elm._out = out; if (out) elm.setAttribute("visibility", "hidden"); else elm.removeAttribute("visibility"); }
    return out;
  }
  function frame(t) {
    requestAnimationFrame(frame);
    if (document.hidden) return;
    if (following) followCam();
    var e = reduce ? 1 : (t < slowCamUntil ? .03 : .12); // the opening glide is slower
    cam.x += (goal.x - cam.x) * e; cam.y += (goal.y - cam.y) * e; cam.k += (goal.k - cam.k) * e;
    world.setAttribute("transform", "translate(" + W / 2 + " " + H / 2 + ") scale(" + cam.k + ") translate(" + -cam.x + " " + -cam.y + ")");
    // what's on screen, in map units, with a margin so things slide in already drawn
    var mg = 40 + 120 / cam.k;
    view.x0 = cam.x - W / 2 / cam.k - mg; view.x1 = cam.x + W / 2 / cam.k + mg;
    view.y0 = cam.y - H / 2 / cam.k - mg; view.y1 = cam.y + H / 2 / cam.k + mg;
    foldTick(t);
    nodes.forEach(function (n) {
      if (n.grow < 1) n.grow = Math.min(1, n.grow + .03);
      var ease = 1 - Math.pow(1 - n.grow, 3);
      var tx = n.x0 + Math.sin(t * .00045 + n.phase) * n.amp, ty = n.y0 + Math.cos(t * .00038 + n.phase * 1.3) * n.amp;
      if (n.parent && (n.kind === "ans" || n.kind === "fq")) {
        // children ride along with their parent's drift
        tx = n.parent.x + (tx - n.parent.x0) * ease; ty = n.parent.y + (ty - n.parent.y0) * ease;
      }
      if (!frozen) { n.x = tx; n.y = ty; }
      // Chipper: zoomed in, don't draw what's off screen (phones flashed trying to paint it all)
      var rr = (n.r || 10) * 4;
      if (cull(n.g, n.x + rr < view.x0 || n.x - rr > view.x1 || n.y + rr < view.y0 || n.y - rr > view.y1)) return;
      n.g.setAttribute("transform", "translate(" + n.x.toFixed(1) + " " + n.y.toFixed(1) + ")" + (n === highlight && n.kind === "ans" ? " scale(1.8)" : n.bud && !n.open ? " scale(.42)" : n.bud && n.grow < 1 ? " scale(" + (.42 + .58 * ease).toFixed(2) + ")" : "") + flipScale(n, t));
    });
    nodes.forEach(function (n) { if (n.cloud && n.cloud.style.display !== "none" && !cull(n.cloud, n.x + 260 < view.x0 || n.x - 260 > view.x1 || n.y + 260 < view.y0 || n.y - 260 > view.y1)) { n.cloud.setAttribute("cx", (n.x + n.cdx).toFixed(1)); n.cloud.setAttribute("cy", (n.y + n.cdy).toFixed(1)); } });
    edges.forEach(function (ed) {
      var a = ed.a, b = ed.b, q = quad(a, b, ed.bend);
      var out = Math.max(a.x, b.x, q.cx) < view.x0 || Math.min(a.x, b.x, q.cx) > view.x1 || Math.max(a.y, b.y, q.cy) < view.y0 || Math.min(a.y, b.y, q.cy) > view.y1;
      cull(ed.p, out);
      if (out) { ed.beads.forEach(function (bd) { if (!bd.hold) cull(bd.c, true); }); return; }
      ed.p.setAttribute("d", "M" + a.x.toFixed(1) + " " + a.y.toFixed(1) + "Q" + q.cx.toFixed(1) + " " + q.cy.toFixed(1) + " " + b.x.toFixed(1) + " " + b.y.toFixed(1));
      ed.beads.forEach(function (bd) {
        var s = reduce ? bd.off : (t * bd.sp + bd.off) % 1;
        if (bd.back) s = 1 - s;
        if (bd.born && !bd.dither) {
          // out to the new thing carrying a leaf, home again empty-handed
          var ph = reduce ? bd.off : ((t - bd.t0) * bd.sp + bd.off) % 2;
          var home = ph >= 1; s = home ? 2 - ph : ph;
          if (bd.home && ed.b === bd.home) s = 1 - s;
          if (home !== bd.goingHome) { bd.goingHome = home; bd.back = home !== (ed.b === bd.home); if (!bd.zen) bd.c.setAttribute("href", home ? "#ant" : "#leafant"); }
        }
        var dirFlip = false;
        if (bd.dither) {
          s = .2 + (bd.off % .6) + Math.sin(t * bd.dsp + bd.ph) * bd.dither;
          dirFlip = Math.cos(t * bd.dsp + bd.ph) < 0;
        }
        var u = 1 - s;
        var x = u * u * a.x + 2 * u * s * q.cx + s * s * b.x, y = u * u * a.y + 2 * u * s * q.cy + s * s * b.y;
        var fade = Math.min(1, Math.sin(s * Math.PI) * 3);
        if ((b.bud && !b.open) || b.hideAnts || ed.lodOff) { bd.c.setAttribute("opacity", "0"); return; }
        if (bd.hold) { holdWiggle(bd); return; }
        bd.x = x; bd.y = y;
        if (cull(bd.c, x < view.x0 || x > view.x1 || y < view.y0 || y > view.y1)) return;
        if (bd.ant) {
          var tx = 2 * u * (q.cx - a.x) + 2 * s * (b.x - q.cx), ty = 2 * u * (q.cy - a.y) + 2 * s * (b.y - q.cy);
          var ang = Math.atan2(ty, tx) * 180 / Math.PI + ((bd.dither ? dirFlip : bd.back) ? 180 : 0);
          // a little side-to-side wiggle as they walk
          var wig = reduce ? 0 : Math.sin(t * .02 + bd.off * 40) * 6;
          bd.ang = ang + wig;
          bd.c.setAttribute("transform", "translate(" + x.toFixed(1) + " " + y.toFixed(1) + ") rotate(" + (ang + wig).toFixed(1) + ") scale(" + bd.sc + ")");
          bd.c.setAttribute("opacity", (.9 * fade).toFixed(2));
        } else {
          bd.c.setAttribute("cx", x.toFixed(1)); bd.c.setAttribute("cy", y.toFixed(1));
          bd.c.setAttribute("opacity", (.8 * fade).toFixed(2));
        }
      });
    });
    if (grassG) cull(grassG, grassAt.x + 40 < view.x0 || grassAt.x - 40 > view.x1 || grassAt.y + 30 < view.y0 || grassAt.y - 30 > view.y1);
    if (!frozen) crewFrame(t);   // Connect mode is its own calm mode: no ants
    drawEchoes();
    if (!(fc++ % 8)) keepLabelsOnScreen();
  }
  /* Near the screen edge a label flips to the other side of its node, so
     when you zoom in on a phone it reads "how we organize" instead of "how we or". */
  var fc = 0;
  /* Label sizes are relative, like headings on a page. Whatever is the most
     important thing on screen reads as the big heading, the level below it as
     the next size down, and so on. Zoom into one statement's corner of the map
     and that statement becomes the heading, its follow-ups the subheadings,
     as if it were the center. (Chipper: "really, is there a center?") */
  var HSIZE = [22, 19, 16, 14];
  function rankOf(n) {
    if (n.kind === "branch") return 0;
    if (n.kind === "fq" && n.big) return 0;          // big questions off the center, like "How would nature do it?"
    if (n.kind === "q" || n.isFlip) return 1;
    if (n.kind === "fq") return 2;
    return 3;
  }
  /* ---------- levels (Chipper, Dec 21) ----------
     Only the level you're looking at is drawn in full. From the center you see the
     branches and statements (and big questions off the center); a statement's answers
     and follow-ups glide out when you open it or zoom in on it, and tuck away again
     when you move on. Its mood ring still shows how people answered. */
  function topOf(n) {
    for (var x = n, i = 0; x && i < 40; i++, x = x.parent) {
      if (x.kind === "q" || x.isFlip) return x;
      if (x.parent && (x.parent.kind === "center" || x.parent.kind === "branch") && x.kind === "fq") return x;   // big and branch questions are their own level
      if (x.kind === "branch" || x.kind === "center") return null;
    }
    return null;
  }
  var lodFocus;
  function applyLOD(deep) {
    var f = selected ? topOf(selected) : null;
    if (!f && deep >= 2) {
      // zoomed in on something: open whichever statement is nearest the middle of the screen
      var best = 1e9;
      nodes.forEach(function (n) {
        if ((n.kind !== "q" && !(n.kind === "fq" && (n.parent === center || n.parent.kind === "branch"))) || n.hidden || (n.bud && !n.open)) return;
        var d = Math.hypot(n.x - cam.x, n.y - cam.y) * cam.k; if (d < best && d < Math.min(W, H) * .45) { best = d; f = n; }
      });
    }
    if (f === lodFocus && !lodDirty) return;
    lodFocus = f; lodDirty = false;
    nodes.forEach(function (n) {
      if (n.kind !== "ans" && n.kind !== "fq") return;
      var t = topOf(n), off = !!t && t !== n && t !== f && !n.isFlip;
      if (off !== !!n.lodOff) { n.lodOff = off; n.g.classList.toggle("lodoff", off); }
    });
    edges.forEach(function (e) {
      var off = !!(e.b.lodOff || (e.link && (e.a.lodOff || e.b.lodOff)));
      if (off !== !!e.lodOff) { e.lodOff = off; e.p.classList.toggle("lodoff", off); }
    });
  }
  var lodDirty = true;
  var focusNow = null, focusWant = null, focusSince = 0;
  function keepLabelsOnScreen() {
    var pad = 8, k = cam.k;
    var deep = k / (home.k || 1);
    host.classList.toggle("zoomdeep", deep >= 1.8);
    applyLOD(deep);
    // the most important thing on screen sets the heading level
    var focus = 3;
    nodes.forEach(function (n) {
      if (!n.lbl || n.hidden || (n.bud && !n.open && deep < 1.8)) return;
      var sx = W / 2 + (n.x - cam.x) * k, sy = H / 2 + (n.y - cam.y) * k;
      if (sx > 0 && sx < W && sy > 0 && sy < H) focus = Math.min(focus, rankOf(n));
    });
    // only change heading sizes once the new level has held for a moment, so labels
    // don't jump sizes back and forth while things drift or refold past the edge
    var nowF = performance.now();
    if (focusNow == null) focusNow = focus;
    if (focus !== focusNow) { if (focusWant !== focus) { focusWant = focus; focusSince = nowF; } else if (nowF - focusSince > 900) focusNow = focus; }
    else focusWant = null;
    focus = focusNow;
    var grow = Math.min(1, Math.max(.72, k * 1.4));           // home view stays readable on phones
    var list = [];
    var dots = [];
    nodes.forEach(function (n) {
      if (n.hidden || n.lodOff || n.kind === "center" || (n.bud && !n.open && deep < 1.8)) return;
      var gs0 = n.bud && !n.open ? .42 : 1, dx = W / 2 + (n.x - cam.x) * k, dy = H / 2 + (n.y - cam.y) * k, rr = (n.r + 3) * k * gs0;
      if (dx > -20 && dx < W + 20 && dy > -20 && dy < H + 20) dots.push({ x0: dx - rr, x1: dx + rr, y0: dy - rr, y1: dy + rr, n: n });
    });
    nodes.forEach(function (n) {
      if (!n.lbl || n.hidden) return;
      if (n.lodOff) { hideLbl(n, true); return; }
      if (n.lw == null) { try { n.lw = n.lbl.getComputedTextLength(); n.fs = parseFloat(getComputedStyle(n.lbl).fontSize) || 18; } catch (e) { n.lw = 0; } if (!n.lw) { n.lw = null; return; } }
      var gs = n.bud && !n.open ? .42 : 1;                       // closed seeds are drawn at 42%
      var rel = Math.max(0, Math.min(3, rankOf(n) - focus));
      var px = HSIZE[rel] * grow;                                 // on-screen font size
      var ls = px / (n.fs * k * gs);                              // label scale inside its node
      if (n.ls == null || Math.abs(n.ls - ls) / ls > .03) { n.ls = ls; n.lbl.setAttribute("transform", "scale(" + ls.toFixed(3) + ")"); n.flip = 0; }
      ls = n.ls;
      var sx = W / 2 + (n.x - cam.x) * k, sy = H / 2 + (n.y - cam.y) * k, gap = (n.r + 11) * k * gs, w = n.lw * ls * k * gs;
      var roomR = W - pad - (sx + gap), roomL = sx - gap - pad;
      var want = n.side > 0 ? (w <= roomR || roomR >= roomL ? 1 : -1) : (w <= roomL || roomL >= roomR ? -1 : 1);
      if (want !== n.flip) {
        n.flip = want;
        n.lbl.setAttribute("text-anchor", want > 0 ? "start" : "end");
        n.lbl.setAttribute("x", (want * (n.r + 11) / ls).toFixed(1));
      }
      var nearSel = n === selected || n === highlight || (selected && (n.parent === selected || selected.parent === n));
      if (n.bud && !n.open && deep < 1.8) { hideLbl(n, false); return; }
      // level of detail: two levels below the heading show at first, deeper ones as you zoom in
      if (!nearSel && !n.isFlip && rel >= 2 && deep < 1.6 && (n.kind === "fq" || n.kind === "ans")) { hideLbl(n, true); return; }
      var hgt = px, x0 = want > 0 ? sx + gap : sx - gap - w;
      list.push({ n: n, x0: x0 - 3, x1: x0 + w + 3, y0: sy - hgt * .75, y1: sy + hgt * .45,
        p: nearSel ? -1 : rankOf(n) + (n.isFlip ? -.5 : 0) });
    });
    // where two labels would sit on top of each other, the more important one
    // shows and the other waits until you zoom in far enough to make room
    list.sort(function (a, b) { return a.p - b.p; });
    var placed = [];
    list.forEach(function (L) {
      var off = L.x1 < 0 || L.x0 > W || L.y1 < 0 || L.y0 > H, hit = false;
      // a hidden label needs a little extra room before it comes back, so labels that
      // barely touch don't blink on and off as the map drifts
      var m = L.n.lbl.classList.contains("lblhide") ? 8 : 0;
      if (!off) for (var i = 0; i < placed.length; i++) {
        var P = placed[i];
        if (L.x0 - m < P.x1 && L.x1 + m > P.x0 && L.y0 - m < P.y1 && L.y1 + m > P.y0) { hit = true; break; }
      }
      // and never across another node's dot (the selected one's neighbours always win)
      if (!off && !hit && L.p > -1) for (var j = 0; j < dots.length; j++) {
        var D = dots[j];
        if (D.n !== L.n && L.x0 - m < D.x1 && L.x1 + m > D.x0 && L.y0 - m < D.y1 && L.y1 + m > D.y0) { hit = true; break; }
      }
      if (!hit && !off) placed.push(L);
      hideLbl(L.n, hit || off);
    });
  }

  // touch the label's class only when it really changes: rewriting it every frame
  // makes phones restyle the whole map 60 times a second
  function hideLbl(n, on) { if (n.lblOff !== on) { n.lblOff = on; n.lbl.classList.toggle("lblhide", on); } }
  /* ---------- pan, zoom, tap ---------- */
  var pts = {}, drag = null, pinch = null; var rockTaps = [];
  var toastEl = null, toastT = 0;
  function toast(msg) {
    if (!toastEl) { toastEl = h("div", "qtoast"); host.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add("on");
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove("on"); }, 2200);
  }
  svg.addEventListener("pointerdown", function (e) {
    userMoved = true; slowCamUntil = 0;
    pts[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(pts);
    if (ids.length === 1) startHold(e); else { endHold(); hold = null; }
    if (ids.length === 2) {
      var A = pts[ids[0]], B = pts[ids[1]];
      pinch = { d: Math.hypot(A.x - B.x, A.y - B.y), k: goal.k }; drag = null;
    } else {
      var hit = frozen && nodeAt(e.target);
      if (hit && hit.kind !== "center") { linking = { from: hit, moved: false, x: e.clientX, y: e.clientY }; drag = null; }
      else drag = { x: e.clientX, y: e.clientY, cx: goal.x, cy: goal.y, moved: false, target: e.target };
    }
    try { svg.setPointerCapture(e.pointerId); } catch (err) {}
  });
  svg.addEventListener("pointermove", function (e) {
    if (!pts[e.pointerId]) return;
    pts[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(pts);
    if (pinch && ids.length === 2) {
      var A = pts[ids[0]], B = pts[ids[1]];
      goal.k = cam.k = Math.max(.3, Math.min(8, pinch.k * Math.hypot(A.x - B.x, A.y - B.y) / pinch.d));
      return;
    }
    if (linking) { linkMove(e); return; }
    // fingers wobble over a 4-second hold: allow a little drift before it counts as a drag
    if (hold && !hold.done) {
      if (Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 22) { endHold(); hold = null; }
      else return;
    }
    if (!drag) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) > 6) { drag.moved = true; svg.classList.add("dragging"); stopFollow(); }
    if (drag.moved) { goal.x = cam.x = drag.cx - dx / cam.k; goal.y = cam.y = drag.cy - dy / cam.k; }
  });

  /* ---------- meet an ant (a quiet easter egg) ----------
     Chipper's idea: every question is an anthill with a queen you never see, and
     every ant belongs to a hill. Hills grow with the conversation: the busier a
     question, the more ants walk its trail, so the center is the biggest hill.
     Press and hold an ant: it stops and wiggles its legs, and after two seconds
     you meet it. Its card shows its home hill, where it has been, and a real ant
     fact, and the map follows it. A normal tap still opens the nearest question. */
  var ANTWHO = {
    trail: ["Forager", "Walks the trail between its hill and the next one, carrying bits of leaf.", "Leafcutter ants don\u2019t eat the leaves they carry. They feed them to a fungus that they farm underground."],
    dither: ["Forgetful forager", "Walks a little way, forgets why, and turns back. Tamsin says most ants are pretty bad at their jobs.", "In studies of some ant colonies, a sizeable share of the workers spent most of their time doing nothing at all."],
    spin: ["Goes in circles", "Walks round and round next to its hill.", "Army ants that lose the trail can end up following each other in a circle until they\u2019re exhausted. It\u2019s called an ant mill."],
    pace: ["Can\u2019t decide", "Paces back and forth on the trail into its hill and never quite gets anywhere.", "Ants find short paths together: shorter trails collect more scent, so more ants take them."],
    mover: ["Rock mover", "Helps carry rocks toward the busier parts of the map.", "Many ants can carry things several times heavier than their own bodies."],
    victim: ["Hard worker", "Carries a leaf home and keeps losing it to the thief behind the rock.", "A colony has no boss. The queen lays the eggs, and nobody gives orders."],
    thief: ["Thief", "Hides behind the rock and steals leaves from the hard workers.", "Some ants really do steal food from other ants. Scientists call it kleptoparasitism."],
    scout: ["Scout", "Leaves the trail to explore the map, then comes home to its hill.", "Ants smell with their antennae and know their nestmates by scent."],
    zen: ["Enlightened", "Turned gold when people at its hill both agreed and disagreed. Each agree-and-disagree pair lights up one ant and puts a gold star in the sky.", "Ant queens can live a long time: a black garden ant queen once lived almost 29 years in a lab."]
  };
  function antsNow() {
    var out = [];
    edges.forEach(function (e) {
      (e.beads || []).forEach(function (bd) { if (bd.ant) out.push({ a: bd, who: bd.zen ? "zen" : bd.dither ? "dither" : "trail", home: bd.home || (bd.up ? e.a : e.b.kind === "branch" ? center : e.b), e: e }); });
    });
    crew.forEach(function (m) {
      if (m.kind === "spin") out.push({ a: m.a, who: "spin", home: m.n });
      else if (m.kind === "pace") out.push({ a: m.a, who: "pace", home: m.ed.b });
      else if (m.kind === "wander") out.push({ a: m.a, who: "scout", home: (m.homeEd || trails[0]).b, m: m });
      else if (m.kind === "decoy" || m.kind === "heist") {
        m.carriers.forEach(function (c) { out.push({ a: c, who: "mover", home: m.ed.b, m: m }); });
        if (m.kind === "heist") { out.push({ a: m.victim, who: "victim", home: m.ed.b, m: m }); out.push({ a: m.thief, who: "thief", home: "rock", m: m }); }
      }
    });
    return out;
  }
  function antShown(a) {
    if (a.x == null || !a.c || a.c.style.display === "none" || !a.c.isConnected) return false;
    var op = parseFloat(a.c.getAttribute("opacity")); return !(op < .3);
  }
  function antNear(sx, sy) {
    var r = svg.getBoundingClientRect(), wx = cam.x + (sx - r.left - W / 2) / cam.k, wy = cam.y + (sy - r.top - H / 2) / cam.k;
    var best = null, bd = 34 / cam.k;                 // a generous target: ants are small, busy, and fingers are big
    antsNow().forEach(function (it) {
      if (!antShown(it.a)) return;
      var d = Math.hypot(it.a.x - wx, it.a.y - wy);
      if (d < bd) { bd = d; best = it; }
    });
    return best;
  }

  // press and hold: the ant stands still and wiggles its legs while a ring fills
  var hold = null, HOLD_MS = 4000;   // a long hold, so it stays a secret
  function holdWiggle(a) {
    if (a.x == null) return;
    var j = Math.sin(performance.now() * .045) * 5;
    a.c.setAttribute("transform", "translate(" + a.x.toFixed(1) + " " + a.y.toFixed(1) + ") rotate(" + ((a.ang || 0) + j).toFixed(1) + ") scale(" + a.sc + ")");
  }
  function startHold(e) {
    if (frozen || Object.keys(pts).length > 1) return;
    if (e.target && (e.target.__rock || e.target.__grass)) return;          // the rocks keep their own taps (and the host door)
    // nodes come first (Chipper): a press that starts on a node is for the node, not an ant
    // (only the dot itself and a finger's width around it; the soft glow around a node doesn't count)
    for (var tn = e.target; tn && tn !== svg; tn = tn.parentNode) if (tn.__node) {
      var nn = tn.__node, rb = svg.getBoundingClientRect();
      var nx = rb.left + W / 2 + (nn.x - cam.x) * cam.k, ny = rb.top + H / 2 + (nn.y - cam.y) * cam.k;
      if (Math.hypot(e.clientX - nx, e.clientY - ny) < nn.r * cam.k + 10) return;
      break;
    }
    var it = antNear(e.clientX, e.clientY); if (!it) return;
    var a = it.a;
    hold = { it: it, x: e.clientX, y: e.clientY, href: a.c.getAttribute("href"), t0: performance.now() };
    a.hold = true;
    if (hold.href === "#ant" || hold.href === "#leafant") a.c.setAttribute("href", "#antwig");
    var ring = el("circle", { "class": "holdring", r: (16 / cam.k).toFixed(2), cx: a.x.toFixed(1), cy: a.y.toFixed(1), "stroke-width": (2.2 / cam.k).toFixed(2), pathLength: "100" });
    gZen.appendChild(ring); hold.ring = ring;
    if (navigator.vibrate) try { navigator.vibrate(12); } catch (er) {}   // a tiny buzz: "got it, keep holding"
    hold.timer = setTimeout(function () { var it2 = hold.it; endHold(); hold = { done: true }; followAnt(it2); }, HOLD_MS);
  }
  function endHold() {
    if (!hold || hold.done) return;
    clearTimeout(hold.timer);
    var a = hold.it.a; a.hold = false;
    if (hold.href) a.c.setAttribute("href", hold.href);
    if (hold.ring) hold.ring.remove();
  }

  var following = null;
  var antCard = h("div", "antcard"); antCard.hidden = true; antCard.setAttribute("aria-live", "polite"); host.appendChild(antCard);
  function hillName(n) { return n === center ? Q.center.title : (n.short || n.label); }
  function hillBtn(n, text) {
    var b = h("button", "hill", text || hillName(n)); b.type = "button";
    b.addEventListener("click", function () { stopFollow(); select(n); });
    return b;
  }
  function drawAntCard(it) {
    var W8 = ANTWHO[it.who], now = performance.now();
    antCard.textContent = "";
    var x = h("button", "x", "\u00d7"); x.type = "button"; x.setAttribute("aria-label", "Close"); x.title = "Close";
    x.addEventListener("click", stopFollow);
    antCard.appendChild(x);
    antCard.appendChild(h("p", "who", "\uD83D\uDC1C " + (it.a.name ? it.a.name + ", " + W8[0].toLowerCase() : W8[0])));
    // its birthday (Chipper): the day the thing it was born for was added
    var bday = it.a.row && it.a.row.created_at ? new Date(it.a.row.created_at) : null;
    var bdayTxt = bday && !isNaN(bday) ? "Born " + bday.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }) + ", when " : "Born when ";
    if (!(it.a.row && it.a.row.name)) antCard.appendChild(h("p", "born", "One of the original crew, here since the map began on Sun, Dec 20."));
    if (it.a.row && it.a.row.name) antCard.appendChild(h("p", "born", bdayTxt + it.a.row.name + " added " + (it.e && it.e.link ? "a connection" : it.a.row.kind === "flip" ? "a flip" : it.a.row.kind === "question" ? "a follow-up question" : "an answer") + (it.a.up ? " further along this trail." : " here.")));
    if (it.who === "zen" && it.a.zenHome) {
      // how this one turned gold, tied to the hill where it happened
      var zh = it.a.zenHome, job = h("p", "job"), pairs = zenLevel(zh);
      job.appendChild(document.createTextNode("Turned gold at "));
      job.appendChild(hillBtn(zh));
      job.appendChild(document.createTextNode(", where people both agreed and disagreed" + (pairs > 1 ? " (" + pairs + " times so far)" : "") + ". Each agree-and-disagree pair lights up one ant near that hill and puts a gold star in the sky. Then it goes back to work like everyone else."));
      antCard.appendChild(job);
    } else antCard.appendChild(h("p", "job", W8[1]));
    var home = h("p", "home");
    if (it.home === "rock") home.textContent = "Home: behind the rock. No hill and no queen, just the rock.";
    else {
      var size = antsNow().filter(function (o) { return o.home === it.home; }).length;
      home.appendChild(document.createTextNode("Home hill: "));
      home.appendChild(hillBtn(it.home));
      home.appendChild(document.createTextNode(size > 1 ? ". One of " + size + " ants from this hill; its queen stays inside, out of sight." : ". Its queen stays inside, out of sight."));
    }
    antCard.appendChild(home);
    // where it has been
    var hist = h("div", "been");
    hist.appendChild(h("p", "lbl", "Where it\u2019s been"));
    var ol = h("ol");
    function line(n, note) { var li = h("li"); li.appendChild(hillBtn(n)); if (note) li.appendChild(document.createTextNode(" " + note)); ol.appendChild(li); }
    if (it.e) {
      var other = it.e.a === it.home ? it.e.b : it.e.b.kind === "branch" ? it.e.b : it.e.a, bd = it.a;
      line(it.home); line(other);
      if (!bd.dither) {
        var trips = Math.max(0, Math.floor(bd.born ? ((now - bd.t0) * bd.sp + bd.off) / 2 : now * bd.sp + bd.off));
        hist.appendChild(ol);
        hist.appendChild(h("p", "note", "Back and forth between these two, " + trips + (trips === 1 ? " trip" : " trips") + " since you got here."));
      } else { hist.appendChild(ol); hist.appendChild(h("p", "note", "Mostly forgets where it was going halfway.")); }
    } else if (it.m && it.m.visits && it.m.visits.length) {
      it.m.visits.slice().reverse().forEach(function (v) { line(v.n, v.times > 1 ? "(\u00d7" + v.times + ")" : ""); });
      hist.appendChild(ol);
      hist.appendChild(h("p", "note", "Newest first, since you got here."));
    } else if (it.who === "thief" || it.who === "victim") {
      var n2 = Math.max(0, Math.floor((now + (it.m.off || 0)) / it.m.period));
      hist.appendChild(h("p", "note", it.who === "thief" ? "Has stolen " + n2 + (n2 === 1 ? " leaf" : " leaves") + " since you got here." : "Has lost " + n2 + (n2 === 1 ? " leaf" : " leaves") + " to the thief since you got here."));
    } else {
      hist.appendChild(h("p", "note", it.who === "mover" ? "Hasn\u2019t moved a rock yet since you got here." : it.who === "scout" ? "Resting inside its hill. It will go exploring soon." : "Hasn\u2019t left its hill."));
    }
    antCard.appendChild(hist);
    antCard.appendChild(h("p", "fact", "Real ants: " + W8[2]));
    antCard.hidden = false;
  }
  function followAnt(it) {
    if (selected) closePanel();
    following = it; userMoved = true; slowCamUntil = 0;
    goal.k = Math.max(goal.k, W < 700 ? 1.4 : 1.6);
    drawAntCard(it);
  }
  function stopFollow() { if (!following) return; following = null; antCard.hidden = true; }
  function followCam() {
    var a = following.a;
    if (!antShown(a)) return;                         // resting inside its hill: wait for it
    goal.x = a.x; goal.y = a.y + (W < 700 ? 120 / goal.k : 40 / goal.k);
  }
  function up(e) {
    delete pts[e.pointerId];
    if (Object.keys(pts).length < 2) pinch = null;
    if (linking) { linkUp(e); drag = null; return; }
    if (hold) {
      // a finished hold already opened the ant; a long-ish press that let go early does nothing
      var done = hold.done, held = performance.now() - (hold.t0 || 0);
      endHold(); hold = null;
      if (done || held > 350) { drag = null; svg.classList.remove("dragging"); return; }
    }
    if (drag && !drag.moved && e.type === "pointerup") {
      var t = drag.target;
      if (t && t.__grass) { drag = null; svg.classList.remove("dragging"); touchGrass(); return; }
      if (t && t.__rock === "decoy") {
        drag = null; svg.classList.remove("dragging");
        t.__m.wig = performance.now() + 700;
        petRock(t.__name, rockOpen(t.__name));
        return;
      }
      if (t && t.__rock) {
        // five taps, one for each Pentad, opens host mode
        drag = null; svg.classList.remove("dragging");
        if (t.__name) petRock(t.__name, rockOpen(t.__name));
        var nowT = Date.now(); rockTaps = rockTaps.filter(function (x) { return nowT - x < 5000; }); rockTaps.push(nowT);
        if (rockTaps.length >= 5) { rockTaps = []; if (rockCard) rockCard.hidden = true; if (!hostPass) hostLogin(); else drawHostBar(); }
        return;
      }
      while (t && t !== svg && !t.__node) t = t.parentNode;
      if (frozen) { if (t && t.__node && t.__node.kind !== "center") pickEnd(t.__node); }
      else if (t && t.__node) select(t.__node);
      else if (selected) closePanel(); // tapping empty sky closes the panel
    }
    drag = null; svg.classList.remove("dragging");
  }
  svg.addEventListener("pointerup", up);
  svg.addEventListener("contextmenu", function (e) { e.preventDefault(); });   // phones: a long press is ours, not the browser's
  svg.addEventListener("pointercancel", up);
  svg.addEventListener("wheel", function (e) {
    userMoved = true; slowCamUntil = 0; stopFollow();
    e.preventDefault();
    var r = svg.getBoundingClientRect(), mx = e.clientX - r.left - W / 2, my = e.clientY - r.top - H / 2;
    var wx = goal.x + mx / goal.k, wy = goal.y + my / goal.k;
    var k = Math.max(.3, Math.min(8, goal.k * Math.exp(-e.deltaY * .0016)));
    goal = { x: wx - mx / k, y: wy - my / k, k: k };
  }, { passive: false });

  /* ---------- panel ---------- */
  function closePanel(goHome) {
    panel.classList.remove("open"); host.classList.remove("panel-open");
    var was = selected;
    if (selected) selected.g.classList.remove("sel");
    selected = null; highlight = null;
    // stay zoomed in right where you were; "Center" goes back to the center view
    if (goHome === true || !was) goal = Object.assign({}, home);
    else goal = { x: was.x0, y: was.y0, k: goal.k };
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  }
  var closeBtn = document.getElementById("qclose");
  closeBtn.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); closePanel(); });
  // some phone browsers swallow the click after a touch; close on touchend too
  closeBtn.addEventListener("touchend", function (e) { e.preventDefault(); closePanel(); }, { passive: false });
  document.getElementById("btnHome").addEventListener("click", function () { stopFollow(); if (selected) closePanel(); goal = centerView(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { if (list.classList.contains("open")) toggleList(false); else closePanel(); } });

  function select(n, own) {
    if (picking && pickTap(n)) return;
    stopFollow();
    if (n.bud && !n.open) openBud(n, true);
    if (n.kind === "ans" && !own && !(kids[n.id] || []).length) { highlight = n; n = n.parent; } else highlight = null;
    if (selected) selected.g.classList.remove("sel");
    selected = n; n.g.classList.add("sel");
    render();
    panel.classList.add("open"); host.classList.add("panel-open");
    focusOn(n);
    var hash = n.kind === "q" ? "#q=" + n.data.id : n.kind === "branch" ? "#b=" + n.data.id : (n.kind === "fq" || n.kind === "ans") ? "#r=" + n.data.id : "";
    history.replaceState(null, "", location.pathname + location.search + hash);
    inner.scrollTop = 0;
  }
  function render(newId) {
    var n = selected; if (!n) return;
    inner.textContent = "";
    panel.style.setProperty("--hue", n.color);
    if (n.kind === "center") renderCenter();
    else if (n.kind === "branch") renderBranch(n);
    else renderThread(n, newId);
  }
  function tendrils(items) {
    var ul = h("ul", "tendrils");
    items.forEach(function (it) {
      var li = h("li"), b = h("button", null, it.label);
      b.type = "button";
      if (it.count) b.appendChild(h("small", null, it.count + (it.count === 1 ? " reply" : " replies")));
      b.addEventListener("click", function () { select(it.node); });
      li.appendChild(b); ul.appendChild(li);
    });
    return ul;
  }
  var CREDIT = "Made with Claude (AI), Chipper and the Teeming Together crew, from Dr. Tamsin Woolley-Barker\u2019s Dec 20 call. Node map inspired by Stigmergy Starling. The Geometry of Assumptions is an idea from Mouse. Everything you add here is shared with the class.";
  function renderCenter() {
    inner.appendChild(h("span", "eyebrow", "Dr. Tamsin \u00b7 Teeming call \u00b7 Dec 20"));
    inner.appendChild(h("h2", null, Q.center.title.toLowerCase()));
    inner.appendChild(h("p", "note", Q.center.intro));
    inner.appendChild(h("span", "sub-eyebrow", "Tendrils"));
    inner.appendChild(tendrils(Q.branches.map(function (b) {
      var c = b.questions.reduce(function (s, q) { return s + countAll("q:" + q.id); }, 0);
      return { label: b.title, node: byId["b:" + b.id], count: c };
    })));
    var nl0 = h("button", "netlink", "\u21c4 Flip the whole network \u2192"); nl0.type = "button";
    nl0.addEventListener("click", function () { openNet(); });
    inner.appendChild(nl0);
    var bigs = kids.center || [];
    inner.appendChild(h("span", "sub-eyebrow", "Big questions"));
    inner.appendChild(h("p", "note big-help", "Got a question big enough to be its own branch? Ask it here and it grows right off the center of the map."));
    var crf = replyForm(center, center, false);
    inner.appendChild(crf.callBox); inner.appendChild(crf);   // the idea inbox opens here too
    if (bigs.length) inner.appendChild(tendrils(bigs.map(function (r) { return { label: r.body, node: byId["r:" + r.id], count: countAll("r:" + r.id) }; })));
    inner.appendChild(h("p", "credit", CREDIT));
  }
  /* Breadcrumbs: every step back up the tree, each one flies the map there. */
  function crumbName(m) {
    if (m.kind === "center") return "The Assumption Game";
    if (m.kind === "branch") return m.data.title;
    if (m.kind === "q") return m.short || m.label;
    if (m.kind === "fq") return clip(m.data.body, 28);
    return m.data.name + "\u2019s answer";
  }
  function crumbs(n) {
    var path = [], m = n;
    while (m) { path.unshift(m); m = m.parent; }
    var nav = h("nav", "crumbs"); nav.setAttribute("aria-label", "Where this sits on the map");
    path.forEach(function (m, i) {
      if (i) nav.appendChild(h("span", "sep", "\u203a"));
      if (m === n) { var cur = h("span", "here", crumbName(m)); cur.setAttribute("aria-current", "location"); nav.appendChild(cur); return; }
      var b = h("button", null, crumbName(m)); b.type = "button";
      b.addEventListener("click", function () { select(m, true); });
      nav.appendChild(b);
    });
    return nav;
  }
  function renderBranch(n) {
    var b = n.data;
    inner.appendChild(crumbs(n));
    inner.appendChild(h("h2", null, b.title));
    inner.appendChild(h("p", "note", b.blurb));
    if (n.pf) {
      // a refolded pocket can be flipped back right here (Chipper)
      var back = h("button", "flipbtn foldback", "\u21c4 Flip back to " + n.pf.a); back.type = "button";
      back.addEventListener("click", function () { var id = n.pf.id; setFold(netFlipped().filter(function (x) { return x !== id; })); });
      inner.appendChild(back);
    }
    inner.appendChild(h("span", "sub-eyebrow", "Tendrils"));
    inner.appendChild(tendrils(b.questions.map(function (q) { return { label: q.text, node: byId["q:" + q.id], count: countAll("q:" + q.id) }; })));
    // Chipper: the branch level takes new questions too, not just Tamsin's statements
    var mine = kids[n.id] || [];
    inner.appendChild(h("span", "sub-eyebrow", "Questions for this branch"));
    inner.appendChild(h("p", "note big-help", "Got a question that belongs with " + b.title + " but isn\u2019t about one statement? Ask it here and it grows right off this branch."));
    var brf = replyForm(n, n, false);
    inner.appendChild(brf.callBox); inner.appendChild(brf);
    if (mine.length) inner.appendChild(tendrils(mine.map(function (r) { return { label: r.body, node: byId["r:" + r.id], count: countAll("r:" + r.id) }; })));
    var tr = trailsFor(n); if (tr) inner.appendChild(tr);
  }

  /* A question (Tamsin's or a follow-up): its replies, then a reply form */
  function renderThread(n, newId) {
    var isRoot = n.kind === "q", isAns = n.kind === "ans", root = isRoot ? n : n.root, q = root.data, r = n.data;
    inner.appendChild(crumbs(n));
    if (isAns) {
      var who0 = h("p", "who");
      who0.appendChild(h("b", null, r.name));
      if (r.stance && STANCE[r.stance]) who0.appendChild(h("span", "chip " + r.stance, STANCE[r.stance].label));
      if (onFlipSide(r)) who0.appendChild(h("span", "chip onflip", "\u21c4 on the flip"));
      who0.appendChild(h("span", null, ago(r.created_at) + (r.edited_at ? " \u00b7 edited" : "")));
      inner.appendChild(who0);
      if (r.body) inner.appendChild(h("h2", "ans-body", r.body));
      var on = h("p", "asked");
      on.appendChild(document.createTextNode(onFlipSide(r) && r.flip.t ? "On the flip \u201c" + r.flip.t + "\u201d, in reply to " : "In reply to "));
      var up = h("button", "inline", n.parent.kind === "branch" ? n.parent.data.title : n.parent.kind === "q" || n.parent.kind === "center" ? q.text : clip(n.parent.data.body, 60));
      up.type = "button"; up.addEventListener("click", function () { select(n.parent, true); });
      on.appendChild(up);
      inner.appendChild(on);
      if (r.source || r.origin) inner.appendChild(origin(r));
    } else if (n.isFlip) flipThreadHead(n);
    else {
      var fo = MAPFLIP ? flipOf(n) : null, orig = isRoot ? q.text : r.body;
      if (fo) {
        // the flipped map: the flip is the statement, the original sits underneath
        inner.appendChild(h("span", "flipeyebrow", "⇄ The flipped map"));
        inner.appendChild(h("h2", "flipped-st", fo.t));
        var ofp = h("p", "flipof"); ofp.appendChild(h("b", null, "Flip of: ")); ofp.appendChild(document.createTextNode(orig)); inner.appendChild(ofp);
      } else inner.appendChild(h("h2", null, orig));
    }
    if (isAns) { /* header done above */ } else if (isRoot) {
      if (q.note) inner.appendChild(h("p", "note", q.note));
      if (q.by) inner.appendChild(h("p", "asked", "Added by " + q.by + " after the call."));
      if (q.guess) inner.appendChild(h("p", "guess", "This statement wasn\u2019t read aloud on the call, so the wording is reconstructed from the conversation."));
    } else if (!n.isFlip) {
      var by = h("p", "asked");
      by.appendChild(document.createTextNode("Asked by " + r.name + ", " + ago(r.created_at) + ", on "));
      var back = h("button", "inline", n.parent.kind === "branch" ? n.parent.data.title : n.parent.kind === "q" || n.parent.kind === "center" ? q.text : clip(n.parent.data.body, 60));
      back.type = "button"; back.addEventListener("click", function () { select(n.parent, true); });
      by.appendChild(back);
      if (r.edited_at) by.appendChild(document.createTextNode(" (edited)"));
      inner.appendChild(by);
      if (r.source || r.origin) inner.appendChild(origin(r));
      if (store.canEdit(r.id)) {
        var eb = h("button", "edit", "Edit your question");
        eb.type = "button";
        eb.addEventListener("click", function () {
          var head = inner.querySelector("h2");
          head.hidden = true; by.hidden = true; eb.hidden = true;
          var box = editor(r, false, function () { render(); });
          head.parentNode.insertBefore(box, head);
          box.querySelector("textarea").focus();
        });
        by.appendChild(document.createTextNode(" "));
        by.appendChild(eb);
      }
    }

    if (!isAns && !n.isFlip) { var fline = flipLine(n); if (fline) inner.appendChild(fline); }

    var children = kids[n.id] || [];
    var answers = children.filter(function (c) { return c.kind !== "question"; });
    var follows = children.filter(function (c) { return c.kind === "question"; });

    var stanceOK = (isRoot && q.stance) || isAns || (n.kind === "fq" && !n.isFlip && !!r.stance_on);
    if (n.kind === "fq" && !n.isFlip && !r.stance_on) {
      // a follow-up that deserves its own agree / disagree / it depends
      var sb = h("button", "stanceon", "\u2696 Make this an agree / disagree / it depends question"); sb.type = "button";
      var sm = h("p", "msg", "");
      sb.addEventListener("click", function () {
        sb.disabled = true; sm.className = "msg"; sm.textContent = "Turning it on\u2026";
        store.turnOnStance(r.id).then(function (ok) {
          if (!ok) throw new Error("no");
          r.stance_on = new Date().toISOString(); render();
        }).catch(function () { sb.disabled = false; sm.className = "msg err"; sm.textContent = "Couldn\u2019t turn it on just now. Try again in a moment."; });
      });
      var sw = h("div", "stanceonbox"); sw.appendChild(sb); sw.appendChild(h("p", "stanceon-hint", "For questions worth taking a stand on. Once on, everyone can answer it that way.")); sw.appendChild(sm);
      inner.appendChild(sw);
    }
    if (stanceOK) {
      var c = { agree: 0, disagree: 0, depends: 0 }, tot = 0, sideFlip = MAPFLIP && !!flipOf(n);
      answers.forEach(function (a) { if (c[a.stance] != null && onFlipSide(a) === sideFlip) { c[a.stance]++; tot++; } });
      if (tot && sideFlip) inner.appendChild(h("p", "tally-cap", "⇄ Where people stand on the flip"));
      if (tot) {
        var bar = h("div", "tally"), key = h("div", "tally-key");
        Object.keys(STANCE).forEach(function (k) {
          var s = h("span"); s.style.width = (100 * c[k] / tot) + "%"; s.style.background = STANCE[k].color; bar.appendChild(s);
          var kk = h("span"), dot = h("i"); dot.style.background = STANCE[k].color;
          kk.appendChild(dot); kk.appendChild(document.createTextNode(STANCE[k].label + " " + c[k])); key.appendChild(kk);
        });
        inner.appendChild(bar); inner.appendChild(key);
      }
    }

    var rf = replyForm(n, root, stanceOK);
    inner.appendChild(rf.callBox);
    inner.appendChild(rf);
    if (isRoot) { var hb = hostBox(n); if (hb) inner.appendChild(hb); var fs = flipSection(n); if (fs) inner.appendChild(fs); }
    var tr = trailsFor(n); if (tr) inner.appendChild(tr);
    var ec = echoesFor(n); if (ec) inner.appendChild(ec);
    // draw your own connection from here to anything else on the map
    var cx = h("button", "inline connectthis", "\u260d Connect this to something else on the map"); cx.type = "button";
    cx.addEventListener("click", function () { connectMode(true); pickEnd(n); });
    inner.appendChild(cx);

    if (follows.length) {
      inner.appendChild(h("span", "sub-eyebrow", "Follow-up questions"));
      inner.appendChild(tendrils(follows.map(function (f) { return { label: f.body, node: byId["r:" + f.id], count: countAll("r:" + f.id) }; })));
    }
    if (GEO.on) { var hm = GEO.heat(answers); if (hm) inner.appendChild(hm); }
    inner.appendChild(h("span", "sub-eyebrow", "Answers"));
    var ul = h("ul", "replies");
    if (!answers.length) ul.appendChild(h("li", "empty", follows.length ? "No answers yet." : "No replies yet. Be the first tendril."));
    answers.slice().reverse().forEach(function (a) {
      var li = h("li"), who = h("p", "who");
      who.appendChild(h("b", null, a.name));
      if (a.stance && STANCE[a.stance]) who.appendChild(h("span", "chip " + a.stance, STANCE[a.stance].label));
      if (onFlipSide(a)) { var fc = h("span", "chip onflip", "\u21c4 on the flip"); if (a.flip.t) fc.title = a.flip.t; who.appendChild(fc); }
      who.appendChild(h("span", null, ago(a.created_at) + (a.edited_at ? " \u00b7 edited" : "")));
      li.appendChild(who);
      if (a.body) li.appendChild(h("p", null, a.body));
      if (a.source || a.origin) li.appendChild(origin(a));
      if (a.geometry && GEO.on) li.appendChild(GEO.show(a.geometry));
      if (store.canEdit(a.id)) {
        var eb = h("button", "edit", "Edit");
        eb.type = "button";
        eb.addEventListener("click", function () {
          li.textContent = "";
          li.appendChild(who);
          eb.hidden = true;
          var box = editor(a, stanceOK, function () { render(a.id); });
          li.appendChild(box);
          box.querySelector("textarea").focus();
        });
        who.appendChild(eb);
      }
      var an = byId["r:" + a.id], nk = countAll("r:" + a.id);
      if (an) {
        var rb = h("button", "more replyto", nk ? nk + (nk === 1 ? " reply" : " replies") + " \u2192" : "Reply");
        rb.type = "button";
        rb.addEventListener("click", function () { select(an, true); });
        li.appendChild(rb);
      }
      if (a.id === newId || (highlight && highlight.data === a)) li.classList.add("new");
      ul.appendChild(li);
    });
    inner.appendChild(ul);
  }

  /* ---------- what people said on the call ---------- */
  var QTEXT = {};
  Q.branches.forEach(function (b) { QTEXT["branch-" + b.id] = { text: b.title + " (a new question for the whole branch)", short: b.title, branch: true }; b.questions.forEach(function (q) { QTEXT[q.id] = q; }); });
  var CALL = "the Dec 20 call";
  /* A quiet "details" link under a reply that came from the call */
  function origin(r) {
    var box = h("div", "origin"), b = h("button", "more", "details"), d = h("p", "origin-text");
    b.type = "button"; b.setAttribute("aria-expanded", "false");
    var where = r.origin || CALL;
    d.textContent = /call/.test(where)
      ? "Paraphrased from " + r.name + "\u2019s " + (r.source === "chat" ? "message in the chat on " + where : "words on " + where + (r.source_at ? ", at " + r.source_at : "")) + "."
      : "Inspired by " + where + ", chosen and added by " + r.name + ".";
    d.hidden = true;
    b.addEventListener("click", function () { d.hidden = !d.hidden; b.setAttribute("aria-expanded", String(!d.hidden)); });
    box.appendChild(b); box.appendChild(d);
    return box;
  }
  /* The big card shows once per name in this browser; after that there's
     only a small "from the call" pill in the corner until they're all added. */
  function seenKey(nm) { return "qmap:calldrafts-seen:" + nm.toLowerCase(); }
  var pill = h("button", "callpill"), pendingOpen = null;
  pill.type = "button"; pill.hidden = true;
  (document.querySelector(".qtools") || host).appendChild(pill);
  function showPill(Nm, ds) {
    pill.innerHTML = "\u2726 <span class=\"long\">Ideas for you</span><span class=\"short\">Ideas</span> (" + ds.length + ")";
    pill.setAttribute("aria-label", Nm + ", you have " + ds.length + " ideas you can add");
    pill.hidden = false;
    pill.onclick = function () {
      pendingOpen = { Nm: Nm, ds: ds };
      // the first idea whose place is on the map (an idea for the center has question_id "center")
      var n = null;
      ds.some(function (d) { n = d.question_id === "center" ? center : byId["q:" + d.question_id] || null; return !!n; });
      if (n) { select(n); focusOn(n); }
    };
  }
  function offerDrafts(rawName, box) {
    var nm = String(rawName || "").trim().split(/\s+/)[0] || "";
    if (box.dataset.for === nm + ":open") return;
    box.textContent = ""; box.hidden = true;
    if (nm.length < 2) return;
    store.drafts(nm).then(function (ds) {
      var Nm = nm.charAt(0).toUpperCase() + nm.slice(1);
      if (!ds.length) { pill.hidden = true; return; }
      if (pendingOpen && pendingOpen.Nm === Nm) { pendingOpen = null; box.dataset.for = nm + ":open"; box.hidden = false; draftList(Nm, ds, box); return; }
      showPill(Nm, ds);
      if (localStorage.getItem(seenKey(nm)) || box.dataset.for === nm + ":open") return;
      localStorage.setItem(seenKey(nm), "1");
      box.textContent = ""; box.hidden = false; box.dataset.for = nm;
      var head = h("p", "call-head");
      head.appendChild(h("b", null, "Hi " + Nm + "! "));
      head.appendChild(document.createTextNode("We gathered " + (ds.length === 1 ? "an idea" : ds.length + " ideas") + " from things you\u2019ve shared. Want to add any to the map?"));
      box.appendChild(head);
      var row = h("div", "edit-btns"), show = h("button", "btn", "Show me"), no = h("button", "btn ghost", "Not now");
      show.type = no.type = "button";
      row.appendChild(show); row.appendChild(no); box.appendChild(row);
      no.addEventListener("click", function () { box.hidden = true; });
      show.addEventListener("click", function () { box.dataset.for = nm + ":open"; draftList(Nm, ds, box); });
    });
  }
  // a menu of every statement on the map, grouped by branch, plus the big questions at the center
  function placePicker(cur) {
    var sel = h("select", "draft-place");
    var c = h("option", null, "Big questions (center)"); c.value = "center"; sel.appendChild(c);
    Q.branches.forEach(function (b) {
      var g = h("optgroup"); g.label = b.title;
      var bo = h("option", null, "\u2605 " + b.title + " (new question for the whole branch)"); bo.value = "branch-" + b.id; g.appendChild(bo);
      b.questions.forEach(function (q) { var o = h("option", null, q.short || q.text); o.value = q.id; g.appendChild(o); });
      sel.appendChild(g);
    });
    sel.value = QTEXT[cur] || cur === "center" ? cur : "center";
    return sel;
  }
  /* What someone has done in their inbox so far (ticks, edits, places) survives
     leaving it to look around the map, until the page reloads. */
  var draftState = {}, picking = null;
  function dState(d) { return draftState[d.id] || (draftState[d.id] = { place: d.question_id, text: d.body, off: false }); }
  var pickBar = h("div", "qpick"); pickBar.hidden = true; host.appendChild(pickBar);
  // "Pick on the map": close the inbox, tap a statement, come back with it chosen
  function startPick(Nm, ds, d) {
    picking = { Nm: Nm, ds: ds, d: d };
    localStorage.setItem("qmap:name", Nm);
    pickBar.textContent = "";
    pickBar.appendChild(h("span", "eyebrow", "Pick a place"));
    pickBar.appendChild(h("b", null, "Tap the statement where this belongs:"));
    var t = dState(d).text; pickBar.appendChild(h("span", "note", "\u201c" + (t.length > 90 ? t.slice(0, 88) + "\u2026" : t) + "\u201d"));
    pickBar.appendChild(h("span", "note", "Zoom in and tap a branch to see its statements. Tap the center for the big questions."));
    var no = h("button", "btn ghost", "Cancel"); no.type = "button";
    no.addEventListener("click", function () { endPick(null); });
    pickBar.appendChild(no); pickBar.hidden = false;
    host.classList.add("picking");
    if (selected) closePanel();
  }
  function endPick(place) {
    var p = picking; picking = null; pickBar.hidden = true; host.classList.remove("picking");
    if (!p) return;
    if (place) dState(p.d).place = place;
    var back = byId["q:" + (place && place !== "center" ? place : p.d.question_id)] || byId["q:" + p.ds[0].question_id];
    pendingOpen = { Nm: p.Nm, ds: p.ds };
    if (back) { select(back); focusOn(back); }
    if (place) toast("Chosen. Your ideas are open again below.");
  }
  function pickTap(n) {
    if (n.kind === "q") { endPick(n.data.id); return true; }
    if (n.kind === "center") { endPick("center"); return true; }
    if (n.kind === "branch") { focusOn(n); goal.k = Math.max(goal.k, 2); toast("Now tap one of the statements in " + (n.short || n.label) + "."); return true; }
    toast("Pick one of Tamsin\u2019s statements, or the center.");
    return true;
  }
  function draftList(Nm, ds, box) {
    box.textContent = "";
    box.appendChild(h("p", "call-head", "Tick the ones you\u2019d like on the map. You can edit the wording and choose where each one goes. Nothing is posted until you tap Add, and anything you leave unticked stays saved for later."));
    var items = [], lastOrigin = null;
    ds.forEach(function (d) {
      var og = d.origin || CALL;
      if (og !== lastOrigin) { box.appendChild(h("p", "draft-group", "From " + og)); lastOrigin = og; }
      var q = QTEXT[d.question_id] || { text: d.question_id, short: d.question_id };
      var li = h("div", "draft"), top = h("label", "draft-top"), cb = h("input");
      var st = dState(d);
      cb.type = "checkbox"; cb.checked = !st.off;
      top.appendChild(cb);
      var lab = h("span", null, (d.kind === "question" ? "Follow-up on: " : "On: ") + q.text);
      top.appendChild(lab);
      if (d.stance && STANCE[d.stance]) top.appendChild(h("span", "chip " + d.stance, STANCE[d.stance].label));
      li.appendChild(top);
      var ta = h("textarea"); ta.value = st.text; ta.maxLength = 2000; ta.rows = 2;
      ta.addEventListener("input", function () { st.text = ta.value; });
      li.appendChild(ta);
      // where on the map it goes (defaults to where we guessed it fits)
      var wl = h("label", "draft-where"); wl.appendChild(h("span", null, "Goes on: "));
      var where = placePicker(st.place); wl.appendChild(where);
      var onMap = h("button", "more pickmap", "Pick on the map"); onMap.type = "button";
      onMap.addEventListener("click", function () { startPick(Nm, ds, d); });
      wl.appendChild(onMap); li.appendChild(wl);
      function relabel() { var q2 = QTEXT[where.value]; lab.textContent = (d.kind === "question" ? "Follow-up on: " : "On: ") + (q2 ? q2.text : "Big questions (center)"); }
      if (st.place !== d.question_id) relabel();
      where.addEventListener("change", function () { st.place = where.value; relabel(); });
      if (d.original) {
        var said = h("button", "more", "what you said"), orig = h("blockquote", "said");
        said.type = "button"; said.setAttribute("aria-expanded", "false");
        orig.textContent = "\u201c" + d.original + "\u201d" + (d.source === "chat" ? " (chat)" : d.source_at ? " (" + d.source_at + ")" : "");
        orig.hidden = true;
        said.addEventListener("click", function () { orig.hidden = !orig.hidden; said.setAttribute("aria-expanded", String(!orig.hidden)); });
        li.appendChild(said); li.appendChild(orig);
      }
      li.classList.toggle("off", !cb.checked);
      cb.addEventListener("change", function () { st.off = !cb.checked; li.classList.toggle("off", !cb.checked); });
      var it = { d: d, cb: cb, ta: ta, li: li, where: where };
      var hide = h("button", "more not-map", "Remove"); hide.type = "button";
      hide.addEventListener("click", function () { dismiss([it]); });
      li.appendChild(hide);
      items.push(it);
      box.appendChild(li);
    });
    var row = h("div", "edit-btns"), go = h("button", "btn", "Add to the map"), no = h("button", "btn ghost", "Not now"), msg = h("p", "msg", "");
    var none = h("button", "btn ghost", "None of these");
    go.type = no.type = none.type = "button";
    row.appendChild(go); row.appendChild(no); row.appendChild(none); box.appendChild(row); box.appendChild(msg);
    /* "Not for the map": hide drafts for good (they're kept, just not offered again) */
    function dismiss(list) {
      msg.className = "msg"; msg.textContent = "";
      store.dismissDrafts(Nm, list.map(function (it) { return String(it.d.id); })).then(function () {
        list.forEach(function (it) { it.li.remove(); items.splice(items.indexOf(it), 1); });
        ds = items.map(function (it) { return it.d; });
        if (!items.length) { pill.hidden = true; box.hidden = true; delete box.dataset.for; }
        else showPill(Nm, ds);
      }).catch(function (e) { msg.className = "msg err"; msg.textContent = e.message; });
    }
    none.addEventListener("click", function () { dismiss(items.slice()); });
    no.addEventListener("click", function () { box.hidden = true; delete box.dataset.for; });
    go.addEventListener("click", function () {
      var pick = items.filter(function (it) { return it.cb.checked && it.ta.value.trim(); });
      if (!pick.length) { msg.className = "msg err"; msg.textContent = "Tick at least one, or tap Not now."; return; }
      go.disabled = true; msg.className = "msg"; msg.textContent = "Adding\u2026";
      var added = [], chain = Promise.resolve();
      pick.forEach(function (it) {
        chain = chain.then(function () {
          return store.add({
            question_id: it.where.value, parent_id: null, kind: it.where.value === "center" || it.where.value.indexOf("branch-") === 0 ? "question" : it.d.kind, name: Nm,
            stance: it.d.kind === "answer" && it.where.value !== "center" && (QTEXT[it.where.value] || {}).stance ? it.d.stance : null, body: it.ta.value,
            draft_id: it.d.id, source: it.d.source, source_at: it.d.source_at, origin: it.d.origin
          }).then(function (row) { added.push(row); }, function () {});
        });
      });
      chain.then(function () {
        localStorage.setItem("qmap:name", Nm);
        localStorage.setItem(seenKey(Nm), "1");
        // anything left unticked stays saved for later, behind the "Ideas for you" pill
        var rest = items.filter(function (it) { return pick.indexOf(it) < 0; }).map(function (it) { return it.d; });
        if (rest.length) showPill(Nm, rest); else pill.hidden = true;
        ingest(added, true);
        render();
        var m = inner.querySelector(".callbox");
        if (m) { m.hidden = false; m.textContent = ""; m.appendChild(h("p", "msg ok", added.length === pick.length ? "Added " + added.length + " to the map. Thank you!" + (rest.length ? (rest.length === 1 ? " The other one is" : " The other " + rest.length + " are") + " saved for later under \u201cIdeas for you\u201d." : "") : "Added " + added.length + " of " + pick.length + ". Some couldn\u2019t be saved, please try again later.")); }
      });
    });
  }

  /* Inline editor for your own reply (answer or follow-up question). */
  function editor(r, stanceOK, done) {
    var isQ = r.kind === "question", chosen = r.stance || null;
    var form = h("form", "qform editing"), stBox = h("div", "stances"), sb = [];
    if (!isQ && stanceOK) {
      Object.keys(STANCE).forEach(function (k) {
        var bt = h("button", null, STANCE[k].label);
        bt.type = "button"; bt.dataset.s = k; bt.setAttribute("aria-pressed", String(k === chosen));
        bt.addEventListener("click", function () {
          chosen = chosen === k ? null : k;
          sb.forEach(function (x) { x.setAttribute("aria-pressed", String(x.dataset.s === chosen)); });
        });
        sb.push(bt); stBox.appendChild(bt);
      });
      form.appendChild(stBox);
    }
    var text = h("textarea"); text.value = r.body || ""; text.maxLength = 2000;
    text.placeholder = isQ ? "Your question\u2026" : "Your answer\u2026";
    var row = h("div", "edit-btns"), save = h("button", "btn", "Save"), cancel = h("button", "btn ghost", "Cancel");
    save.type = "submit"; cancel.type = "button";
    row.appendChild(save); row.appendChild(cancel);
    var msg = h("p", "msg", "");
    form.appendChild(text); form.appendChild(row); form.appendChild(msg);
    cancel.addEventListener("click", function () { done(); });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var body = text.value.trim();
      if (isQ && !body) { msg.className = "msg err"; msg.textContent = "Your question can\u2019t be empty."; return; }
      if (!isQ && !body && !chosen) { msg.className = "msg err"; msg.textContent = stanceOK ? "Pick agree, disagree or it depends, or write a few words." : "Write a few words first."; return; }
      save.disabled = true; msg.className = "msg"; msg.textContent = "Saving\u2026";
      store.edit(r.id, { body: body, stance: isQ ? null : chosen }).then(function (u) {
        update(u);
        done();
      }).catch(function (err) {
        msg.className = "msg err"; msg.textContent = err.message + ". Please try again.";
        save.disabled = false;
      });
    });
    return form;
  }

  function replyForm(n, root, stanceOK) {
    var bigQ = n.kind === "center" || n.kind === "branch", atBranch = n.kind === "branch";
    var mode = bigQ ? "question" : "answer", chosen = null;
    var form = h("form", "qform");
    var modes = h("div", "modes"), stBox = h("div", "stances");
    var name = h("input"), text = h("textarea"), btn = h("button", "btn", "Add your answer");
    var mA = h("button", null, "Answer"), mQ = h("button", null, "Ask a follow-up");
    [mA, mQ].forEach(function (b, i) {
      b.type = "button"; b.setAttribute("aria-pressed", String(i === 0));
      b.addEventListener("click", function () {
        mode = i ? "question" : "answer";
        mA.setAttribute("aria-pressed", String(!i)); mQ.setAttribute("aria-pressed", String(!!i));
        stBox.hidden = !stanceOK || !!i;
        if (geoPick) geoPick.hidden = !!i;
        text.placeholder = i ? "Your question\u2026" : stanceOK ? "Say why\u2026" : "Your answer\u2026";
        btn.textContent = i ? "Add your question" : "Add your answer";
      });
    });
    // follow-up first: people tend to answer anyway, so the question option gets the front seat
    modes.appendChild(mQ); modes.appendChild(mA);
    if (!bigQ) form.appendChild(modes);
    if (!bigQ && MAPFLIP && flipOf(n)) form.appendChild(h("p", "onflipnote", "\u21c4 You\u2019re answering the flip, not the original."));
    var sb = [];
    Object.keys(STANCE).forEach(function (k) {
      var bt = h("button", null, STANCE[k].label);
      bt.type = "button"; bt.dataset.s = k; bt.setAttribute("aria-pressed", "false");
      bt.addEventListener("click", function () {
        chosen = chosen === k ? null : k;
        sb.forEach(function (x) { x.setAttribute("aria-pressed", String(x.dataset.s === chosen)); });
      });
      sb.push(bt); stBox.appendChild(bt);
    });
    stBox.hidden = !stanceOK;
    form.appendChild(stBox);
    name.placeholder = "Your nickname"; name.maxLength = 40; name.autocomplete = "given-name";
    name.value = localStorage.getItem("qmap:name") || "";
    text.placeholder = atBranch ? "Your question for " + n.data.title + "\u2026" : bigQ ? "Your big question\u2026" : stanceOK ? "Say why\u2026" : "Your answer\u2026"; text.maxLength = bigQ ? 300 : 2000;
    if (bigQ) btn.textContent = atBranch ? "Add your question" : "Ask your big question";
    btn.type = "submit";
    var msg = h("p", "msg", store.shared ? "" : "Preview mode: replies are saved in this browser only.");
    var geoPick = GEO.on && stanceOK ? GEO.picker() : null;
    form.appendChild(name); form.appendChild(text);
    if (geoPick) form.appendChild(geoPick);
    form.appendChild(btn); form.appendChild(msg);

    // People who were on the call get offered what they said there.
    form.callBox = h("div", "callbox");
    var nameTimer = null;
    name.addEventListener("input", function () {
      clearTimeout(nameTimer);
      nameTimer = setTimeout(function () { offerDrafts(name.value, form.callBox); }, 700);
    });
    if (pendingOpen && !name.value.trim()) name.value = pendingOpen.Nm;
    if (name.value) offerDrafts(name.value, form.callBox);

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var body = text.value.trim();
      if (!name.value.trim()) { msg.className = "msg err"; msg.textContent = "Please add your first name."; name.focus(); return; }
      if (mode === "question" && !body) { msg.className = "msg err"; msg.textContent = "Type your question first."; text.focus(); return; }
      if (mode === "answer" && !body && !chosen && !(geoPick && geoPick.get())) { msg.className = "msg err"; msg.textContent = stanceOK ? "Pick agree, disagree or it depends, or write a few words." : "Write a few words first."; text.focus(); return; }
      btn.disabled = true; msg.className = "msg"; msg.textContent = "Saving\u2026";
      localStorage.setItem("qmap:name", name.value.trim());
      store.add({
        question_id: qidOf(root), parent_id: n.kind === "q" || bigQ ? null : n.data.id, kind: mode,
        name: name.value, stance: mode === "answer" ? chosen : null, body: body,
        geometry: mode === "answer" && geoPick ? geoPick.get() : null,
        flip: mode === "answer" && MAPFLIP && flipOf(n) ? { side: "flip", t: flipOf(n).t.slice(0, 300) } : null
      }).then(function (row) {
        ingest([row], true);
        render(row.id);
        var m = inner.querySelector(".qform .msg");
        if (m) { m.className = "msg ok"; m.textContent = mode === "question" ? "Your question is now its own node. Others can answer it." : "Thanks! Your answer is on the map."; }
        if (mode === "answer" && !bigQ) deeper(row, root);
      }).catch(function (err) {
        msg.className = "msg err"; msg.textContent = err.message + ". Please try again.";
        btn.disabled = false;
      });
    });
    return form;
  }

  /* After an answer: one light, optional nudge deeper (Tamsin's follow-ups),
     plus a nearby question to wander to next. Skipping costs nothing. */
  var NUDGES = ["Under what conditions would that be true?", "What might change your answer?", "When have you seen the opposite?"];
  function deeper(row, root) {
    var f = inner.querySelector(".qform"); if (!f) return;
    var box = h("div", "deeper");
    var ask = (root.data && root.data.follow) ? root.data.follow.split("?")[0] + "?" : NUDGES[Math.floor(Math.random() * NUDGES.length)];
    box.appendChild(h("span", "sub-eyebrow", "Go one step deeper? (optional)"));
    box.appendChild(h("p", "deeper-q", ask));
    var ta = h("textarea"); ta.rows = 2; ta.maxLength = 1000; ta.placeholder = "A few words is plenty";
    var row2 = h("div", "edit-btns"), add = h("button", "btn", "Add"), skip = h("button", "btn ghost", "Skip");
    add.type = skip.type = "button";
    row2.appendChild(add); row2.appendChild(skip);
    box.appendChild(ta); box.appendChild(row2);
    var sib = root.branch ? root.branch.questions.map(function (q) { return byId["q:" + q.id]; }).filter(function (x) { return x && x !== root; }) : [];
    if (sib.length) {
      var nx = sib[Math.floor(Math.random() * sib.length)];
      var go = h("button", "inline next-q", "Next nearby: " + (nx.data.text)); go.type = "button";
      go.addEventListener("click", function () { select(nx, true); });
      box.appendChild(go);
    }
    skip.addEventListener("click", function () { ta.parentNode && (ta.hidden = true, row2.hidden = true, box.querySelector(".deeper-q").hidden = true, box.querySelector(".sub-eyebrow").hidden = true); });
    add.addEventListener("click", function () {
      var t = ta.value.trim(); if (!t) { ta.focus(); return; }
      add.disabled = true;
      store.add({ question_id: qidOf(root), parent_id: row.id, kind: "answer", name: row.name, stance: null, body: ask + " " + t })
        .then(function (r2) { ingest([r2], true); render(row.id); })
        .catch(function () { add.disabled = false; });
    });
    f.parentNode.insertBefore(box, f.nextSibling);
  }

  /* ---------- the Flip (Tamsin, Dec 21) ----------
     Our assumptions shape the conditions we create, and those conditions grow
     behaviors that seem to prove the assumption. A player can flip a statement:
     rewrite it from the other side, then say what conditions the flipped
     assumption might create and what possibilities it might open. A flipped node
     turns gold for everyone, so the network slowly transforms as people explore. */
  var FLIPS = {};
  nodes.forEach(function (n) { if (n.kind === "q") FLIPS[n.id] = []; });
  function flipScale(n, t) {
    if (!n.flipAt) return "";
    var p = (t - n.flipAt) / 900;
    if (p >= 1) { n.flipAt = 0; return ""; }
    if (p >= .5 && !n.g.classList.contains("flipped")) n.g.classList.add("flipped");
    return " scale(" + Math.max(.04, Math.abs(Math.cos(p * Math.PI))).toFixed(2) + " 1)";
  }
  function markFlipped(n, animate) {
    if (n.g.classList.contains("flipped")) return;
    if (animate && !reduce) n.flipAt = performance.now(); else n.g.classList.add("flipped");
  }

  /* ---------- every flip, written out (Chipper, Dec 27) ----------
     To flip the map, every statement needs its opposite said plainly. Claude (AI)
     wrote a first draft of each one (flips.js); anyone in the class can rewrite a
     flip, and the newest rewrite is the one everyone sees. Rewrites are saved as
     kind "flip" rows on the statement (or on the class question, via parent_id).
     "Flip the map" swaps every statement on the map for its flip. Stances taken
     there are saved with flip.side = "flip", so they never count as votes on the
     original statement. */
  var QF = (window.QFLIPS && window.QFLIPS.items) || {}, QF_BY = (window.QFLIPS && window.QFLIPS.by) || "Claude (AI)";
  var MAPFLIP = false; try { MAPFLIP = localStorage.getItem("qmap:mapflip") === "1"; } catch (e) {}
  function flipKey(r) { return r.parent_id ? "r:" + r.parent_id : "q:" + r.question_id; }
  function byTime(a, b) { return (a.created_at || "") < (b.created_at || "") ? -1 : 1; }
  function onFlipSide(r) { return !!(r && r.flip && r.flip.side === "flip"); }
  function flippable(n) { return !!n && (n.kind === "q" || (n.kind === "fq" && !n.isFlip)); }
  function draftOf(n) { return flippable(n) ? QF[n.kind === "q" ? n.data.id : n.id] || null : null; }
  function flipOf(n) {
    if (!flippable(n)) return null;
    var rows = (FLIPS[n.id] || []).slice().sort(byTime), last = rows[rows.length - 1], d = draftOf(n);
    if (last) return { t: last.body, s: soft(clip(last.body, 30)), by: last.name, at: last.created_at, rows: rows, d: d };
    if (d) return { t: d.t, s: d.s, by: QF_BY, draft: true, why: d.why, rows: rows, d: d };
    return null;
  }
  function flipLabel(n) {
    if (!n || !n.lbl || !flippable(n)) return;
    var f = MAPFLIP ? flipOf(n) : null, txt = f ? f.s : (n.short || n.label);
    if (n.lbl.textContent !== txt) { n.lbl.textContent = txt; n.lw = null; }
    n.g.classList.toggle("showflip", !!f);
    n.g.setAttribute("aria-label", f ? "Flipped: " + f.t : n.label);
  }
  // the flip, right under a statement's heading, with a way to rewrite it
  function flipLine(n) {
    if (!flippable(n)) return null;
    var f = flipOf(n), d = draftOf(n), box = h("div", "flipline" + (f ? "" : " none"));
    if (!(MAPFLIP && f)) {   // on the flipped map the flip is already the heading
      box.appendChild(h("span", "sub-eyebrow", "\u21c4 The flip"));
      box.appendChild(f ? h("p", "flipped-st", f.t) : h("p", "flip-none", "No flip yet. How would you say this from the other side?"));
    }
    if (f) {
      box.appendChild(h("p", "flipby", f.draft ? "First draft by " + f.by + ". It\u2019s the class\u2019s to rewrite." : "Rewritten by " + f.by + ", " + ago(f.at) + "."));
      if (f.draft && f.why) box.appendChild(h("p", "flipwhy", f.why));
    }
    var row = h("div", "fliprow"), rw = h("button", "fliprw", f ? "\u270e Rewrite the flip" : "\u270e Write the flip"); rw.type = "button";
    row.appendChild(rw);
    var total = (f ? f.rows.length : 0) + (d ? 1 : 0), vlist = null;
    if (f && f.rows.length) {
      var vb = h("button", "inline flipvers", "Every version (" + total + ")"); vb.type = "button";
      vlist = h("ul", "flips"); vlist.hidden = true;
      f.rows.slice().reverse().forEach(function (r, i) {
        var li = h("li"), who = h("p", "who");
        who.appendChild(h("b", null, r.name));
        if (!i) who.appendChild(h("span", "chip flip", "showing now"));
        who.appendChild(h("span", null, ago(r.created_at)));
        li.appendChild(who); li.appendChild(h("p", "flipped-st", r.body));
        if (r.flip && r.flip.conditions) { var c = h("p"); c.appendChild(h("b", null, "Conditions: ")); c.appendChild(document.createTextNode(r.flip.conditions)); li.appendChild(c); }
        if (r.flip && r.flip.possibilities) { var pp = h("p"); pp.appendChild(h("b", null, "Possibilities: ")); pp.appendChild(document.createTextNode(r.flip.possibilities)); li.appendChild(pp); }
        vlist.appendChild(li);
      });
      if (d) {
        var dl = h("li", "draftv"), dw = h("p", "who");
        dw.appendChild(h("b", null, QF_BY)); dw.appendChild(h("span", null, "first draft"));
        dl.appendChild(dw); dl.appendChild(h("p", "flipped-st", d.t)); if (d.why) dl.appendChild(h("p", "flipwhy", d.why));
        vlist.appendChild(dl);
      }
      vb.addEventListener("click", function () { vlist.hidden = !vlist.hidden; vb.setAttribute("aria-expanded", String(!vlist.hidden)); });
      row.appendChild(vb);
    }
    box.appendChild(row);
    if (vlist) box.appendChild(vlist);
    var form = h("form", "flipform rewrite"); form.hidden = true;
    form.appendChild(h("p", "flip-hint", "Say it as the opposite assumption, plainly enough that someone could agree or disagree with it. Yours becomes the flip everyone sees, and earlier versions stay listed."));
    var ta = h("textarea"); ta.rows = 3; ta.maxLength = 300; ta.value = f ? f.t : ""; ta.setAttribute("aria-label", "The flipped statement");
    var nm = h("input"); nm.maxLength = 40; nm.placeholder = "Your nickname"; nm.value = localStorage.getItem("qmap:name") || "";
    var btns = h("div", "edit-btns"), go = h("button", "btn", "\u21c4 Save my version"), no = h("button", "btn ghost", "Cancel");
    go.type = "submit"; no.type = "button"; btns.appendChild(go); btns.appendChild(no);
    var msg = h("p", "msg", "");
    [ta, nm, btns, msg].forEach(function (x) { form.appendChild(x); });
    box.appendChild(form);
    rw.addEventListener("click", function () {
      form.hidden = false; rw.hidden = true; ta.focus();
      try { ta.setSelectionRange(ta.value.length, ta.value.length); } catch (e) {}
      if (form.scrollIntoView) form.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
    no.addEventListener("click", function () { form.hidden = true; rw.hidden = false; msg.textContent = ""; });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var t = ta.value.trim().replace(/\s+/g, " ");
      if (!t) { msg.className = "msg err"; msg.textContent = "Write the flipped statement first."; ta.focus(); return; }
      if (f && t === f.t.trim()) { msg.className = "msg err"; msg.textContent = "Change a word or two first, or Cancel to keep it as it is."; ta.focus(); return; }
      if (!nm.value.trim()) { msg.className = "msg err"; msg.textContent = "Please add your nickname."; nm.focus(); return; }
      go.disabled = true; msg.className = "msg"; msg.textContent = "Saving\u2026";
      localStorage.setItem("qmap:name", nm.value.trim());
      var root = n.kind === "q" ? n : n.root, fl = { rewrite: f ? (f.draft ? "draft" : "rewrite") : "new" };
      if (root && root.data && root.data.lens) fl.lens = root.data.lens;
      store.add({ question_id: n.kind === "q" ? n.data.id : n.data.question_id, parent_id: n.kind === "q" ? null : n.data.id,
        kind: "flip", name: nm.value, stance: null, body: t, flip: fl })
        .then(function (row) { ingest([row], true); render(); var m = inner.querySelector(".flipline .flipby"); if (m) m.classList.add("new"); })
        .catch(function (err) { msg.className = "msg err"; msg.textContent = err.message + ". Please try again."; go.disabled = false; });
    });
    return box;
  }
  /* ---------- flipped realms ----------
     Chipper's idea: flipping one of Tamsin's statements opens a portal right
     there on the map. A dark cloud gathers around the statement and the flips
     grow out the other way, as nodes anyone inside can reply to and build on.
     You step in by adding a flip of your own; then you see everything in there.
     "Flip back" folds that realm away again for you. Nothing is deleted. */
  var REALMS = {}; try { REALMS = JSON.parse(localStorage.getItem("qmap:realms") || "{}"); } catch (e) {}
  function saveRealms() { try { localStorage.setItem("qmap:realms", JSON.stringify(REALMS)); } catch (e) {} }
  function realmKey(n) { return n && n.id; }
  function unlocked(q) {
    return !!hostPass || (FLIPS[q.id] || []).some(function (f) { return store.canEdit(f.id); });
  }
  function realmOn(q) { return !!REALMS[realmKey(q)] && unlocked(q); }
  function addFlipNode(q, r, fresh) {
    if (byId["r:" + r.id] || !q.parent) return;
    var i = q.flipKids = (q.flipKids || 0) + 1; i -= 1;
    var out = Math.atan2(q.y0 - q.parent.y0, q.x0 - q.parent.x0);
    var ring = Math.floor(i / 6), slot = i % 6;
    // past the answers, further out along the statement's own direction: a realm beyond
    var ang = out + (slot % 2 ? 1 : -1) * (rad(12) + Math.floor(slot / 2) * rad(22) + ring * rad(9));
    var rr = 175 + ring * 34;
    var n = addNode({
      id: "r:" + r.id, kind: "fq", x0: q.x0 + Math.cos(ang) * rr, y0: q.y0 + Math.sin(ang) * rr, r: 7.5, fresh: fresh,
      color: "#d9a43a", label: "Flipped by " + r.name + ": " + r.body, short: soft(clip(r.body, 30)),
      data: r, parent: q, root: q, isFlip: true, realm: q
    });
    n.g.classList.add("flipnode");
    var e = addEdge(q, n); e.realm = q; e.p.classList.add("flipedge");
    bornAnt(e, q, r, fresh); upChain(q, r, fresh);
  }
  function cloudFor(q) {
    if (q.cloud) return q.cloud;
    q.cloud = el("circle", { "class": "realmcloud", r: 230, fill: "url(#realmfog)" });
    var out = Math.atan2(q.y0 - q.parent.y0, q.x0 - q.parent.x0);
    q.cdx = Math.cos(out) * 120; q.cdy = Math.sin(out) * 120;
    gRealm.appendChild(q.cloud);
    return q.cloud;
  }
  function applyRealms() {
    var open = {};
    nodes.forEach(function (n) { if (n.kind === "q" && (FLIPS[n.id] || []).length && realmOn(n)) open[n.id] = n; });
    nodes.forEach(function (n) {
      if (n.realm) { var show = !!open[n.realm.id]; n.hidden = !show; n.g.style.display = show ? "" : "none"; }
      var q = n.kind === "q" ? n : n.realm || n.root;
      n.g.classList.toggle("inrealm", !!(q && open[q.id]));
    });
    edges.forEach(function (e) {
      if (!e.realm) return;
      var show = !!open[e.realm.id];
      e.p.style.display = show ? "" : "none";
      e.beads.forEach(function (bd) { bd.c.style.display = show ? "" : "none"; });
    });
    nodes.forEach(function (n) {
      if (n.kind !== "q") return;
      if (open[n.id]) cloudFor(n).style.display = "";
      else if (n.cloud) n.cloud.style.display = "none";
    });
  }
  function enterRealm(q, on) {
    REALMS[realmKey(q)] = !!on; saveRealms(); applyRealms();
    if (selected) render();
  }
  function realmControls(q) {
    var fl = FLIPS[q.id] || [];
    var box = h("div", "realmbox");
    if (unlocked(q)) {
      var on = realmOn(q);
      var b = h("button", "realmbtn" + (on ? " on" : ""), on ? "\u25d1 Flip back to the original realm" : "\u25d0 Step into the flipped realm"); b.type = "button";
      b.addEventListener("click", function () { enterRealm(q, !on); });
      box.appendChild(b);
      box.appendChild(h("p", "realm-hint", on
        ? fl.length + " flip" + (fl.length === 1 ? "" : "s") + " grow out the other way, in the dark cloud. Tap one to reply and build on it."
        : "The flips here are folded away for you. Step back in anytime."));
    } else if (fl.length) {
      box.appendChild(h("p", "realm-hint locked", "\u25d0 A flipped realm is growing here (" + fl.length + " flip" + (fl.length === 1 ? "" : "s") + "). Add your own flip below to step in and see it."));
    } else return null;
    return box;
  }
  function flipThreadHead(n) {
    var r = n.data, f = r.flip || {};
    var who = h("p", "who");
    who.appendChild(h("b", null, r.name));
    who.appendChild(h("span", "chip flipchip", "\u21c4 flipped" + (f.to ? " to " + f.to : "")));
    who.appendChild(h("span", null, ago(r.created_at)));
    inner.appendChild(who);
    inner.appendChild(h("h2", "ans-body flipped-st", r.body));
    var on = h("p", "asked");
    on.appendChild(document.createTextNode("Flip of "));
    var up = h("button", "inline", n.realm.data.text); up.type = "button";
    up.addEventListener("click", function () { select(n.realm, true); });
    on.appendChild(up); inner.appendChild(on);
    if (f.conditions) { var c = h("p", "flip-more"); c.appendChild(h("b", null, "Conditions it could create: ")); c.appendChild(document.createTextNode(f.conditions)); inner.appendChild(c); }
    if (f.possibilities) { var p = h("p", "flip-more"); p.appendChild(h("b", null, "Possibilities it could open: ")); p.appendChild(document.createTextNode(f.possibilities)); inner.appendChild(p); }
  }

  function flipSection(n) {
    var q = n.data, L = q.lens && Q.lenses && Q.lenses[q.lens];
    if (!L) return null;
    var box = h("div", "flipbox"), mine = FLIPS[n.id] || [];
    if (netFlipped().indexOf(q.lens) >= 0) {
      var ln = h("p", "lensnote");
      ln.appendChild(h("b", null, "Seen through " + L.flip + ": "));
      ln.appendChild(document.createTextNode(L.flipGist + ". You flipped " + L.name + " in the network."));
      box.appendChild(ln);
    }
    var open = h("button", "flipbtn", "\u21c4 Why flip it? Tamsin\u2019s lens"); open.type = "button";
    var hint = h("p", "flip-hint", "The belief this statement may lean on, and the living alternative it turns into.");
    var body = h("div", "flip-body"); body.hidden = true;
    var rc = realmControls(n); if (rc) box.appendChild(rc);
    box.appendChild(open); box.appendChild(hint); box.appendChild(body);
    open.addEventListener("click", function () {
      body.hidden = !body.hidden; hint.hidden = !body.hidden;
      if (!body.hidden && !body.childNodes.length) build();
      if (!body.hidden && body.scrollIntoView) body.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
    function build() {
      body.appendChild(h("span", "sub-eyebrow", "The Flip"));
      // the loop that keeps an assumption alive
      var loop = h("div", "flip-loop");
      ["What we assume", "the conditions we create", "the behaviors they grow"].forEach(function (t, i) {
        if (i) loop.appendChild(h("span", "arr", "\u2192"));
        loop.appendChild(h("span", "step", t));
      });
      loop.appendChild(h("span", "arr back", "\u21ba \u2026which seem to prove what we assumed"));
      body.appendChild(loop);
      // Tamsin gave one example of the loop, and it is about Human Flaw. Show it only
      // where it fits; other beliefs get her own examples if she sends them (Q.lenses[x].example).
      var exText = L.example || (q.lens === "human-flaw" ? Q.flipExample : null);
      if (exText) { var ex = h("p", "flip-ex"); ex.appendChild(h("b", null, "Tamsin\u2019s example: ")); ex.appendChild(document.createTextNode("\u201c" + exText + "\u201d")); body.appendChild(ex); }
      // the card that turns over
      var card = h("div", "flip-card");
      var front = h("div", "face front"), back = h("div", "face back");
      front.appendChild(h("small", null, "This statement may lean on"));
      front.appendChild(h("b", null, L.name));
      front.appendChild(h("span", null, L.gist));
      back.appendChild(h("small", null, "Flip it to"));
      back.appendChild(h("b", null, L.flip));
      back.appendChild(h("span", null, L.flipGist));
      card.appendChild(front); card.appendChild(back);
      var turn = h("button", "flipturn", "Turn it over"); turn.type = "button";
      turn.addEventListener("click", function () { card.classList.toggle("over"); turn.textContent = card.classList.contains("over") ? "Turn it back" : "Turn it over"; });
      body.appendChild(card); body.appendChild(turn);
      body.appendChild(h("p", "flip-ask", L.ask));
      var nl = h("button", "netlink", "See the whole network flip \u2192"); nl.type = "button";
      nl.addEventListener("click", function () { openNet(); });
      body.appendChild(nl);
      // writing the flip itself now lives right under the statement (flipLine)
      body.appendChild(h("p", "flip-hint", "To rewrite this statement\u2019s flip, use \u270e Rewrite the flip near the top."));
    }
    return box;
  }

  /* ---------- list view ---------- */
  var listInner = document.getElementById("qlistInner");
  function buildList() {
    listInner.textContent = "";
    listInner.appendChild(h("span", "eyebrow", "Teeming Together"));
    listInner.appendChild(h("h2", null, Q.center.title));
    listInner.appendChild(h("p", null, Q.center.intro));
    listInner.appendChild(h("p", "credit", CREDIT));
    Q.branches.forEach(function (b) {
      var h3 = h("h3", null, b.title); h3.style.setProperty("--c", b.color);
      listInner.appendChild(h3);
      b.questions.forEach(function (q) {
        var c = h("button", "card", q.text), k = countAll("q:" + q.id);
        c.type = "button"; c.style.setProperty("--c", b.color);
        var fq0 = flipOf(byId["q:" + q.id]); if (fq0) c.appendChild(h("span", "listflip", "\u21c4 " + fq0.t));
        c.appendChild(h("small", null, k ? k + (k === 1 ? " reply" : " replies") : "No replies yet"));
        c.addEventListener("click", function () { toggleList(false); select(byId["q:" + q.id]); });
        listInner.appendChild(c);
      });
    });
  }
  var btnList = document.getElementById("btnList");
  function toggleList(on) {
    if (on) { closePanel(); buildList(); }
    list.classList.toggle("open", on);
    document.getElementById("qmap").classList.toggle("listing", on); // keeps the Map view button above the list
    btnList.innerHTML = on ? "<svg class=\"ic\" viewBox=\"0 0 16 16\" aria-hidden=\"true\"><path d=\"M2 4l4-1.5 4 1.5 4-1.5v9.5l-4 1.5-4-1.5-4 1.5z\"/><path d=\"M6 2.5v9.5M10 4v9.5\"/></svg><span class=\"long\">Map view</span><span class=\"short\">Map</span>" : "<svg class=\"ic\" viewBox=\"0 0 16 16\" aria-hidden=\"true\"><path d=\"M3 4.5h10M3 8h10M3 11.5h10\"/></svg><span class=\"long\">List view</span><span class=\"short\">List</span>";
  }
  btnList.addEventListener("click", function () { toggleList(!list.classList.contains("open")); });

  /* ---------- search ----------
     Chipper's idea: a Search button that finds questions by their words.
     On the map, matching questions glow and the rest fade, with a short list of
     matches to tap. In list view, the list itself narrows to the matches. */
  var btnSearch = document.getElementById("btnSearch");
  var sBox = h("div", "qsearch"); sBox.hidden = true;
  sBox.setAttribute("role", "search");
  var sIn = h("input"); sIn.type = "search"; sIn.placeholder = "Search the questions\u2026";
  sIn.setAttribute("aria-label", "Search the questions"); sIn.autocomplete = "off"; sIn.spellcheck = false;
  var sClose = h("button", "x", "\u00d7"); sClose.type = "button"; sClose.setAttribute("aria-label", "Close search");
  var sRes = h("ul", "qsres"); sRes.setAttribute("aria-label", "Matching questions");
  var sNote = h("p", "qsnote");
  sBox.append(sIn, sClose, sNote, sRes);
  (document.querySelector(".qhead") || host).appendChild(sBox); // sits right under the toolbar

  function fold(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\u2018\u2019\u201c\u201d"']/g, ""); }
  function words(q) { return fold(q).split(/\s+/).filter(Boolean); }
  function fits(text, ws) { var t = fold(text); return ws.every(function (w) { return t.indexOf(w) >= 0; }); }
  function nodeText(n) { return n.kind === "q" ? n.data.text : n.kind === "fq" ? n.data.body : n.label; }
  function searchable(n) { return (n.kind === "q" || n.kind === "fq" || n.kind === "branch") && !n.hidden; }
  function matches(ws) {
    var rank = { q: 0, fq: 1, branch: 2 };
    return nodes.filter(function (n) { return searchable(n) && (fits(nodeText(n), ws) || fits(n.short, ws)); })
      .sort(function (a, b) { return rank[a.kind] - rank[b.kind]; });
  }
  function clearMarks() {
    host.classList.remove("searching");
    nodes.forEach(function (n) { if (n.g) n.g.classList.remove("hit", "dim"); });
  }
  function markMap(found) {
    var hit = {}; found.forEach(function (n) { hit[n.id] = 1; });
    host.classList.add("searching");
    nodes.forEach(function (n) { if (!n.g) return; n.g.classList.toggle("hit", !!hit[n.id]); n.g.classList.toggle("dim", !hit[n.id] && n.kind !== "center"); });
  }
  function filterList(ws) {
    var old = listInner.querySelector(".qsextra"); if (old) old.remove();
    var shown = 0, head = null, headCount = 0;
    function closeHead() { if (head) head.hidden = ws.length > 0 && !headCount; }
    Array.prototype.forEach.call(listInner.children, function (c) {
      if (c.tagName === "H3") { closeHead(); head = c; headCount = 0; return; }
      if (!c.classList.contains("card")) return;
      var ok = !ws.length || fits(c.firstChild.textContent, ws);
      c.hidden = !ok; if (ok) { shown++; headCount++; }
    });
    closeHead();
    if (!ws.length) return "";
    var extra = matches(ws).filter(function (n) { return n.kind === "fq"; });
    if (extra.length) {
      var box = h("div", "qsextra"), h3 = h("h3", null, "follow-up questions");
      box.appendChild(h3);
      extra.forEach(function (n) {
        var c = h("button", "card", nodeText(n)); c.type = "button"; c.style.setProperty("--c", n.color);
        c.addEventListener("click", function () { closeSearch(); toggleList(false); select(n); });
        box.appendChild(c);
      });
      listInner.appendChild(box); shown += extra.length;
    }
    return shown ? shown + (shown === 1 ? " match" : " matches") : "No questions match. Try fewer or different words.";
  }
  function runSearch() {
    var ws = words(sIn.value);
    sRes.textContent = "";
    if (list.classList.contains("open")) {
      clearMarks();
      sNote.textContent = filterList(ws);
      return;
    }
    if (!ws.length) { clearMarks(); sNote.textContent = ""; return; }
    var found = matches(ws);
    markMap(found);
    sNote.textContent = found.length ? (found.length === 1 ? "1 match. Tap it to open." : found.length + " matches. Tap one to open.") : "No questions match. Try fewer or different words.";
    found.slice(0, 8).forEach(function (n) {
      var li = h("li"), b = h("button", null, nodeText(n));
      b.type = "button"; b.style.setProperty("--c", n.color);
      if (n.kind === "branch") b.appendChild(h("small", null, "a part of the map"));
      else if (n.kind === "fq") b.appendChild(h("small", null, "follow-up question"));
      b.addEventListener("click", function () { closeSearch(); select(n); });
      li.appendChild(b); sRes.appendChild(li);
    });
    if (found.length > 8) sRes.appendChild(h("li", "more", "and " + (found.length - 8) + " more glowing on the map"));
  }
  function openSearch() {
    if (selected) closePanel();
    sBox.hidden = false; host.classList.add("searchopen");
    btnSearch.setAttribute("aria-expanded", "true");
    sIn.focus(); runSearch();
  }
  function closeSearch() {
    sBox.hidden = true; host.classList.remove("searchopen");
    btnSearch.setAttribute("aria-expanded", "false");
    sIn.value = ""; sRes.textContent = ""; sNote.textContent = "";
    clearMarks(); filterList([]);
  }
  btnSearch.addEventListener("click", function () { if (sBox.hidden) openSearch(); else closeSearch(); });
  sClose.addEventListener("click", closeSearch);
  sIn.addEventListener("input", runSearch);
  sIn.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeSearch(); }
    else if (e.key === "Enter") { e.preventDefault(); var b = sRes.querySelector("button"); if (b) b.click(); }
  });
  // switching between map and list keeps the search going in the new view
  btnList.addEventListener("click", function () { if (!sBox.hidden) runSearch(); });


  /* ---------- connect the nodes ----------
     Idea from Chipper and a class member: in Connect mode the map holds still, and you
     drag from one node to another (or tap one, then the other) to lay a new
     ant trail between them, with a note on why they belong together. Every
     person who draws the same trail makes it wider and busier, like a real
     ant trail that gets stronger the more it is walked. */
  var TRAIL = "#8a6a3c";
  var linkRows = [], linkSeen = {}, linkEdges = {};
  var gLink = el("g"); world.insertBefore(gLink, gBeads);
  var temp = el("path", { "class": "linkdraw", fill: "none", stroke: TRAIL, "stroke-width": 2.5, "stroke-dasharray": "2 7", "stroke-linecap": "round", opacity: "0" });
  gLink.appendChild(temp);
  function nodeAt(t) { while (t && t !== svg && !t.__node) t = t.parentNode; return t && t.__node ? t.__node : null; }
  function pairKey(a, b) { return a < b ? a + "|" + b : b + "|" + a; }
  function nodeName(n) {
    if (n.kind === "branch") return n.data.title;
    if (n.kind === "q") return n.short || n.label;
    if (n.kind === "fq") return clip(n.data.body, 40);
    return n.data.name + "\u2019s answer";
  }
  function addLinkRow(r) {
    if (linkSeen[r.id]) return false;
    var A = byId[r.a], B = byId[r.b];
    if (!A || !B) return false;
    linkSeen[r.id] = true; linkRows.push(r);
    var k = pairKey(r.a, r.b), e = linkEdges[k];
    if (!e) {
      var p = el("path", { "class": "linkedge", fill: "none", stroke: TRAIL, "stroke-linecap": "round", "stroke-dasharray": "1 6", opacity: ".55" });
      gEdges.appendChild(p);
      e = { a: A, b: B, p: p, bend: (Math.random() < .5 ? -1 : 1) * (.18 + Math.random() * .12), beads: [], link: true, rows: [] };
      edges.push(e); linkEdges[k] = e;
    }
    e.rows.push(r);
    var c = e.rows.length;
    e.p.setAttribute("stroke-width", (1.6 + 1.4 * Math.sqrt(c - 1)).toFixed(2));
    e.p.setAttribute("opacity", Math.min(.85, .5 + .08 * c).toFixed(2));
    if (c > 1) e.p.removeAttribute("stroke-dasharray");      // walked enough to be a real trail
    bornAnt(e, A, r, false);   // one ant per connection, from the first end
    return true;
  }
  function ingestLinks(rs) { var any = false; (rs || []).forEach(function (r) { if (addLinkRow(r)) any = true; }); return any; }
  function trailsFor(n) {
    var mine = Object.keys(linkEdges).map(function (k) { return linkEdges[k]; }).filter(function (e) { return e.a === n || e.b === n; });
    if (!mine.length) return null;
    var box = h("div", "trails");
    box.appendChild(h("span", "sub-eyebrow", "Trails to other nodes"));
    var ul = h("ul", "trail-list");
    mine.forEach(function (e) {
      var other = e.a === n ? e.b : e.a, li = h("li");
      var go = h("button", "inline", nodeName(other)); go.type = "button";
      go.addEventListener("click", function () { select(other, true); });
      li.appendChild(go);
      li.appendChild(h("small", null, " \u00b7 drawn by " + e.rows.length + (e.rows.length === 1 ? " person" : " people")));
      e.rows.forEach(function (r) { if (r.why) { var q = h("p", "why"); q.appendChild(h("b", null, r.name + ": ")); q.appendChild(document.createTextNode(r.why)); li.appendChild(q); } });
      ul.appendChild(li);
    });
    box.appendChild(ul);
    return box;
  }

  /* ---------- echo threads (Chipper, Dec 22) ----------
     When two people say the same thing under different statements, a faint dotted
     thread links them. No AI: replies are compared by the words they share, with
     word endings trimmed ("pollinators" = "pollination") and a short hand-made list
     of word families (feed / nourish / nutrient). A rare shared word counts more than
     a common one. Paraphrases with no words in common are missed on purpose:
     those are for people to link by hand in Connect mode. */
  var ECHO = "#a58bd6";
  var FAMILY = {};
  [["feed", "fed", "nourish", "nourishment", "nutrient", "nutrients", "nutrition", "food", "hungry"],
   ["grow", "grows", "growth", "growing", "flourish", "flower", "flowering", "bloom"],
   ["trust", "trusted", "trusting", "trustworthy"],
   ["parasite", "parasitic", "parasitism", "extract", "extractive", "exploit", "exploitative"],
   ["gift", "gifts", "gifting", "give", "giving", "generous", "generosity"],
   ["waste", "wasteful", "trash", "garbage", "landfill", "detritus", "compost"],
   ["money", "funding", "fund", "funds", "income", "capital", "profit"],
   ["control", "authority", "hierarchy", "command", "authoritarian", "top-down"],
   ["community", "communities", "tribe", "village", "neighbors"],
   ["sacred", "holy", "divine", "spirit", "spiritual"],
   ["cooperate", "cooperation", "collaborate", "collaboration", "together", "teamwork"]
  ].forEach(function (f) { f.forEach(function (w) { FAMILY[w] = "~" + f[0]; }); });
  // everyday words that say nothing about what a reply means (Chipper: "enough" and
  // "instead" were linking replies that had nothing to do with each other)
  var ECHOSTOP = {};
  ("enough instead really actually always never maybe might would could should think thought know knew want wants need needs "
   + "something someone somewhere anything anyone everything everyone nothing kind kinds sort lot lots way ways time times "
   + "thing things people person still already almost often usually sometimes perhaps pretty quite rather simply probably "
   + "good great better best bad worse worst true truly sure feel feels felt seem seems seemed look looks looked mean means "
   + "said says say saying tell told part whole else another others either neither without within around across along "
   + "while where which whose whom what when why who because though although however therefore since unless whether "
   + "first last next able unable going come comes came take takes took give gave keep keeps make made doing done "
   + "yes okay just also even ever much many more most less least very same different another every each both").split(" ")
    .forEach(function (w) { ECHOSTOP[w] = 1; });
  function echoWords(text) {
    var out = {}, shown = {};
    String(text || "").toLowerCase().replace(/[\u2018\u2019]/g, "'").split(/[^a-z'-]+/).forEach(function (w) {
      w = w.replace(/^['-]+|['-]+$/g, "");
      if (w.length < 4 || STOPSET[w] || ECHOSTOP[w]) return;
      var s = FAMILY[w] || FAMILY[stem(w)];
      if (!s) { s = stem(w); if (s.length < 4 || STOPSET[s] || ECHOSTOP[s]) return; if (s.length > 7) s = s.slice(0, 6); }
      out[s] = 1; if (!shown[s]) shown[s] = w;
    });
    return { set: out, shown: shown };
  }
  function echoable(n) { return (n.kind === "ans" || n.kind === "fq") && !n.isFlip && !n.hidden && n.data && n.data.body && topOf(n); }
  var gEcho = el("g", { "class": "echoes" }); world.insertBefore(gEcho, gEdges);
  var echoes = [], echoKey = "";
  function refreshEchoes() {
    var cand = nodes.filter(echoable).map(function (n) { return { n: n, t: topOf(n), w: echoWords(n.data.body) }; });
    var key = cand.map(function (c) { return c.n.id + (c.n.data.edited_at || ""); }).join(",") + "|" + linkRows.length;
    if (key === echoKey) return; echoKey = key;
    var df = {};
    cand.forEach(function (c) { Object.keys(c.w.set).forEach(function (s) { df[s] = (df[s] || 0) + 1; }); });
    var N = cand.length, found = [];
    for (var i = 0; i < N; i++) for (var j = i + 1; j < N; j++) {
      var A = cand[i], B = cand[j];
      if (A.t === B.t) continue;                       // same statement: that's a conversation, not an echo
      var shared = Object.keys(A.w.set).filter(function (s) { return B.w.set[s]; });
      if (!shared.length) continue;
      var score = 0, rare = false;
      shared.forEach(function (s) { score += Math.log((N + 1) / df[s]); if (df[s] <= 3) rare = true; });
      if (score < 2.4 || !rare) continue;              // one everyday word in common isn't an echo
      // one shared word is a coincidence; it takes two, or one shared idea from the word families
      if (shared.length < 2 && shared[0].charAt(0) !== "~") continue;
      if (linkEdges[pairKey(A.n.id, B.n.id)]) continue;  // already joined by hand: the ant trail says it
      shared.sort(function (x, y) { return df[x] - df[y]; });
      found.push({ a: A.n, b: B.n, score: score, words: shared.slice(0, 3).map(function (s) { return s.charAt(0) === "~" ? s.slice(1) : (A.w.shown[s] || s); }) });
    }
    found.sort(function (x, y) { return y.score - x.score; });
    var per = {}, keep = [];
    found.forEach(function (e) {
      if (keep.length >= 14 || (per[e.a.id] || 0) >= 2 || (per[e.b.id] || 0) >= 2) return;
      per[e.a.id] = (per[e.a.id] || 0) + 1; per[e.b.id] = (per[e.b.id] || 0) + 1; keep.push(e);
    });
    gEcho.textContent = "";
    echoes = keep.map(function (e) {
      e.p = el("path", { "class": "echo", fill: "none", stroke: ECHO, "stroke-width": "1.3", "stroke-dasharray": "1 5", "stroke-linecap": "round", opacity: "0" });
      e.p.appendChild(el("title")).textContent = "Echo: both mention " + e.words.join(", ");
      e.bend = (e.a.id < e.b.id ? 1 : -1) * .22;
      gEcho.appendChild(e.p);
      return e;
    });
  }
  function shownEnd(n) { return n.lodOff ? topOf(n) : n; }    // a tucked-away reply echoes from its statement
  function drawEchoes() {
    echoes.forEach(function (e) {
      var a = shownEnd(e.a), b = shownEnd(e.b);
      if (!a || !b || a === b || a.hidden || b.hidden || (a.bud && !a.open) || (b.bud && !b.open)) { e.p.setAttribute("opacity", "0"); return; }
      var q = quad(a, b, e.bend), lit = selected && (topOf(selected) === topOf(e.a) || topOf(selected) === topOf(e.b) || selected === e.a || selected === e.b);
      e.p.setAttribute("d", "M" + a.x.toFixed(1) + " " + a.y.toFixed(1) + "Q" + q.cx.toFixed(1) + " " + q.cy.toFixed(1) + " " + b.x.toFixed(1) + " " + b.y.toFixed(1));
      e.p.setAttribute("opacity", lit ? ".85" : ".32");
      e.p.setAttribute("stroke-width", lit ? "2" : "1.3");
    });
  }
  function echoesFor(n) {
    var mine = echoes.filter(function (e) { return topOf(e.a) === n || topOf(e.b) === n || e.a === n || e.b === n; });
    if (!mine.length) return null;
    var box = h("div", "trails echobox");
    box.appendChild(h("span", "sub-eyebrow", "Echoes elsewhere"));
    box.appendChild(h("p", "tip", "Suggestions: someone here and someone under another statement used the same words. Matched by shared words, not AI, so check they really connect."));
    var ul = h("ul", "trail-list");
    mine.forEach(function (e) {
      var here = (topOf(e.a) === n || e.a === n) ? e.a : e.b, there = here === e.a ? e.b : e.a, tt = topOf(there), li = h("li");
      li.appendChild(document.createTextNode(here.data.name + " here and " + there.data.name + " under "));
      var go = h("button", "inline", tt ? nodeName(tt) : nodeName(there)); go.type = "button";
      go.addEventListener("click", function () { select(there, false); });
      li.appendChild(go);
      li.appendChild(h("small", null, " \u00b7 both say \u201c" + e.words.join("\u201d, \u201c") + "\u201d"));
      var q = h("p", "why"); q.appendChild(h("b", null, there.data.name + ": ")); q.appendChild(document.createTextNode(clip(there.data.body, 140))); li.appendChild(q);
      // a suggestion a person can make real: it becomes a hand-drawn ant trail (Connect mode)
      var mk = h("button", "inline echomake", "\u2192 Yes, these connect: make it an ant trail"); mk.type = "button";
      mk.addEventListener("click", function () { connectMode(true); ask(here, there, e.words.join(", ")); });
      li.appendChild(mk);
      ul.appendChild(li);
    });
    box.appendChild(ul);
    return box;
  }

  var btnConnect = h("button", null, ""); btnConnect.type = "button"; btnConnect.id = "btnConnect";
  btnConnect.innerHTML = "<svg class=\"ic\" viewBox=\"0 0 16 16\" aria-hidden=\"true\"><circle cx=\"3.5\" cy=\"11.5\" r=\"1.8\"/><circle cx=\"12.5\" cy=\"4.5\" r=\"1.8\"/><path d=\"M5 10.3C7 9 8.5 7 11 5.6\" stroke-dasharray=\"1.6 1.6\"/></svg><span class=\"long\">Connect nodes</span><span class=\"short\">Connect</span>";
  var tools = document.querySelector(".qtools");
  tools.insertBefore(btnConnect, tools.firstChild);
  var bar = h("div", "qconnect"); bar.hidden = true;
  var barText = h("p", null, "");
  var barDone = h("button", "done", "Done"); barDone.type = "button";
  var doneWrap = h("div", "donewrap"); doneWrap.appendChild(barDone);
  doneWrap.appendChild(h("span", "bubble", "Finished? Tap Done to go back to the map"));
  bar.appendChild(h("span", "mode", "Connect mode")); bar.appendChild(barText); bar.appendChild(doneWrap);
  host.appendChild(bar);
  var card = h("form", "qlinkcard"); card.hidden = true; host.appendChild(card);
  function hint(t) { barText.textContent = t; }
  function connectMode(on) {
    frozen = on; host.classList.toggle("connecting", on); document.body.classList.toggle("connecting", on);
    bar.hidden = !on; card.hidden = true; clearPick(); clearPreview();
    if (on) {
      stopFollow(); endHold(); hold = null;
      if (selected) closePanel(); if (list.classList.contains("open")) toggleList(false); if (sBox && !sBox.hidden) closeSearch();
      hint(BASEHINT); drawSugg();
    } else sugBox.hidden = true;
  }
  var BASEHINT = "Tap a question to read it, then tap another to connect them. Or try a suggestion.";
  btnConnect.addEventListener("click", function () { connectMode(!frozen); });
  barDone.addEventListener("click", function () { connectMode(false); });
  var pickA = null;
  function clearPick() { if (pickA) pickA.g.classList.remove("pick"); pickA = null; temp.setAttribute("opacity", "0"); }
  function toWorld(cx, cy) { var r = svg.getBoundingClientRect(); return { x: cam.x + (cx - r.left - W / 2) / cam.k, y: cam.y + (cy - r.top - H / 2) / cam.k }; }
  function linkMove(e) {
    var L = linking;
    if (!L.moved && Math.hypot(e.clientX - L.x, e.clientY - L.y) > 8) { L.moved = true; clearPreview(); clearPick(); sugBox.hidden = true; L.from.g.classList.add("pick"); pickA = L.from; }
    if (!L.moved) return;
    var w = toWorld(e.clientX, e.clientY);
    temp.setAttribute("d", "M" + L.from.x.toFixed(1) + " " + L.from.y.toFixed(1) + "L" + w.x.toFixed(1) + " " + w.y.toFixed(1));
    temp.setAttribute("opacity", ".9");
  }
  function linkUp(e) {
    var L = linking; linking = null;
    if (!L.moved) { if (e.type === "pointerup") pickEnd(L.from); return; }
    var t = document.elementFromPoint(e.clientX, e.clientY), n = nodeAt(t);
    if (n && n !== L.from && n.kind !== "center") ask(L.from, n);
    else { clearPick(); hint("Let go right on top of another node to connect them."); }
  }
  function pickEnd(n) {
    if (preview) { clearPreview(); }
    if (!pickA) { pickA = n; n.g.classList.add("pick"); hint("Now tap the question you want to connect \u201c" + nodeName(n) + "\u201d to."); drawSugg(); return; }
    if (pickA === n) { clearPick(); hint(BASEHINT); drawSugg(); return; }
    ask(pickA, n);
  }
  function ask(A, B, shared) {
    sugBox.hidden = true;
    temp.setAttribute("d", "M" + A.x.toFixed(1) + " " + A.y.toFixed(1) + "L" + B.x.toFixed(1) + " " + B.y.toFixed(1));
    temp.setAttribute("opacity", ".9");
    A.g.classList.add("pick"); B.g.classList.add("pick"); pickA = A;
    var already = linkEdges[pairKey(A.id, B.id)];
    card.textContent = "";
    card.appendChild(h("span", "sub-eyebrow", already ? "Walk this trail too" : "New ant trail"));
    var t = h("p", "pair"); t.appendChild(h("b", null, nodeName(A))); t.appendChild(document.createTextNode(" \u2194 ")); t.appendChild(h("b", null, nodeName(B)));
    card.appendChild(t);
    if (already) card.appendChild(h("p", "note", already.rows.length + (already.rows.length === 1 ? " person has" : " people have") + " drawn this one. Yours makes it wider."));
    var why = h("textarea"); why.rows = 2; why.maxLength = 400; why.placeholder = shared ? "How are these connected? Both mention " + shared + ". (optional)" : "How are these connected? (optional)";
    var nm = h("input"); nm.type = "text"; nm.maxLength = 40; nm.placeholder = "Your nickname"; nm.value = localStorage.getItem("qmap:name") || "";
    var row = h("div", "row"), go = h("button", "send", "Lay the trail"), no = h("button", null, "Cancel");
    go.type = "submit"; no.type = "button";
    row.appendChild(no); row.appendChild(go);
    card.appendChild(why); card.appendChild(nm); card.appendChild(row);
    var msg = h("p", "msg", ""); card.appendChild(msg);
    card.hidden = false;
    no.onclick = function () { card.hidden = true; B.g.classList.remove("pick"); clearPick(); hint(BASEHINT); drawSugg(); };
    card.onsubmit = function (ev) {
      ev.preventDefault();
      if (!nm.value.trim()) { msg.textContent = "Add your first name so people know who drew it."; nm.focus(); return; }
      go.disabled = true; msg.textContent = "";
      localStorage.setItem("qmap:name", nm.value.trim());
      store.addLink({ a: A.id, b: B.id, name: nm.value, why: why.value }).then(function (r) {
        addLinkRow(r); refreshEchoes();
        card.hidden = true; B.g.classList.remove("pick"); clearPick();
        // show the new trail on the grey map so people can see it took
        var le = linkEdges[pairKey(A.id, B.id)];
        if (le) { le.p.classList.add("justlaid"); setTimeout(function () { le.p.classList.remove("justlaid"); }, 4000); }
        hint("Connected! The new trail is on the map. Make another, or tap Done.");
        drawSugg();
      }).catch(function (err) { msg.textContent = err.message; go.disabled = false; });
    };
  }


  /* ---------- suggested connections (no AI, all in the browser) ----------
     Chipper: "maybe it could search for commonalities, like common words and say,
     here are some possible connections for you to consider." Questions are
     compared by the meaningful words they share (rare shared words count more),
     leaving out pairs that are already connected or are parent and child.
     People look each one over and decide; nothing connects by itself. */
  var STOP = ("a about above after again against all also am an and any are as at be because been before being below between both but by can could did do does doing down during each even ever every few for from further get gets getting had has have having he her here hers him his how i if in into is it its itself just less like make makes many may me more most much must my no nor not now of off on once one only or other our out over own really same she should so some such than that the their them then there these they thing things this those through to too under until up us very was we were what when where which while who whom why will with would you your yours yes isn aren don doesn didn won something anything everything nothing someone everyone anyone need needs needed people person think know want always never often still well way lot lots kind can't don't isn't it's we're they're what's that's").split(" ");
  var STOPSET = {}; STOP.forEach(function (w) { STOPSET[w] = 1; });
  function stem(w) {
    w = w.replace(/'s$/, "");
    if (w.length > 5 && /ies$/.test(w)) return w.slice(0, -3) + "y";
    if (w.length > 6 && /ing$/.test(w)) return w.slice(0, -3);
    if (w.length > 5 && /ed$/.test(w)) return w.slice(0, -2);
    if (w.length > 5 && /ly$/.test(w)) return w.slice(0, -2);
    if (w.length > 4 && /s$/.test(w) && !/ss$/.test(w)) return w.slice(0, -1);
    return w;
  }
  function wordsOf(text) {
    var out = {}, shown = {};
    String(text || "").toLowerCase().replace(/[\u2018\u2019]/g, "'").split(/[^a-z']+/).forEach(function (w) {
      w = w.replace(/^'+|'+$/g, "");
      if (w.length < 4 || STOPSET[w]) return;
      var s = stem(w); if (s.length < 4 || STOPSET[s]) return;
      out[s] = 1; if (!shown[s]) shown[s] = w;
    });
    return { set: out, shown: shown };
  }
  function above(x, y) { for (var p = y.parent; p; p = p.parent) if (p === x) return true; return false; }
  function suggestable(n) { return (n.kind === "q" || n.kind === "fq") && !n.hidden && !(n.bud && !n.open) && !n.isFlip; }
  function nodeText(n) { return n.kind === "q" ? (n.data.text || n.label) : (n.data.body || n.label); }
  var noSugg = {}; try { noSugg = JSON.parse(localStorage.getItem("qmap:nosugg") || "{}"); } catch (e) {}
  function suggestions() {
    var cand = nodes.filter(suggestable).map(function (n) { return { n: n, w: wordsOf(nodeText(n) + " " + (n.short || "")) }; });
    var df = {};
    cand.forEach(function (c) { Object.keys(c.w.set).forEach(function (s) { df[s] = (df[s] || 0) + 1; }); });
    var N = cand.length, out = [];
    for (var i = 0; i < N; i++) for (var j = i + 1; j < N; j++) {
      var A = cand[i], B = cand[j], a = A.n, b = B.n;
      if (above(a, b) || above(b, a)) continue;       // a reply under its own question isn't news
      var key = pairKey(a.id, b.id);
      if (linkEdges[key] || noSugg[key]) continue;
      var shared = Object.keys(A.w.set).filter(function (s) { return B.w.set[s]; });
      if (!shared.length) continue;
      var score = 0;
      shared.forEach(function (s) { score += Math.log((N + 1) / df[s]); });
      if (score < 1.6) continue;                     // one very common word isn't enough
      out.push({ a: a, b: b, key: key, score: score, words: shared.map(function (s) { return A.w.shown[s]; }) });
    }
    out.sort(function (x, y) { return y.score - x.score; });
    return out.slice(0, 8);
  }
  var sugBox = h("div", "qsugg"); sugBox.hidden = true; host.appendChild(sugBox);
  var preview = null;
  function clearPreview() {
    if (preview) { preview.a.g.classList.remove("pick"); preview.b.g.classList.remove("pick"); preview = null; temp.setAttribute("opacity", "0"); }
  }
  function showPair(A, B) {
    clearPick(); clearPreview();
    preview = { a: A, b: B };
    A.g.classList.add("pick"); B.g.classList.add("pick");
    temp.setAttribute("d", "M" + A.x.toFixed(1) + " " + A.y.toFixed(1) + "L" + B.x.toFixed(1) + " " + B.y.toFixed(1));
    temp.setAttribute("opacity", ".9");
    // bring both into view
    var cx = (A.x + B.x) / 2, cy = (A.y + B.y) / 2, span = Math.max(Math.abs(A.x - B.x) + 260, Math.abs(A.y - B.y) + 200);
    var room = W < 700 ? Math.min(W, H * .55) : Math.min(W - 380, H - 80);
    var k = Math.max(.35, Math.min(1.4, room / span));
    goal = { x: cx + (W < 700 ? 0 : 170 / k), y: cy + (W < 700 ? H * .2 / k : 0), k: k };
  }
  function readOf(n) {
    var box = h("div", "read");
    box.appendChild(h("p", "rq", nodeText(n)));
    var c = countAll(n.id);
    box.appendChild(h("p", "rmeta", c ? c + (c === 1 ? " reply so far" : " replies so far") : "No replies yet"));
    return box;
  }
  function drawSugg() {
    if (!frozen) return;
    sugBox.textContent = "";
    if (pickA && !preview) {
      sugBox.appendChild(h("p", "lbl", "You picked"));
      sugBox.appendChild(readOf(pickA));
      sugBox.appendChild(h("p", "tip", "Now tap the question you want to connect it to."));
    }
    var list2 = suggestions();
    sugBox.appendChild(h("p", "lbl", "Possible connections to consider"));
    if (!list2.length) { sugBox.appendChild(h("p", "tip", "No suggestions right now. You can still connect any two questions by tapping one, then the other.")); sugBox.hidden = false; return; }
    sugBox.appendChild(h("p", "tip", "These questions share words. Look them over and only connect the ones that really belong together."));
    var ul = h("ul");
    list2.forEach(function (s) {
      var li = h("li"), on = preview && preview.a === s.a && preview.b === s.b;
      if (on) li.className = "on";
      var pair = h("button", "pair"); pair.type = "button";
      pair.appendChild(h("b", null, nodeName(s.a))); pair.appendChild(document.createTextNode(" \u2194 ")); pair.appendChild(h("b", null, nodeName(s.b)));
      pair.appendChild(h("small", null, "Both mention: " + s.words.slice(0, 4).join(", ")));
      pair.addEventListener("click", function () { showPair(s.a, s.b); drawSugg(); });
      li.appendChild(pair);
      if (on) {
        li.appendChild(readOf(s.a)); li.appendChild(readOf(s.b));
        var row = h("div", "row");
        var yes = h("button", "yes", "Yes, make this connection"); yes.type = "button";
        var no = h("button", "no", "Not these"); no.type = "button";
        yes.addEventListener("click", function () { var A = s.a, B = s.b; clearPreview(); sugBox.hidden = true; ask(A, B, s.words.slice(0, 3).join(", ")); });
        no.addEventListener("click", function () {
          noSugg[s.key] = 1; try { localStorage.setItem("qmap:nosugg", JSON.stringify(noSugg)); } catch (e) {}
          clearPreview(); drawSugg();
        });
        row.appendChild(yes); row.appendChild(no); li.appendChild(row);
      }
      ul.appendChild(li);
    });
    sugBox.appendChild(ul);
    sugBox.hidden = false;
  }

  /* ---------- start here: guided paths ----------
     So newcomers don't get lost in the woods (Chipper and a class member, Dec 21): a first
     visit offers a few short paths, from Tamsin's Use Cases (a five-minute entry,
     the Lab rounds, the Flip). A path walks one node at a time with Back / Next;
     you can leave any time and just wander. */
  var LABQ = {};
  Q.branches.forEach(function (b) { b.questions.forEach(function (q) { if (q.lab) LABQ[q.lab] = q.id; }); });
  var labOrder = Object.keys(LABQ).sort().map(function (k) { return { q: LABQ[k] }; });
  var PATHS = [
    { id: "taste", title: "Five-minute taste", blurb: "Three everyday statements, then try one flip.",
      steps: [{ q: "better-place" }, { q: "incentives" }, { q: "q019" }, { q: "incentives", flip: true }] },
    { id: "flip", title: "Try the Flip", blurb: "Tamsin\u2019s three lenses, each one turned over.",
      steps: [{ q: "better-place" }, { q: "better-place", flip: true }, { q: "incentives" }, { q: "incentives", flip: true }, { q: "q019" }, { q: "q019", flip: true }] },
    { id: "lab", title: "Tamsin\u2019s Live Lab, in order", blurb: "All " + labOrder.length + " statements from her three rounds.",
      steps: labOrder }
  ];
  var tour = null; // { p: path, i: step }
  function lensFlips() {
    var c = {};
    Object.keys(FLIPS).forEach(function (k) { var n = byId[k]; if (n && n.data.lens && FLIPS[k].length) c[n.data.lens] = (c[n.data.lens] || 0) + FLIPS[k].length; });
    return c;
  }
  function openNet() { if (window.QNet) { if (selected) closePanel(); chooser.hidden = true; QNet.open({ flips: lensFlips, onClose: lensGlow }); } }
  /* Bridge back from the network view: statements that lean on a belief you
     flipped there get a soft gold ring, and their panel says what lens they are
     now seen through. The map itself stays put. */
  // beliefs flipped in the network view (saved there as as0..as2, in Tamsin's order)
  function netFlipped() {
    var st = {}; try { st = JSON.parse(localStorage.getItem("qmap:net") || "{}"); } catch (e) {}
    return ["perfectibility", "human-flaw", "separation"].filter(function (id, i) { return st["as" + i]; });
  }
  function lensGlow() {
    var on = netFlipped();
    nodes.forEach(function (n) { if (n.g && n.data && n.data.lens) n.g.classList.toggle("lensflip", on.indexOf(n.data.lens) >= 0); });
    refold();
  }

  /* ---------- Refold (Tamsin, Dec 21) ----------
     Her picture: a protein, which a few changes in its DNA can refold into a
     whole new lock-and-key shape. Here the few changes are the three inherited
     beliefs. Flip one and every statement that leans on it lifts off its topic
     and folds into a new pocket named for the living alternative (her words,
     from the source brief). Flip all three and the whole map takes a new shape
     around an opened center. Flip back to unfold. Same switches as Flip the
     network (qmap:net as0..as2), so flipping there refolds the map too. */
  var FOLDS = [
    { id: "perfectibility", a: "Perfectibility", b: "Possibility", gb: "Unique capacities unfold in particular places.", ask: "Who decides what better means?", ang: -36 },
    { id: "human-flaw", a: "Human Flaw", b: "Human Potential", gb: "Capacities emerge in developmental conditions.", ask: "What conditions cultivate our different capacities?", ang: 84 },
    { id: "separation", a: "Separation", b: "Belonging", gb: "We participate in nested living systems.", ask: "What are we part of, and what sustains us?", ang: 204 }
  ];
  var pockets = null, foldT0 = 0, FOLD_MS = 2600;
  function lensed(id) { return nodes.filter(function (n) { return n.kind === "q" && n.data.lens === id; }); }
  function makePockets() {
    var R = 0;
    nodes.forEach(function (n) { if (n.kind === "q" && !n.bud) R = Math.max(R, Math.hypot(n.x0, n.y0)); });
    pockets = FOLDS.map(function (f) {
      var a = rad(f.ang), r = R * .78;
      var qs = lensed(f.id);
      var pn = addNode({ id: "p:" + f.id, kind: "branch", x0: Math.cos(a) * r, y0: Math.sin(a) * r * .9, r: 15, color: "#c9962c",
        label: f.b, short: f.b, parent: center, pf: f,
        data: { id: "fold-" + f.id, title: f.b, blurb: "Refolded from " + f.a + ". " + f.gb + " " + f.ask, questions: qs.map(function (q) { return q.data; }) } });
      pn.g.classList.add("pocket");
      pn.edge = addEdge(center, pn);
      // where each statement sits once folded: fanned out around its new pocket
      var out = Math.atan2(pn.y0, pn.x0), n = qs.length, spread = Math.min(rad(30), rad(230) / Math.max(1, n));
      qs.forEach(function (q, i) {
        var qa = out + (i - (n - 1) / 2) * spread, d = 150 + (i % 2) * 60;
        q.fold = { pn: pn, tx: pn.x0 + Math.cos(qa) * d - q.x0, ty: pn.y0 + Math.sin(qa) * d * .9 - q.y0, dx: 0, dy: 0, from: 0, to: 0,
          home: q.parent, edge: edges.filter(function (e) { return e.b === q && e.a === q.parent; })[0] };
      });
      return pn;
    });
  }
  function refold(instant) {
    var on = netFlipped();
    if (!pockets) { if (!on.length) return; makePockets(); }
    var all = on.length === FOLDS.length;
    host.classList.toggle("refolded", on.length > 0);
    center.g.classList.toggle("opened", all);
    pockets.forEach(function (pn) {
      var f = pn.pf, want = on.indexOf(f.id) >= 0;
      pn.pfOn = want;
      lensed(f.id).forEach(function (q) {
        var F = q.fold; if (!F) return;
        var cur = F.from + (F.to - F.from) * foldEase((performance.now() - foldT0) / FOLD_MS);
        F.from = instant ? (want ? 1 : 0) : cur; F.to = want ? 1 : 0;
        // the statement belongs to its pocket while folded (breadcrumbs, trails, ants)
        q.parent = want ? pn : F.home;
        if (F.edge) F.edge.a = want ? pn : F.home;
      });
    });
    foldT0 = instant ? -1e9 : performance.now();
  }
  function underQ(c, q) { var r = c.parent; for (var i = 0; r && i < 30; i++) { if (r === q) return true; if (r.kind === "q" || r.kind === "branch" || r.kind === "center") return false; r = r.parent; } return false; }
  function foldEase(u) { u = Math.max(0, Math.min(1, u)); return u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }
  // each frame: glide folded statements (with all their replies) toward their pocket
  function foldTick(t) {
    if (!pockets) return;
    var u = foldEase((t - foldT0) / FOLD_MS);
    pockets.forEach(function (pn) {
      var show = pn.pfOn || (u < 1 && lensed(pn.pf.id).some(function (q) { return q.fold && q.fold.from > 0; }));
      pn.g.style.display = show ? "" : "none"; pn.edge.p.style.display = show ? "" : "none"; pn.hideAnts = !show;
      lensed(pn.pf.id).forEach(function (q) {
        var F = q.fold; if (!F) return;
        var m = F.from + (F.to - F.from) * u, nx = F.tx * m, ny = F.ty * m, ddx = nx - F.dx, ddy = ny - F.dy;
        if (!ddx && !ddy) return;
        F.dx = nx; F.dy = ny;
        nodes.forEach(function (c) { if (c === q || c.root === q || c.realm === q || underQ(c, q)) { c.x0 += ddx; c.y0 += ddy; } });
      });
    });
  }
  // the control: a small card with Tamsin's three folds
  var foldCard = h("div", "qstart qfold"); foldCard.hidden = true; host.appendChild(foldCard);
  foldCard.addEventListener("click", function (e) { if (e.target === foldCard) foldCard.hidden = true; });
  function setFold(ids) {
    var st = {}; try { st = JSON.parse(localStorage.getItem("qmap:net") || "{}"); } catch (e) {}
    FOLDS.forEach(function (f, i) { st["as" + i] = ids.indexOf(f.id) >= 0; });
    try { localStorage.setItem("qmap:net", JSON.stringify(st)); } catch (e) {}
    lensGlow();
    // pull back so the whole new shape is in view while it moves
    if (selected) closePanel();
    var B = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
    nodes.forEach(function (n) { if ((n.kind === "q" && !n.bud) || n.kind === "branch") { var x = n.x0 + (n.fold ? n.fold.tx * n.fold.to - n.fold.dx : 0), y = n.y0 + (n.fold ? n.fold.ty * n.fold.to - n.fold.dy : 0); if (n.g.style.display === "none" && !(n.fold || n.foldOn)) return; B.x0 = Math.min(B.x0, x); B.x1 = Math.max(B.x1, x); B.y0 = Math.min(B.y0, y); B.y1 = Math.max(B.y1, y); } });
    var k = Math.max(.3, Math.min(1, Math.min(W / (B.x1 - B.x0 + 260), (H - 120) / (B.y1 - B.y0 + 160))));
    goal = { x: (B.x0 + B.x1) / 2, y: (B.y0 + B.y1) / 2, k: k }; userMoved = true;
  }
  function showFoldCard() {
    foldCard.textContent = "";
    var card = h("div", "card"), on = netFlipped();
    card.appendChild(h("span", "eyebrow", "Refold the map \u00b7 Tamsin\u2019s idea"));
    card.appendChild(h("h2", null, "A few changes, a whole new shape"));
    card.appendChild(h("p", null, "A protein can refold into a completely new shape from just a few changes in its DNA. These three inherited beliefs are the few changes. Flip one and watch every statement that leans on it move."));
    FOLDS.forEach(function (f) {
      var isOn = on.indexOf(f.id) >= 0, n = lensed(f.id).length;
      var b = h("button", "pathpick foldpick" + (isOn ? " on" : "")); b.type = "button";
      b.setAttribute("aria-pressed", String(isOn));
      b.appendChild(h("b", null, isOn ? f.b + " \u21a9 back to " + f.a : f.a + " \u2192 " + f.b));
      b.appendChild(h("span", null, (isOn ? "Folded: " : "Moves " + n + " statements. ") + f.ask));
      b.addEventListener("click", function () {
        var now = netFlipped(), i = now.indexOf(f.id);
        if (i >= 0) now.splice(i, 1); else now.push(f.id);
        foldCard.hidden = true; setFold(now);
      });
      card.appendChild(b);
    });
    var all = on.length === FOLDS.length, ab = h("button", "btn", all ? "Unfold everything" : "Flip all three");
    ab.type = "button";
    ab.addEventListener("click", function () { foldCard.hidden = true; setFold(all ? [] : FOLDS.map(function (f) { return f.id; })); });
    var row = h("div", "edit-btns"); row.appendChild(ab);
    var no = h("button", "btn ghost", "Close"); no.type = "button"; no.addEventListener("click", function () { foldCard.hidden = true; });
    row.appendChild(no); card.appendChild(row);
    card.appendChild(h("p", "note", "Nothing is lost: replies travel with their statements, and flipping back folds everything home. Flipping a belief in Flip the network does the same."));
    foldCard.appendChild(card); foldCard.hidden = false;
    if (selected) closePanel();
  }
  try { var saved = JSON.parse(localStorage.getItem("qmap:path") || "null"); if (saved) { var sp = PATHS.filter(function (x) { return x.id === saved.id; })[0]; if (sp) tour = { p: sp, i: Math.min(saved.i, sp.steps.length - 1) }; } } catch (e) {}

  var startBtn = h("button", "startbtn", "\u2726 Start here"); startBtn.type = "button";
  var qhead = document.querySelector(".qhead"); if (qhead) qhead.appendChild(startBtn);
  // Tamsin's experiment 2, right on the main screen
  var netBtn = h("button", "startbtn netbtn", "\u21c4 Flip the network"); netBtn.type = "button";
  netBtn.addEventListener("click", function () { openNet(); });
  if (qhead) qhead.appendChild(netBtn);
  // Flip the map (Chipper, Dec 27): every statement turns into its flip, for this device
  var mapFlipBtn = h("button", "startbtn mapflipbtn"); mapFlipBtn.type = "button";
  var flipBanner = h("div", "flipbanner"); flipBanner.hidden = true; host.appendChild(flipBanner);
  function applyMapFlip() {
    host.classList.toggle("mapflipped", MAPFLIP);
    nodes.forEach(function (n) { if (flippable(n)) flipLabel(n); });
    mapFlipBtn.textContent = MAPFLIP ? "\u21a9 Unflip the map" : "\u21c4 Flip the map";
    mapFlipBtn.setAttribute("aria-pressed", String(MAPFLIP));
    flipBanner.textContent = "";
    if (MAPFLIP) {
      var bt = h("span", null, "\u21c4 The flipped map"); bt.appendChild(h("span", "long", ": every statement turned over. Tap one to answer it, or rewrite its flip.")); flipBanner.appendChild(bt);
      var ub = h("button", null, "Flip back"); ub.type = "button";
      ub.addEventListener("click", function () { setMapFlip(false); });
      flipBanner.appendChild(ub);
    }
    flipBanner.hidden = !MAPFLIP;
  }
  function setMapFlip(on) {
    MAPFLIP = !!on;
    try { localStorage.setItem("qmap:mapflip", MAPFLIP ? "1" : "0"); } catch (e) {}
    applyMapFlip();
    if (selected) render(); else { goal = Object.assign({}, home); userMoved = true; }
    if (list.classList.contains("open")) buildList();
  }
  mapFlipBtn.addEventListener("click", function () { setMapFlip(!MAPFLIP); });
  applyMapFlip();
  var foldBtn = h("button", "startbtn foldbtn", "\u2738 Refold"); foldBtn.type = "button";
  foldBtn.addEventListener("click", showFoldCard);
  /* Time lapse (Two Socks' idea, Dec 27): zoom out and replay the map growing,
     reply by reply, in the order the class added them. Only hides and shows
     what is already drawn; at the end everything is back exactly as it was. */
  var tlBtn = h("button", "startbtn tlbtn", "\u25b6 Time lapse"); tlBtn.type = "button";
  var tlDate = h("div", "tldate"); tlDate.hidden = true; host.appendChild(tlDate);
  var tlOn = false;
  function tlShow(n, on) {
    var d = on ? "" : "none";
    if (n.g) n.g.style.display = d; if (n.lbl) n.lbl.style.display = d;
    edges.forEach(function (e) { if (e.b === n) { e.p.style.display = d; (e.beads || []).forEach(function (bd) { if (bd.c) bd.c.style.display = d; }); } });
  }
  tlBtn.addEventListener("click", function () {
    if (tlOn) return;
    // first Tamsin's tree grows out from the center (it began Dec 20), then
    // every reply arrives in the order the class added it; the ants come last
    var tree = nodes.filter(function (n) { return n.kind === "branch"; })
      .concat(nodes.filter(function (n) { return n.kind === "q"; }));
    var list = nodes.filter(function (n) { return (n.kind === "ans" || n.kind === "fq") && n.data && n.data.created_at; })
      .sort(function (a, b) { return a.data.created_at < b.data.created_at ? -1 : 1; });
    var all = tree.concat(list);
    tlOn = true; tlBtn.disabled = true;
    try { if (selected) closePanel(); } catch (e) {}
    goal = Object.assign({}, home);
    all.forEach(function (n) { tlShow(n, false); });
    gBeads.style.display = "none";
    var treeStep = Math.max(30, 2600 / Math.max(1, tree.length));
    var step = list.length ? Math.max(120, Math.min(600, 13000 / list.length)) : 200, i = 0;
    tlDate.hidden = false; tlDate.textContent = "Sun, Dec 20 \u00b7 Tamsin\u2019s statements";
    function done() { all.forEach(function (n) { tlShow(n, true); }); gBeads.style.display = ""; tlOn = false; tlBtn.disabled = false; setTimeout(function () { tlDate.hidden = true; }, 3000); }
    (function next() {
      try {
        if (i < tree.length) { tlShow(tree[i++], true); setTimeout(next, treeStep); return; }
        var k = i - tree.length;
        if (k >= list.length) { tlDate.textContent = list.length + " replies so far, and the ants move in"; done(); return; }
        var n = list[k]; i++; tlShow(n, true);
        var d = new Date(n.data.created_at);
        tlDate.textContent = d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }) + " \u00b7 reply " + (k + 1) + " of " + list.length;
        setTimeout(next, step);
      } catch (e) { done(); }
    })();
  });
  // One quiet toolbar under the title (Chipper's idea): Start here, Flip the network and the map
  // controls all sit together as slim links, instead of bubbles floating over the map.
  var toolBar = document.querySelector(".qtools");
  if (qhead && toolBar) {
    toolBar.insertBefore(tlBtn, toolBar.firstChild);
    toolBar.insertBefore(foldBtn, toolBar.firstChild);
    toolBar.insertBefore(netBtn, toolBar.firstChild);
    toolBar.insertBefore(mapFlipBtn, toolBar.firstChild);
    toolBar.insertBefore(startBtn, toolBar.firstChild);
    var sb = qhead.querySelector(".qsearch");
    qhead.insertBefore(toolBar, sb || null);
  }
  // a little arrow to tuck the options card away (Chipper, Dec 27)
  if (qhead) {
    var mini = false; try { mini = localStorage.getItem("qmap:mini") === "1"; } catch (e) {}
    var miniBtn = h("button", "minibtn"); miniBtn.type = "button";
    var setMini = function (on) {
      mini = on; qhead.classList.toggle("mini", on);
      miniBtn.textContent = on ? "\u2304 Options" : "\u2303";
      miniBtn.setAttribute("aria-expanded", on ? "false" : "true");
      miniBtn.setAttribute("aria-label", on ? "Show the options" : "Hide the options");
      try { localStorage.setItem("qmap:mini", on ? "1" : "0"); } catch (e) {}
    };
    miniBtn.addEventListener("click", function () { setMini(!mini); });
    qhead.insertBefore(miniBtn, qhead.firstChild); setMini(mini);
  }
  var chooser = h("div", "qstart"); chooser.hidden = true; host.appendChild(chooser);
  var pbar = h("div", "qpath"); pbar.hidden = true; host.appendChild(pbar);

  function showChooser() {
    chooser.textContent = "";
    var card = h("div", "card");
    card.appendChild(h("span", "eyebrow", "The Assumption Game"));
    card.appendChild(h("h2", null, "Where would you like to start?"));
    card.appendChild(h("p", null, "Every dot on the map is an assumption, a statement many of us take for granted. Say whether you agree, disagree, or it depends, and why. There are no right answers."));
    PATHS.forEach(function (p) {
      var b = h("button", "pathpick"); b.type = "button";
      b.appendChild(h("b", null, p.title)); b.appendChild(h("span", null, p.blurb));
      b.addEventListener("click", function () { begin(p); });
      card.appendChild(b);
    });
    var nb = h("button", "pathpick"); nb.type = "button";
    nb.appendChild(h("b", null, "Flip the whole network")); nb.appendChild(h("span", null, "See how beliefs, severances and the Pentads fit together, and turn them over."));
    nb.addEventListener("click", openNet);
    card.appendChild(nb);
    var w = h("button", "pathpick wander"); w.type = "button";
    w.appendChild(h("b", null, "Just wander")); w.appendChild(h("span", null, "Tap any dot that pulls you. Seeds open when you tap them."));
    w.addEventListener("click", function () { chooser.hidden = true; endTour(); });
    card.appendChild(w);
    chooser.appendChild(card);
    chooser.hidden = false;
    if (selected) closePanel();
    try { localStorage.setItem("qmap:started", "1"); } catch (e) {}
  }
  startBtn.addEventListener("click", showChooser);
  chooser.addEventListener("click", function (e) { if (e.target === chooser) { chooser.hidden = true; } });

  function saveTour() { try { localStorage.setItem("qmap:path", tour ? JSON.stringify({ id: tour.p.id, i: tour.i }) : "null"); } catch (e) {} }
  function begin(p) { chooser.hidden = true; tour = { p: p, i: 0 }; saveTour(); go(); }
  function endTour() { tour = null; saveTour(); pbar.hidden = true; host.classList.remove("touring"); }
  function go() {
    if (!tour) return;
    var st = tour.p.steps[tour.i], n = byId["q:" + st.q];
    drawBar();
    if (!n) return;
    select(n, true);
    if (st.flip) setTimeout(function () {
      var fl = inner.querySelector(".flipline");
      if (fl && fl.scrollIntoView) fl.scrollIntoView({ block: "center", behavior: "smooth" });
    }, 350);
  }
  function drawBar() {
    pbar.textContent = "";
    if (!tour) { pbar.hidden = true; return; }
    host.classList.add("touring");
    var st = tour.p.steps[tour.i], last = tour.i === tour.p.steps.length - 1;
    var t = h("p");
    t.appendChild(h("b", null, tour.p.title + " \u00b7 " + (tour.i + 1) + " of " + tour.p.steps.length));
    t.appendChild(document.createTextNode(st.flip ? "Now turn it over: read its flip, and rewrite it if you\u2019d say it differently." : "Answer, then tap Next."));
    var back = h("button", "ghost", "Back"), next = h("button", null, last ? "Finish" : "Next"), x = h("button", "x", "\u00d7");
    back.type = next.type = x.type = "button";
    back.disabled = tour.i === 0;
    x.setAttribute("aria-label", "Leave this path");
    back.addEventListener("click", function () { if (tour.i > 0) { tour.i--; saveTour(); go(); } });
    next.addEventListener("click", function () {
      if (last) { finish(); return; }
      tour.i++; saveTour(); go();
    });
    x.addEventListener("click", endTour);
    pbar.appendChild(t); pbar.appendChild(back); pbar.appendChild(next); pbar.appendChild(x);
    pbar.hidden = false;
  }
  function finish() {
    var done = tour.p; endTour(); closePanel();
    chooser.textContent = "";
    var card = h("div", "card");
    card.appendChild(h("span", "eyebrow", "Path complete"));
    card.appendChild(h("h2", null, "Thank you for playing " + done.title.toLowerCase() + "."));
    card.appendChild(h("p", null, "Your answers are on the map now. From here you can wander: tap any dot, open the seeds, ask a question of your own, or draw a trail between two ideas with Connect."));
    var more = h("button", "pathpick"); more.type = "button";
    more.appendChild(h("b", null, "Pick another path")); more.addEventListener("click", showChooser);
    var w = h("button", "pathpick wander"); w.type = "button";
    w.appendChild(h("b", null, "Wander the map")); w.addEventListener("click", function () { chooser.hidden = true; });
    card.appendChild(more); card.appendChild(w);
    chooser.appendChild(card); chooser.hidden = false;
  }

  /* ---------- start ---------- */
  var modeEl = document.getElementById("qmode");
  // the "replies are shared" note now lives with the credits; the pill only shows when something's off
  if (store.shared) modeEl.hidden = true; else modeEl.innerHTML = "Preview: replies stay in <b>this browser</b>";
  addEventListener("resize", size);
  size();
  requestAnimationFrame(frame);
  /* ---------- host mode ----------
     Tamsin opens the game with ?host and types her passphrase. The page never
     holds the passphrase in its code: it only sends what she types to the
     database, which compares it with a stored hash. As host she can put a
     spotlight on any statement ("we're flipping this one now"), which every
     open copy of the game shows within a few seconds, and see a report of the
     class's flips. */
  var HOSTKEY = "qmap:host", hostPass = sessionStorage.getItem(HOSTKEY) || "";
  var spot = null, spotBar = h("div", "qspot"); spotBar.hidden = true; host.appendChild(spotBar);
  function spotNode() { return spot && spot.spotlight && byId[spot.spotlight]; }
  function drawSpot() {
    nodes.forEach(function (n) { if (n.g) n.g.classList.remove("spot"); });
    var n = spotNode(), seen = localStorage.getItem("qmap:spotseen");
    var fresh = n && spot.spotlight_at && (Date.now() - Date.parse(spot.spotlight_at) < 6 * 3600e3);
    if (!fresh) { spotBar.hidden = true; return; }
    n.g.classList.add("spot");
    if (seen === spot.spotlight_at && !hostPass) { spotBar.hidden = true; return; }
    spotBar.textContent = "";
    spotBar.appendChild(h("span", "eyebrow", hostPass ? "Your spotlight" : "\u2726 Tamsin\u2019s spotlight"));
    spotBar.appendChild(h("b", null, n.data.text || ""));
    if (spot.spotlight_note) spotBar.appendChild(h("span", "note", spot.spotlight_note));
    var go = h("button", "btn", "Go there"); go.type = "button";
    go.addEventListener("click", function () {
      select(n, true);
      setTimeout(function () { var b = inner.querySelector(".flipbox .flipbtn"); var body = inner.querySelector(".flip-body"); if (b && body && body.hidden) b.click(); }, 350);
    });
    var x = h("button", "x", "\u00d7"); x.type = "button"; x.setAttribute("aria-label", "Hide");
    x.addEventListener("click", function () { localStorage.setItem("qmap:spotseen", spot.spotlight_at); spotBar.hidden = true; });
    spotBar.appendChild(go); if (!hostPass) spotBar.appendChild(x);
    spotBar.hidden = false;
  }
  function pollSpot() { return store.hostState().then(function (s) { var was = spot && spot.spotlight_at; spot = s; if (!s || s.spotlight_at !== was) drawSpot(); }); }

  // the host's own controls
  var hostBar = h("div", "qhostbar"); hostBar.hidden = true; host.appendChild(hostBar);
  function drawHostBar() {
    document.body.classList.toggle("hosting", !!hostPass);
    hostBar.hidden = !hostPass; if (!hostPass) return;
    hostBar.textContent = "";
    hostBar.appendChild(h("b", null, "Host mode"));
    var rep = h("button", null, "Class flips"); rep.type = "button"; rep.addEventListener("click", flipReport);
    var clr = h("button", null, "Clear spotlight"); clr.type = "button";
    clr.disabled = !spotNode();
    clr.addEventListener("click", function () { store.hostSpotlight(hostPass, "", "").then(function () { return pollSpot(); }).then(drawHostBar); });
    var pw = h("button", null, "Change passphrase"); pw.type = "button"; pw.addEventListener("click", changePass);
    var calls = h("button", null, "Call notes"); calls.type = "button"; calls.addEventListener("click", callNotes);
    var out = h("button", null, "Leave host mode"); out.type = "button";
    out.addEventListener("click", function () { hostPass = ""; sessionStorage.removeItem(HOSTKEY); drawHostBar(); drawSpot(); if (selected) render(); });
    [rep, calls, clr, pw, out].forEach(function (b) { hostBar.appendChild(b); });
  }
  function modal(title) {
    var m = h("div", "qhostm"), card = h("div", "card");
    var x = h("button", "x", "\u00d7"); x.type = "button"; x.setAttribute("aria-label", "Close");
    x.addEventListener("click", function () { m.remove(); });
    m.addEventListener("click", function (e) { if (e.target === m) m.remove(); });
    card.appendChild(x); card.appendChild(h("h3", null, title)); m.appendChild(card); host.appendChild(m);
    return card;
  }
  function hostLogin() {
    var card = modal("Host mode");
    card.appendChild(h("p", null, "For Tamsin and helpers. With it you can spotlight a statement for the whole class and see everyone\u2019s flips."));
    var f = h("form"), inp = h("input"); inp.type = "password"; inp.placeholder = "Passphrase"; inp.autocomplete = "current-password";
    var go = h("button", "btn", "Open host mode"); go.type = "submit"; var msg = h("p", "msg", "");
    f.appendChild(inp); f.appendChild(go); f.appendChild(msg); card.appendChild(f);
    setTimeout(function () { inp.focus(); }, 50);
    if (store.hostEvent) store.hostEvent("opened");      // quiet log: someone found the real rock
    f.addEventListener("submit", function (e) {
      e.preventDefault(); go.disabled = true; msg.className = "msg"; msg.textContent = "Checking\u2026";
      store.hostLogin(inp.value).then(function (ok) {
        if (store.hostEvent) store.hostEvent("tried", ok);   // only whether it worked, never what was typed
        go.disabled = false;
        if (!ok) { msg.className = "msg err"; msg.textContent = "That passphrase didn\u2019t match."; return; }
        hostPass = inp.value; sessionStorage.setItem(HOSTKEY, hostPass);
        card.parentNode.remove(); drawHostBar(); drawSpot(); if (selected) render();
      }, function () { go.disabled = false; msg.className = "msg err"; msg.textContent = "Couldn\u2019t reach the game\u2019s database."; });
    });
  }
  function changePass() {
    var card = modal("Change passphrase");
    var f = h("form"), a = h("input"), b = h("input"); a.type = b.type = "password";
    a.placeholder = "Current passphrase"; b.placeholder = "New passphrase (5+ characters)";
    var go = h("button", "btn", "Change it"); go.type = "submit"; var msg = h("p", "msg", "");
    [a, b, go, msg].forEach(function (x) { f.appendChild(x); }); card.appendChild(f);
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      if (b.value.length < 5) { msg.className = "msg err"; msg.textContent = "Use at least 5 characters."; return; }
      store.hostChangePass(a.value, b.value).then(function (ok) {
        if (!ok) { msg.className = "msg err"; msg.textContent = "The current passphrase didn\u2019t match."; return; }
        hostPass = b.value; sessionStorage.setItem(HOSTKEY, hostPass);
        msg.className = "msg ok"; msg.textContent = "Changed. Share the new one only with helpers.";
      });
    });
  }
  /* Private call notes: Fireflies summaries (and transcripts, when stored) for
     the host only. They live in a locked table and come back only with the passphrase. */
  function callNotes() {
    var card = modal("Call notes");
    var msg = h("p", "msg", "Loading\u2026"); card.appendChild(msg);
    store.hostDocs(hostPass).then(function (list) {
      if (!list) { msg.className = "msg err"; msg.textContent = "Host mode expired. Open it again."; return; }
      msg.textContent = list.length ? "Private to host mode. Summaries are written by Fireflies." : "No call notes yet.";
      list.forEach(function (d) {
        var box = h("div", "callnote");
        box.appendChild(h("b", null, new Date(d.call_date + "T12:00:00").toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) + " \u00b7 " + d.title));
        String(d.summary || "").split(/\n\n+/).forEach(function (para) { box.appendChild(h("p", null, para)); });
        var row = h("div", "callrow");
        if (d.fireflies_url) {
          var a = h("a", null, "Open recording in Fireflies \u2197"); a.href = d.fireflies_url; a.target = "_blank"; a.rel = "noopener";
          row.appendChild(a);
        }
        if (d.has_transcript) {
          var tb = h("button", null, "Read transcript"); tb.type = "button";
          tb.addEventListener("click", function () {
            tb.disabled = true; tb.textContent = "Loading\u2026";
            store.hostTranscript(hostPass, d.id).then(function (t) {
              tb.remove(); var pre = h("div", "transcript", t || "Not available."); box.appendChild(pre);
            });
          });
          row.appendChild(tb);
        }
        box.appendChild(row);
        card.appendChild(box);
      });
    }, function () { msg.className = "msg err"; msg.textContent = "Couldn\u2019t reach the game\u2019s database."; });
  }
  function flipReport() {
    var card = modal("How the class is flipping");
    var rows = nodes.filter(function (n) { return n.kind === "q" && n.data.lens; })
      .map(function (n) { return { n: n, f: FLIPS[n.id] || [] }; })
      .sort(function (a, b) { return b.f.length - a.f.length; });
    var total = rows.reduce(function (s, r) { return s + r.f.length; }, 0);
    card.appendChild(h("p", null, total + " flip" + (total === 1 ? "" : "s") + " so far. Tap a statement to spotlight it for everyone."));
    var ul = h("ul", "hostlist");
    rows.forEach(function (r) {
      var li = h("li"), b = h("button"); b.type = "button";
      b.appendChild(h("span", "ct", String(r.f.length)));
      b.appendChild(h("span", null, r.n.data.text));
      b.addEventListener("click", function () { card.parentNode.remove(); select(r.n, true); });
      li.appendChild(b);
      r.f.slice(-3).forEach(function (x) { li.appendChild(h("q", null, (x.name ? x.name + ": " : "") + x.body)); });
      ul.appendChild(li);
    });
    card.appendChild(ul);
  }
  // spotlight control inside a statement's panel
  function hostBox(n) {
    if (!hostPass || n.kind !== "q") return null;
    var box = h("div", "hostbox"), on = spot && spot.spotlight === n.id && spotNode();
    box.appendChild(h("span", "sub-eyebrow", "Host"));
    var note = h("input"); note.maxLength = 280; note.placeholder = "Optional note for the class, e.g. \u201cFlip this one with me\u201d";
    if (on && spot.spotlight_note) note.value = spot.spotlight_note;
    var go = h("button", "btn", on ? "\u2726 Update spotlight" : "\u2726 Spotlight this for the class"); go.type = "button";
    var msg = h("p", "msg", on ? "This is spotlighted for everyone right now." : "Everyone with the game open sees a banner within about 20 seconds.");
    go.addEventListener("click", function () {
      go.disabled = true;
      store.hostSpotlight(hostPass, n.id, note.value.trim()).then(function (ok) {
        go.disabled = false;
        if (!ok) { msg.className = "msg err"; msg.textContent = "Host mode expired. Open it again with ?host."; return; }
        return pollSpot().then(function () { drawHostBar(); msg.className = "msg ok"; msg.textContent = "Spotlighted for everyone."; go.textContent = "\u2726 Update spotlight"; });
      });
    });
    box.appendChild(note); box.appendChild(go); box.appendChild(msg);
    return box;
  }
  if (hostPass) store.hostLogin(hostPass).then(function (ok) { if (!ok) { hostPass = ""; sessionStorage.removeItem(HOSTKEY); } drawHostBar(); drawSpot(); });
  if (/[?&]host\b/.test(location.search) && !hostPass) setTimeout(hostLogin, 600);
  if (store.shared) setInterval(function () { if (!document.hidden) pollSpot(); }, 15000);

  function openFromHash() {
    var m = location.hash.match(/^#(q|b|r)=([\w-]+)/);
    if (m && byId[m[1] + ":" + m[2]]) select(byId[m[1] + ":" + m[2]], true);
  }
  // a share link opened while the map is already up (a pasted #r=, or Back)
  window.addEventListener("hashchange", openFromHash);
  var known = localStorage.getItem("qmap:name");
  if (known) store.drafts(known).then(function (ds) { if (ds.length) { var k = known.trim().split(/\s+/)[0]; showPill(k.charAt(0).toUpperCase() + k.slice(1), ds); } });
  lensGlow(); refold(true);
  store.list().then(function (rs) { ingest(rs, false); return store.links().then(ingestLinks, function () {}); })
    .catch(function () { modeEl.hidden = false; modeEl.textContent = "Couldn\u2019t load replies right now"; })
    .then(openFromHash)
    .then(pollSpot)
    .then(function () {
      if (tour) drawBar();
      else if (!location.hash && !localStorage.getItem("qmap:started")) showChooser();
      if (!tour) setTimeout(introZoom, 1400);
    });
  if (store.shared) setInterval(function () {
    if (document.hidden) return;
    store.list().then(function (rs) {
      // refresh the open panel only if new replies landed and nobody is typing
      var changed = ingest(rs, true);
      return store.links().then(function (ls) {
        if ((ingestLinks(ls) || changed) && selected && !panel.contains(document.activeElement)) render();
      });
    }).catch(function () {});
  }, 20000);
})();
