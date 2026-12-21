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

  function open(opts) {
    if (opts && opts.flips) flipCount = opts.flips;
    if (!box) build();
    draw();
    box.hidden = false;
    document.body.classList.add("netopen");
  }
  function close() { if (box) box.hidden = true; document.body.classList.remove("netopen"); }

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
      all.textContent = anyOff ? "\u21c4 Flip it back" : "\u21c4 Flip the whole network";
    });
    bar.appendChild(counter); bar.appendChild(all);
    box.appendChild(bar);
    info = h("div", "qnet-info"); info.hidden = true;
    box.appendChild(info);
    box.appendChild(h("p", "qnet-note", "The lines are for wandering, not a cause-and-effect model. From Tamsin\u2019s Living Design Lab."));
    document.body.appendChild(box);
    addEventListener("resize", function () { if (!box.hidden) draw(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !box.hidden) close(); });
  }

  function draw() {
    svg.textContent = ""; items = [];
    var tall = innerWidth < 760;
    var W = tall ? 400 : 1000, H = tall ? 1190 : 640;
    box.classList.toggle("tallv", tall);
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    var gLines = el("g", { "class": "lines" }), gNodes = el("g");
    svg.appendChild(gLines); svg.appendChild(gNodes);
    // column (wide) or row band (tall) positions
    function col(i, n, band) {
      if (!tall) { var xs = [110, 400, 690, 900]; return { x: xs[band], y: 60 + (H - 120) * (n === 1 ? .5 : i / (n - 1)) }; }
      if (band === 0) return { x: 72 + 128 * i, y: 82 };
      if (band === 1) return { x: 200, y: 245 + i * 86 };
      return { x: 70, y: 890 + i * 64 };
    }
    var A = ASSUME.map(function (d, i) { return mk("as", i, d, col(i, 3, 0)); });
    var S = SEVER.map(function (d, i) { return mk("sv", i, d, col(i, 7, 1)); });
    var P = PENTAD.map(function (d, i) { return mk("pe", i, d, col(i, 5, tall ? 2 : 2)); });
    // faint wandering lines between bands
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
      var it = { kind: kind, i: i, d: d, p: p, key: kind + i };
      var g = el("g", { "class": "nn " + kind, tabindex: "0", role: "button", transform: "translate(" + p.x + " " + p.y + ")" });
      it.g = g;
      if (kind === "sv") {
        // a generous invisible tap area, so the gap in the middle is tappable too
        g.appendChild(el("rect", { x: -80, y: -34, width: 160, height: 66, fill: "transparent" }));
        // a severed pair: two halves with a gap that closes when restored
        it.l = el("line", { "class": "half", x1: -26, y1: 0, x2: -6, y2: 0 });
        it.r = el("line", { "class": "half", x1: 6, y1: 0, x2: 26, y2: 0 });
        g.appendChild(it.l); g.appendChild(it.r);
        g.appendChild(el("circle", { "class": "dot", cx: -28, cy: 0, r: 6 }));
        g.appendChild(el("circle", { "class": "dot", cx: 28, cy: 0, r: 6 }));
        var t1 = el("text", { "class": "nl", y: tall ? -14 : -16, "text-anchor": "middle" }); g.appendChild(t1); it.t = t1;
        var t2 = el("text", { "class": "ns", y: tall ? 22 : 24, "text-anchor": "middle" }); g.appendChild(t2); it.t2 = t2;
      } else {
        var r = kind === "as" ? 30 : 20;
        g.appendChild(el("circle", { "class": "halo", r: r * 1.9 }));
        it.c = el("circle", { "class": "core", r: r }); g.appendChild(it.c);
        var tt = el("text", tall && kind === "pe" ? { "class": "nl", x: r + 22, y: 6, "text-anchor": "start" } : { "class": "nl", y: r + 18, "text-anchor": "middle" }); g.appendChild(tt); it.t = tt;
      }
      function act() { state[it.key] = !state[it.key]; save(); turn(it); count(); show(it); }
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
    }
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
  return { open: open, close: close };
})();
