/* The "?" help button. Anyone can send a note; notes go to a private list
   (table help_requests) that visitors can add to but never read. */
(function () {
  "use strict";
  var db = window.QMAP_DB || {};
  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  var btn = h("button", "helpbtn", "?");
  btn.type = "button";
  btn.setAttribute("aria-label", "Ideas, bugs or questions");
  btn.title = "Ideas, bugs or questions";

  var box = h("div", "helpbox"); box.hidden = true;
  box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Help");
  var close = h("button", "helpclose", "×"); close.type = "button"; close.setAttribute("aria-label", "Close");
  var title = h("h3", null, "Ideas, bugs, questions?");
  var lede = h("p", null, "Got an idea for the map, spotted something broken, or stuck? Tell us. Feature ideas are very welcome. Your note is posted as a public issue on GitHub so it doesn\u2019t get lost. Your name and contact stay private unless you tick the box.");
  var form = h("form");
  var body = h("textarea"); body.required = true; body.maxLength = 4000; body.rows = 4;
  body.placeholder = "Your idea, or what happened and what you were trying to do";
  var name = h("input"); name.maxLength = 80; name.placeholder = "Your name (optional)";
  var contact = h("input"); contact.maxLength = 200; contact.placeholder = "Email or phone, for a reply (optional)";
  var pubLbl = h("label", "helppublic"), pub = h("input"); pub.type = "checkbox";
  pubLbl.append(pub, document.createTextNode(" Show my name and contact on the public issue (anyone online can see it)"));
  var send = h("button", "helpsend", "Send"); send.type = "submit";
  var msg = h("p", "helpmsg");
  form.append(body, name, contact, pubLbl, send, msg);
  box.append(close, title, lede, form);

  function open() {
    box.hidden = false; btn.setAttribute("aria-expanded", "true");
    try { if (!name.value) name.value = localStorage.getItem("qmap:name") || ""; } catch (e) {}
    body.focus();
  }
  function shut() { box.hidden = true; btn.setAttribute("aria-expanded", "false"); }
  btn.addEventListener("click", function () { box.hidden ? open() : shut(); });
  close.addEventListener("click", shut);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !box.hidden) shut(); });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var text = body.value.trim();
    if (!text) { body.focus(); return; }
    if (!db.url || !db.anonKey) { msg.textContent = "Help notes can't be sent from this copy of the page."; return; }
    send.disabled = true; msg.textContent = "Sending…";
    fetch(db.url + "/rest/v1/help_requests", {
      method: "POST",
      headers: { apikey: db.anonKey, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({
        room: db.room || "", body: text,
        name: name.value.trim() || null, contact: contact.value.trim() || null, share_public: pub.checked,
        page: location.href.slice(0, 500), device: navigator.userAgent.slice(0, 500)
      })
    }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      body.value = ""; contact.value = ""; pub.checked = false;
      msg.textContent = "Thanks! We got it.";
      setTimeout(function () { if (msg.textContent === "Thanks! We got it.") { msg.textContent = ""; shut(); } }, 2500);
    }).catch(function () {
      msg.textContent = "That didn't send. Please try again in a moment.";
    }).then(function () { send.disabled = false; });
  });

  // On the Assumption Game the Help link sits in the toolbar under the title, not as a bubble
  var bar = document.querySelector(".qhead .qtools");
  if (bar) { btn.textContent = "? Help"; btn.classList.add("inbar"); box.classList.add("top"); bar.appendChild(btn); document.body.append(box); }
  else document.body.append(btn, box);
})();
