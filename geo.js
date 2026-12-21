/* Mouse's version: "The Geometry of Assumptions", an idea from Mouse.
   Instead of only agreeing or disagreeing, you sketch WHERE an assumption
   holds: a 5x5 grid with scale across (me -> planet) and time going up
   (a moment -> deep time). The edge of your shading is the threshold where
   it breaks down. Perspective and context are a line of words each.
   Started as "Mouse's version" (?mouse=1); now part of the main game. */
window.QGeo = (function () {
  "use strict";
  var on = true; // merged into the main game (Dec 20); ?mouse=1 links still work
  // Labels follow Mouse's infographic (assets/geometry-of-assumptions.jpg)
  var SCALE = ["individual", "group", "society", "ecosystem", "planet"];
  var TIME = ["a moment", "years", "generations", "centuries", "deep time"];
  /* Each square cycles: blank -> holds -> conditional -> reverses -> unknown -> blank.
     Saved as geometry.cells (holds; older answers only have these), .cond, .rev, .unk */
  var STATES = [
    { k: "h", key: "cells", label: "Holds", hint: "it\u2019s valid here" },
    { k: "c", key: "cond", label: "Conditional", hint: "holds under certain circumstances" },
    { k: "r", key: "rev", label: "Reverses", hint: "the opposite may be truer here" },
    { k: "u", key: "unk", label: "Unknown", hint: "not enough information to say" }
  ];
  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function marks(geo) {
    var m = {};
    STATES.forEach(function (st) { ((geo && geo[st.key]) || []).forEach(function (c) { m[c] = st.k; }); });
    return m;
  }
  function name(k) { for (var i = 0; i < STATES.length; i++) if (STATES[i].k === k) return STATES[i].label; return "blank"; }

  function grid(m, cls, onTap) {
    var wrap = h("div", "geo-grid " + (cls || ""));
    m = m || {};
    for (var t = 4; t >= 0; t--) {
      for (var s = 0; s < 5; s++) {
        var key = s + "," + t, c = h(onTap ? "button" : "span", "cell" + (m[key] ? " st-" + m[key] : ""));
        c.dataset.k = key;
        c.title = SCALE[s] + ", " + TIME[t] + (m[key] ? ": " + name(m[key]).toLowerCase() : "");
        if (onTap) { c.type = "button";
          c.setAttribute("aria-label", SCALE[s] + ", over " + TIME[t] + ": " + name(m[key]).toLowerCase());
          c.addEventListener("click", function () { onTap(this); }); }
        wrap.appendChild(c);
      }
    }
    return wrap;
  }
  function axes(g, big) {
    var box = h("div", "geo" + (big ? " big" : ""));
    var y = h("div", "geo-y"); y.appendChild(h("span", null, TIME[4])); y.appendChild(h("span", null, "time")); y.appendChild(h("span", null, TIME[0]));
    var x = h("div", "geo-x"); x.appendChild(h("span", null, SCALE[0])); x.appendChild(h("span", null, "scale")); x.appendChild(h("span", null, SCALE[4]));
    box.appendChild(y); box.appendChild(g); box.appendChild(h("span")); box.appendChild(x);
    return box;
  }
  function legend(withHints) {
    var ul = h("ul", "geo-legend");
    STATES.forEach(function (st) {
      var li = h("li"); li.appendChild(h("i", "st-" + st.k));
      li.appendChild(h("b", null, st.label));
      if (withHints) li.appendChild(document.createTextNode(" " + st.hint));
      ul.appendChild(li);
    });
    return ul;
  }
  function howItWorks() {
    var d = h("details", "geo-how");
    d.appendChild(h("summary", null, "How it works"));
    var a = h("a"); a.href = "assets/geometry-of-assumptions.jpg"; a.target = "_blank"; a.rel = "noopener";
    var img = h("img"); img.src = "assets/geometry-of-assumptions.jpg"; img.loading = "lazy";
    img.alt = "The Geometry of Assumptions: shade a 5 by 5 grid of time (a moment to deep time) by scale (individual to planet) to show where an assumption holds, is conditional, reverses, or is unknown. Layer everyone's grids to see where the group agrees and differs.";
    a.appendChild(img); d.appendChild(a);
    d.appendChild(h("p", "geo-help", "Infographic by Mouse. Tap it to open it full size."));
    return d;
  }

  /* The optional picker inside the answer form. get() returns the geometry or null. */
  function picker() {
    var d = h("details", "geo-pick");
    d.appendChild(h("summary", null, "Where does it hold? (optional)"));
    d.appendChild(h("p", "geo-help", "Tap a square to mark it. Tap again to change it: holds, conditional, reverses, unknown, then blank. Where your shading stops is where it breaks down. (The Geometry of Assumptions, an idea from Mouse.)"));
    d.appendChild(legend(true));
    var cur = {}, order = ["", "h", "c", "r", "u"];
    var g = grid({}, "pick", function (c) {
      var k = c.dataset.k, nx = order[(order.indexOf(cur[k] || "") + 1) % order.length];
      if (nx) cur[k] = nx; else delete cur[k];
      c.className = "cell" + (nx ? " st-" + nx : "");
      var p = k.split(",");
      c.setAttribute("aria-label", SCALE[+p[0]] + ", over " + TIME[+p[1]] + ": " + name(nx).toLowerCase());
    });
    d.appendChild(axes(g, true));
    d.appendChild(howItWorks());
    var per = h("input"); per.maxLength = 200; per.placeholder = "Perspective: from whose view is it true?";
    var ctx = h("input"); ctx.maxLength = 200; ctx.placeholder = "Context: under what conditions?";
    d.appendChild(per); d.appendChild(ctx);
    d.get = function () {
      var o = {};
      STATES.forEach(function (st) {
        var list = Object.keys(cur).filter(function (k) { return cur[k] === st.k; });
        if (list.length) o[st.key] = list;
      });
      if (per.value.trim()) o.perspective = per.value.trim();
      if (ctx.value.trim()) o.context = ctx.value.trim();
      return Object.keys(o).length ? o : null;
    };
    return d;
  }
  function any(geo) { return STATES.some(function (st) { return geo && geo[st.key] && geo[st.key].length; }); }
  /* Under someone's answer */
  function show(geo) {
    var box = h("div", "geo-show");
    if (any(geo)) box.appendChild(axes(grid(marks(geo), "mini"), false));
    var words = h("div", "geo-words");
    if (geo.perspective) { var p = h("p"); p.appendChild(h("b", null, "Perspective: ")); p.appendChild(document.createTextNode(geo.perspective)); words.appendChild(p); }
    if (geo.context) { var q = h("p"); q.appendChild(h("b", null, "Context: ")); q.appendChild(document.createTextNode(geo.context)); words.appendChild(q); }
    if (words.childNodes.length) box.appendChild(words);
    return box;
  }
  /* On a question: everyone's grids layered. Each square takes the color most
     people gave it, stronger the more of them agree. */
  function heat(answers) {
    var count = {}, n = 0;
    answers.forEach(function (a) {
      var g = a.geometry; if (!any(g)) return; n++;
      var m = marks(g);
      Object.keys(m).forEach(function (c) { var o = count[c] = count[c] || {}; o[m[c]] = (o[m[c]] || 0) + 1; });
    });
    if (!n) return null;
    var box = h("div", "geo-heat");
    box.appendChild(h("span", "sub-eyebrow", "Where the class says it holds"));
    var g = grid({}, "mini heat");
    [].forEach.call(g.children, function (c) {
      var k = c.dataset.k, o = count[k];
      var p = k.split(","), where = SCALE[+p[0]] + ", " + TIME[+p[1]];
      if (!o) { c.title = where + ": nobody marked it"; return; }
      var top = null, best = 0;
      STATES.forEach(function (st) { if ((o[st.k] || 0) > best) { best = o[st.k]; top = st.k; } });
      c.classList.add("st-" + top);
      c.style.opacity = (.3 + .7 * best / n).toFixed(2);
      c.title = where + ": " + STATES.filter(function (st) { return o[st.k]; }).map(function (st) { return o[st.k] + " " + st.label.toLowerCase(); }).join(", ");
    });
    box.appendChild(axes(g, false));
    box.appendChild(legend(false));
    box.appendChild(h("p", "geo-help", n + (n === 1 ? " person has" : " people have") + " sketched this. Each square shows the most common answer; stronger color means more people agree."));
    return box;
  }
  return { on: on, picker: picker, show: show, heat: heat };
})();
