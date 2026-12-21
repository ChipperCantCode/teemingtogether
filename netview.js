/* Flip the network (Tamsin's experiment 2, Dec 21).
   One picture of how the pieces of her Living Design lens relate: three
   inherited assumptions, the seven severances, the structures they leave behind,
   and the Parasitic Pentad. Tap any piece to turn it over: assumptions flip to
   their living alternative, severed pairs rejoin, the Pentad becomes Teeming.
   Or flip the whole network at once and watch it change.
   The lines are for wandering, not a causal model (her packet is clear on that).
   Content: Tamsin's Conceptual Source Brief (current Lab teaching versions). */
window.QNet = (function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var ASSUME = [
    { id: "perfectibility", a: "Perfectibility", b: "Possibility", ga: "There is a correct endpoint.", gb: "Unique capacities unfold in particular places.", ask: "Who decides what better means?" },
    { id: "human-flaw", a: "Human Flaw", b: "Human Potential", ga: "People require correction and control.", gb: "Capacities emerge in developmental conditions.", ask: "What conditions cultivate our different capacities?" },
    { id: "separation", a: "Separation", b: "Belonging", ga: "Humans stand outside nature and can manage it as a resource.", gb: "We participate in nested living systems.", ask: "What are we part of, and what sustains us?" }
  ];
  var SEVER = [
    { x: "Land", y: "people", s: "Land becomes property", ask: "What relationship or responsibility survives a change in ownership?" },
    { x: "Humans", y: "nature", s: "Nature becomes a resource", ask: "Can we belong without making other life justify its usefulness?" },
    { x: "Individuals", y: "community", s: "People become independent economic units", ask: "What capacities emerge only through relationships?" },
    { x: "Spirit", y: "matter", s: "The material world becomes desacralized", ask: "What is not available for appropriation?" },
    { x: "Governance", y: "responsibility", s: "Authority becomes separable from stewardship", ask: "Who is accountable to the relationships that sustain a commons?" },
    { x: "Economy", y: "ecology", s: "Wealth becomes separable from living vitality", ask: "What forms of wealth are regenerated or depleted by a transaction?" },
    { x: "Justice", y: "relationship", s: "Punishment displaces relational restoration", ask: "What would repair require, and how can people remain safe?" }
  ];
  var PENTAD = [
    { a: "Hijacked Purpose", b: "Shared Purpose" },
    { a: "Gated Gardens", b: "Community Gardening" },
    { a: "Fractured Intelligence", b: "Collective Intelligence" },
    { a: "Enforced Obedience", b: "Swarm Creativity" },
    { a: "Extraction & Waste", b: "Distributed Foraging & Upcycling" }
  ];
  function el(tag, at) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); return e; }
  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  var state = {}; try { state = JSON.parse(localStorage.getItem("qmap:net") || "{}"); } catch (e) {}
  function save() { try { localStorage.setItem("qmap:net", JSON.stringify(state)); } catch (e) {} }

  var box, svg, info, counter, items = [], flipCount = function () { return {}; };
  // Mouse's "Geography of Belief": closer means more connected. Restored pieces
  // draw together around the flipped beliefs; severed ones drift apart.
  var geo = true; try { geo = localStorage.getItem("qmap:netgeo") !== "0"; } catch (e) {}
  var lines = [], raf = 0, geoBtn, geoNote;

  function open(opts) {
    if (opts && opts.flips) flipCount = opts.flips;
    if (opts && opts.onClose) onClose = opts.onClose;
    if (!box) build();
    box.hidden = false;   // visible first, so label sizes can be measured
    draw();
    document.body.classList.add("netopen");
  }
  var onClose = null;
  function close() { if (box) box.hidden = true; document.body.classList.remove("netopen"); cancelAnimationFrame(raf); raf = 0; if (onClose) onClose(); }
  // the beliefs this person has flipped here, so the main map can glow the statements that lean on them
  function flipped() { return ASSUME.filter(function (d, i) { return state["as" + i]; }).map(function (d) { return d.id; }); }

  function build() {
    box = h("div", "qnet"); box.hidden = true;
    var head = h("div", "qnet-head");
    var t = h("div");
    t.appendChild(h("span", "eyebrow", "Tamsin\u2019s Flip \u00b7 the whole network"));
    t.appendChild(h("h2", null, "How the pieces hold each other up"));
    head.appendChild(t);
    var x = h("button", "qnet-x", "\u00d7"); x.type = "button"; x.setAttribute("aria-label", "Back to the map");
    x.addEventListener("click", close);
    head.appendChild(x);
    box.appendChild(head);
    box.appendChild(h("p", "qnet-lede", "Assumptions shape the conditions we create, and those conditions grow behaviors that seem to prove the assumption. Tap any piece to turn it over, or flip the whole network."));
    svg = el("svg", { "class": "qnet-svg", role: "group", "aria-label": "The network of assumptions, severances and the Pentad" });
    box.appendChild(svg);
    var bar = h("div", "qnet-bar");
    counter = h("span", "qnet-count", "");
    var all = h("button", "qnet-all", "\u21c4 Flip the whole network"); all.type = "button";
    all.addEventListener("click", function () {
      var anyOff = items.some(function (it) { return !state[it.key]; });
      items.forEach(function (it, i) { setTimeout(function () { state[it.key] = anyOff; paint(it); count(); }, i * 90); });
      setTimeout(save, items.length * 90 + 50);
      if (geo) items.forEach(function (it, i) { setTimeout(kick, i * 90 + 20); });
      all.textContent = anyOff ? "\u21c4 Flip it back" : "\u21c4 Flip the whole network";
    });
    geoBtn = h("button", "qnet-geo", ""); geoBtn.type = "button";
    geoBtn.addEventListener("click", function () {
      geo = !geo; try { localStorage.setItem("qmap:netgeo", geo ? "1" : "0"); } catch (e) {}
      draw();
    });
    bar.appendChild(counter); bar.appendChild(all); bar.appendChild(geoBtn);
    box.appendChild(bar);
    geoNote = h("p", "qnet-geonote", "Geography of Belief, Mouse\u2019s idea: closer means more connected. Restore a relationship and watch the map reorganize around it.");
    box.appendChild(geoNote);
    info = h("div", "qnet-info"); info.hidden = true;
    box.appendChild(info);
    box.appendChild(h("p", "qnet-note", "The lines are for wandering, not a cause-and-effect model. From Tamsin\u2019s Living Design Lab."));
    document.body.appendChild(box);
    addEventListener("resize", function () { if (!box.hidden) draw(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !box.hidden) close(); });
  }

  function draw() {
    svg.textContent = ""; items = []; lines = [];
    cancelAnimationFrame(raf); raf = 0;
    var tall = innerWidth < 760;
    var W = tall ? 400 : 1000, H = tall ? 1190 : 640;
    if (geo) { W = tall ? 560 : 1040; H = tall ? 1060 : 700; }
    box.classList.toggle("tallv", tall);
    box.classList.toggle("geo", geo);
    geoBtn.textContent = geo ? "\u2630 Tidy columns" : "\u25ce Geography of Belief";
    geoNote.hidden = !geo;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    var gLines = el("g", { "class": "lines" }), gNodes = el("g");
    svg.appendChild(gLines); svg.appendChild(gNodes);
    // column (wide) or row band (tall) positions
    function col(i, n, band) {
      if (geo) {
        // rings around the middle: beliefs inside as fixed landmarks, then severances, then patterns
        // beliefs in a small triangle in the middle; severances and patterns share the outer ring
        var cx = W / 2, cy = H / 2, a;
        if (band === 0) { a = -Math.PI / 2 + i * 2 * Math.PI / 3; return { x: cx + Math.cos(a) * (tall ? 105 : 120), y: cy + Math.sin(a) * (tall ? 110 : 85) }; }
        var slot = band === 1 ? [0, 2, 3, 5, 7, 8, 10][i] : [1, 4, 6, 9, 11][i];
        a = -Math.PI / 2 + slot * 2 * Math.PI / 12;
        return { x: cx + Math.cos(a) * 300, y: cy + Math.sin(a) * 300 };
      }
      if (!tall) { var xs = [110, 400, 690, 900]; return { x: xs[band], y: 60 + (H - 120) * (n === 1 ? .5 : i / (n - 1)) }; }
      if (band === 0) return { x: 72 + 128 * i, y: 82 };
      if (band === 1) return { x: 200, y: 245 + i * 86 };
      return { x: 70, y: 890 + i * 64 };
    }
    var A = ASSUME.map(function (d, i) { return mk("as", i, d, col(i, 3, 0)); });
    var S = SEVER.map(function (d, i) { return mk("sv", i, d, col(i, 7, 1)); });
    var P = PENTAD.map(function (d, i) { return mk("pe", i, d, col(i, 5, tall ? 2 : 2)); });
    // faint wandering lines between bands
    if (geo) {
      A.forEach(function (a) { S.concat(P).forEach(function (s) { link(a, s, "l1"); }); });
      S.forEach(function (s, i) { S.slice(i + 1).concat(P).forEach(function (p) { link(s, p, "l2"); }); });
      P.forEach(function (p, i) { P.slice(i + 1).forEach(function (q) { link(p, q, "l2"); }); });
      A.concat(S, P).forEach(function (it) { gNodes.appendChild(it.g); paint(it); });
      count(); dims = { W: W, H: H }; targets();
      items.forEach(function (it) { if (!state[it.key] || it.kind === "as") { it.x = it.tx; it.y = it.ty; } });
      kick();
      return;
    }
    function link(a, b, cls) { var e = el("path", { "class": cls }); gLines.appendChild(e); lines.push({ a: a, b: b, e: e }); }
    A.forEach(function (a) { S.forEach(function (s) { gLines.appendChild(curve(a.p, s.p, "l1")); }); });
    S.forEach(function (s) { P.forEach(function (p) { gLines.appendChild(curve(s.p, p.p, "l2")); }); });
    // band labels
    var labels = tall ? [["Beliefs", 26], ["Severances", 190], ["Patterns they grow", 835]] : [["Beliefs", 110], ["Severances", 400], ["Patterns they grow", 690]];
    labels.forEach(function (l) {
      var t = el("text", tall ? { x: 12, y: l[1], "class": "band" } : { x: l[1], y: 22, "class": "band", "text-anchor": "middle" });
      t.textContent = l[0]; svg.appendChild(t);
    });
    A.concat(S, P).forEach(function (it) { gNodes.appendChild(it.g); paint(it); });
    count();

    function mk(kind, i, d, p) {
      var it = { kind: kind, i: i, d: d, p: p, key: kind + i, x: p.x, y: p.y, vx: 0, vy: 0 };
      var g = el("g", { "class": "nn " + kind, tabindex: "0", role: "button", transform: "translate(" + p.x + " " + p.y + ")" });
      it.g = g;
      if (kind === "sv") {
        // a generous invisible tap area, so the gap in the middle is tappable too
        g.appendChild(el("rect", { x: -80, y: -34, width: 160, height: 66, fill: "transparent" }));
        // a severed pair: two halves with a gap that closes when restored
        it.l = el("line", { "class": "half", x1: -26, y1: 0, x2: -6, y2: 0 });
        it.r = el("line", { "class": "half", x1: 6, y1: 0, x2: 26, y2: 0 });
        // each half lives in its own group so the pair can drift apart in the geography
        it.gl = el("g", { "class": "side" }); it.gr = el("g", { "class": "side" });
        it.gl.appendChild(it.l); it.gr.appendChild(it.r);
        it.gl.appendChild(el("circle", { "class": "dot", cx: -28, cy: 0, r: 6 }));
        it.gr.appendChild(el("circle", { "class": "dot", cx: 28, cy: 0, r: 6 }));
        g.appendChild(it.gl); g.appendChild(it.gr);
        var t1 = el("text", { "class": "nl", y: tall ? -14 : -16, "text-anchor": "middle" }); g.appendChild(t1); it.t = t1;
        var t2 = el("text", { "class": "ns", y: tall ? 22 : 24, "text-anchor": "middle" }); g.appendChild(t2); it.t2 = t2;
      } else {
        var r = kind === "as" ? 30 : 20;
        g.appendChild(el("circle", { "class": "halo", r: r * 1.9 }));
        it.c = el("circle", { "class": "core", r: r }); g.appendChild(it.c);
        var tt = el("text", tall && kind === "pe" ? { "class": "nl", x: r + 22, y: 6, "text-anchor": "start" } : { "class": "nl", y: r + 18, "text-anchor": "middle" }); g.appendChild(tt); it.t = tt;
      }
      function act() { state[it.key] = !state[it.key]; save(); turn(it); count(); show(it); if (geo) kick(); }
      g.addEventListener("click", act);
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(); } });
      items.push(it);
      return it;
    }
  }
  function curve(a, b, cls) {
    var mx = (a.x + b.x) / 2;
    return el("path", { "class": cls, d: "M" + a.x + " " + a.y + "C" + mx + " " + a.y + " " + mx + " " + b.y + " " + b.x + " " + b.y });
  }
  function turn(it) {
    it.g.classList.add("turning");
    setTimeout(function () { paint(it); }, 260);
    setTimeout(function () { it.g.classList.remove("turning"); }, 560);
  }
  function wrap(text, max) {
    var words = text.split(" "), lines = [""];
    words.forEach(function (w) {
      var cur = lines[lines.length - 1];
      if (cur && (cur + " " + w).length > max && lines.length < 2) lines.push(w);
      else lines[lines.length - 1] = cur ? cur + " " + w : w;
    });
    return lines;
  }
  function paint(it) {
    var on = !!state[it.key], d = it.d;
    it.g.classList.toggle("on", on);
    if (it.kind === "as") it.t.textContent = on ? d.b : d.a;
    else if (it.kind === "pe") it.t.textContent = on ? d.b : d.a;
    else {
      it.t.textContent = d.x + " \u00b7 " + d.y;
      // restored: show Tamsin's living inquiry for this relationship, on two lines
      it.t2.textContent = "";
      it.t2.classList.toggle("inq", on);
      if (!on) it.t2.textContent = d.s;
      else wrap(d.ask, 36).forEach(function (line, i) {
        var ts = el("tspan", { x: 0, dy: i ? "1.25em" : "0" }); ts.textContent = line; it.t2.appendChild(ts);
      });
      it.l.setAttribute("x2", on ? 0 : -6); it.r.setAttribute("x1", on ? 0 : 6);
      // in the geography, a severed pair drifts apart; restored, it closes up
      var off = geo && !on ? 22 : 0;
      it.gl.style.transform = "translateX(" + -off + "px)"; it.gr.style.transform = "translateX(" + off + "px)";
    }
  }
  /* The geography. Beliefs sit in the middle as fixed landmarks. Pieces that are
     still severed sit spread out on the outer ring. Restored pieces leave the
     outer ring and gather together as one group on the inner ring, close to the
     beliefs and to each other. A final pass nudges labels apart so nothing
     overlaps, and every piece glides slowly to its new place. */
  var dims = { W: 1000, H: 680 };
  function kick(W, H) {
    if (W) dims = { W: W, H: H };
    targets();
    if (!raf) raf = requestAnimationFrame(step);
  }
  function ring(rx, ry, ang) { return { x: dims.W / 2 + Math.cos(ang) * rx, y: dims.H / 2 + Math.sin(ang) * ry }; }
  function targets() {
    var tall = dims.W < 700, TAU = Math.PI * 2;
    var outer = tall ? [175, 420] : [400, 280], inner = tall ? [130, 270] : [250, 185];
    var rest = items.filter(function (it) { return it.kind !== "as"; });
    rest.forEach(function (it) { it.ang = it.ang0 != null ? it.ang0 : (it.ang0 = Math.atan2(it.p.y - dims.H / 2, it.p.x - dims.W / 2)); });
    var on = rest.filter(function (it) { return state[it.key]; }), off = rest.filter(function (it) { return !state[it.key]; });
    off.forEach(function (it) { var q = ring(outer[0], outer[1], it.ang); it.tx = q.x; it.ty = q.y; });
    if (on.length) {
      var sx = 0, sy = 0;
      on.forEach(function (it) { sx += Math.cos(it.ang); sy += Math.sin(it.ang); });
      var mean = Math.abs(sx) + Math.abs(sy) < .3 ? -Math.PI / 2 : Math.atan2(sy, sx);
      var rel = function (it) { var d = it.ang - mean; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };
      on.sort(function (a, b) { return rel(a) - rel(b); });
      var step = Math.min(TAU / on.length, .52);
      on.forEach(function (it, j) { var q = ring(inner[0], inner[1], mean + (j - (on.length - 1) / 2) * step); it.tx = q.x; it.ty = q.y; });
    }
    items.forEach(function (it) {
      if (it.kind === "as") { it.tx = it.p.x; it.ty = it.p.y; }
      var bb = it.g.getBBox ? it.g.getBBox() : { x: -80, y: -30, width: 160, height: 60 };
      it.bx = bb.x - 6; it.by = bb.y - 4; it.bw = bb.width + 12; it.bh = bb.height + 8;
    });
    // nudge apart any label boxes that would overlap
    for (var pass = 0; pass < 60; pass++) {
      var moved = false;
      for (var i = 0; i < items.length; i++) for (var j = i + 1; j < items.length; j++) {
        var a = items[i], b = items[j];
        var ox = Math.min(a.tx + a.bx + a.bw, b.tx + b.bx + b.bw) - Math.max(a.tx + a.bx, b.tx + b.bx);
        var oy = Math.min(a.ty + a.by + a.bh, b.ty + b.by + b.bh) - Math.max(a.ty + a.by, b.ty + b.by);
        if (ox <= 0 || oy <= 0) continue;
        moved = true;
        var fa = a.kind === "as" ? 0 : b.kind === "as" ? 1 : .5, fb = 1 - fa;
        if (oy < ox) { var dy = (b.ty >= a.ty ? 1 : -1) * (oy + 1); a.ty -= dy * fa; b.ty += dy * fb; }
        else { var dx = (b.tx >= a.tx ? 1 : -1) * (ox + 1); a.tx -= dx * fa; b.tx += dx * fb; }
      }
      items.forEach(function (it) {
        it.tx = Math.max(-it.bx, Math.min(dims.W - it.bx - it.bw, it.tx));
        it.ty = Math.max(-it.by, Math.min(dims.H - it.by - it.bh, it.ty));
      });
      if (!moved) break;
    }
  }
  function step() {
    raf = 0;
    if (!geo || !box || box.hidden) return;
    var left = 0;
    items.forEach(function (it) {
      var dx = it.tx - it.x, dy = it.ty - it.y;
      it.x += dx * .035; it.y += dy * .035;
      left = Math.max(left, Math.abs(dx), Math.abs(dy));
      it.g.setAttribute("transform", "translate(" + it.x.toFixed(1) + " " + it.y.toFixed(1) + ")");
    });
    lines.forEach(function (l) {
      var a = l.a, b = l.b, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      var qx = mx - (b.y - a.y) * .12, qy = my + (b.x - a.x) * .12;
      l.e.setAttribute("d", "M" + a.x.toFixed(1) + " " + a.y.toFixed(1) + "Q" + qx.toFixed(1) + " " + qy.toFixed(1) + " " + b.x.toFixed(1) + " " + b.y.toFixed(1));
      l.e.classList.toggle("strong", !!state[a.key] && !!state[b.key]);
    });
    if (left > .4) raf = requestAnimationFrame(step);
  }
  function count() {
    var n = items.filter(function (it) { return state[it.key]; }).length;
    var a = items.filter(function (it) { return it.kind === "as" && state[it.key]; }).length;
    var s = items.filter(function (it) { return it.kind === "sv" && state[it.key]; }).length;
    var p = items.filter(function (it) { return it.kind === "pe" && state[it.key]; }).length;
    counter.textContent = "Flipped " + a + " of 3 beliefs \u00b7 restored " + s + " of 7 \u00b7 " + p + " of 5 teeming";
    box.classList.toggle("teeming", n === items.length);
  }
  function show(it) {
    var d = it.d, on = !!state[it.key];
    info.textContent = "";
    if (it.kind === "as") {
      info.appendChild(h("b", null, on ? d.a + " \u2192 " + d.b : d.a));
      info.appendChild(h("p", null, on ? d.gb : d.ga));
      info.appendChild(h("p", "ask", d.ask));
      var fc = flipCount()[d.id] || 0;
      if (fc) info.appendChild(h("p", "class", "The class has flipped " + fc + (fc === 1 ? " statement" : " statements") + " that lean on " + d.a + "."));
    } else if (it.kind === "sv") {
      info.appendChild(h("b", null, (on ? "Restoring " : "Severed: ") + d.x.toLowerCase() + " and " + d.y));
      info.appendChild(h("p", null, on ? "No longer: " + d.s.charAt(0).toLowerCase() + d.s.slice(1) + "." : d.s + "."));
      info.appendChild(h("p", "class", "Living inquiry"));
      info.appendChild(h("p", "ask", d.ask));
    } else {
      info.appendChild(h("b", null, on ? d.a + " \u2192 " + d.b : d.a));
      info.appendChild(h("p", null, on ? "One of the five patterns of the Teeming Pentad." : "One of the five patterns of the Parasitic Pentad. Ask what a structure rewards, and whose agenda it serves."));
    }
    info.hidden = false;
  }
  return { open: open, close: close, flipped: flipped };
})();
