/* Mouse's version: "The Geometry of Assumptions", an idea from Mouse.
   Instead of only agreeing or disagreeing, you sketch WHERE an assumption
   holds: a 5x5 grid with scale across (me -> planet) and time going up
   (a moment -> deep time). The edge of your shading is the threshold where
   it breaks down. Perspective and context are a line of words each.
   Turned on with ?mouse=1 (the little mouse button in the corner). */
window.QGeo = (function () {
  "use strict";
  var on = /[?&]mouse=1\b/.test(location.search);
  var SCALE = ["me", "household", "community", "nation", "planet"];
  var TIME = ["a moment", "a year", "a lifetime", "generations", "deep time"];
  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  // the corner button
  function toggleUrl() {
    var u = new URL(location.href);
    if (on) u.searchParams.delete("mouse"); else u.searchParams.set("mouse", "1");
    u.hash = ""; return u.toString();
  }
  var b = h("a", "mousebtn", on ? "\u2190 Tamsin\u2019s version" : "\ud83d\udc2d");
  b.href = toggleUrl();
  b.title = on ? "Back to Tamsin\u2019s version" : "Try Mouse\u2019s version: the Geometry of Assumptions";
  b.setAttribute("aria-label", b.title);
  document.body.appendChild(b);
  if (on) {
    document.body.classList.add("mouse-mode");
    var head = document.querySelector(".qhead .eyebrow");
    if (head) head.textContent = "Mouse\u2019s version";
    var p = document.querySelector(".qhead p");
    if (p) p.innerHTML = "Same game, plus Mouse\u2019s idea: when you answer, sketch <i>where</i> an assumption holds, by scale and by time.";
  }

  function grid(cells, cls, onTap) {
    var wrap = h("div", "geo-grid " + (cls || ""));
    var set = {}; (cells || []).forEach(function (c) { set[c] = 1; });
    for (var t = 4; t >= 0; t--) {
      for (var s = 0; s < 5; s++) {
        var key = s + "," + t, c = h(onTap ? "button" : "span", "cell" + (set[key] ? " on" : ""));
        if (onTap) { c.type = "button"; c.dataset.k = key; c.setAttribute("aria-pressed", String(!!set[key]));
          c.setAttribute("aria-label", "holds for " + SCALE[s] + ", over " + TIME[t]);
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

  /* The optional picker inside the answer form. get() returns the geometry or null. */
  function picker() {
    var d = h("details", "geo-pick");
    d.appendChild(h("summary", null, "Where does it hold? (optional)"));
    d.appendChild(h("p", "geo-help", "Tap the squares where this is true for you. Where your shading stops is where it breaks down."));
    var cells = {};
    var g = grid([], "pick", function (c) { var k = c.dataset.k; cells[k] = !cells[k]; c.classList.toggle("on", cells[k]); c.setAttribute("aria-pressed", String(cells[k])); });
    d.appendChild(axes(g, true));
    var per = h("input"); per.maxLength = 200; per.placeholder = "Perspective: from whose view is it true?";
    var ctx = h("input"); ctx.maxLength = 200; ctx.placeholder = "Context: under what conditions?";
    d.appendChild(per); d.appendChild(ctx);
    d.get = function () {
      var list = Object.keys(cells).filter(function (k) { return cells[k]; });
      var o = {};
      if (list.length) o.cells = list;
      if (per.value.trim()) o.perspective = per.value.trim();
      if (ctx.value.trim()) o.context = ctx.value.trim();
      return Object.keys(o).length ? o : null;
    };
    return d;
  }
  /* Under someone's answer */
  function show(geo) {
    var box = h("div", "geo-show");
    if (geo.cells && geo.cells.length) box.appendChild(axes(grid(geo.cells, "mini"), false));
    var words = h("div", "geo-words");
    if (geo.perspective) { var p = h("p"); p.appendChild(h("b", null, "Perspective: ")); p.appendChild(document.createTextNode(geo.perspective)); words.appendChild(p); }
    if (geo.context) { var q = h("p"); q.appendChild(h("b", null, "Context: ")); q.appendChild(document.createTextNode(geo.context)); words.appendChild(q); }
    if (words.childNodes.length) box.appendChild(words);
    return box;
  }
  /* On a question: everyone's grids stacked into one heat map */
  function heat(answers) {
    var count = {}, n = 0;
    answers.forEach(function (a) { var g = a.geometry; if (!g || !g.cells || !g.cells.length) return; n++; g.cells.forEach(function (c) { count[c] = (count[c] || 0) + 1; }); });
    if (!n) return null;
    var box = h("div", "geo-heat");
    box.appendChild(h("span", "sub-eyebrow", "Where the class says it holds"));
    var g = grid([], "mini heat");
    [].forEach.call(g.children, function (c, i) {
      var t = 4 - Math.floor(i / 5), s = i % 5, k = count[s + "," + t] || 0;
      c.style.opacity = k ? (.25 + .75 * k / n).toFixed(2) : "";
      if (k) c.classList.add("on");
      c.title = k + " of " + n + ": " + SCALE[s] + ", " + TIME[t];
    });
    box.appendChild(axes(g, false));
    box.appendChild(h("p", "geo-help", n + (n === 1 ? " person has" : " people have") + " sketched this. Darker means more agree it holds there."));
    return box;
  }
  return { on: on, picker: picker, show: show, heat: heat };
})();
