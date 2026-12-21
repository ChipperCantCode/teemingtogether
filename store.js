/* Where replies are saved.

   Until a database is connected, replies are kept only in this browser
   (localStorage), so you can try the map but nobody else sees your replies.

   To share replies with the whole class, fill in QMAP_DB below with a
   Supabase project's URL and its public "anon" key. The key is meant to be
   public; the database's row rules decide what it can do (read and add
   replies only, never edit or delete). */
window.QMAP_DB = {
  url: "https://vpjgziycakdhbsmyetky.supabase.co",
  anonKey: "sb_publishable_-pwZ4GS6cjD24aTWdKGP4Q_BrDCRzqp", // public by design; row rules allow read + add only
  table: "responses",
  room: "teeming-2026-12-20" // groups replies, so the map can be reused for other calls
};

window.QStore = (function () {
  "use strict";
  var db = window.QMAP_DB;
  var shared = !!(db.url && db.anonKey);
  var LS = "qmap:" + db.room;

  function local() {
    try { return JSON.parse(localStorage.getItem(LS) || "[]"); } catch (e) { return []; }
  }
  function headers() {
    return { apikey: db.anonKey, "Content-Type": "application/json" };
  }

  return {
    shared: shared,
    /* All replies for this room, oldest first. */
    list: function () {
      if (!shared) return Promise.resolve(local());
      var u = db.url + "/rest/v1/" + db.table +
        "?select=id,question_id,parent_id,kind,name,stance,body,created_at&room=eq." + encodeURIComponent(db.room) +
        "&order=created_at.asc&limit=2000";
      return fetch(u, { headers: headers() }).then(function (r) {
        if (!r.ok) throw new Error("Could not load replies (" + r.status + ")");
        return r.json();
      });
    },
    /* r = {question_id, parent_id, kind, name, stance, body}. Resolves to the saved reply. */
    add: function (r) {
      var row = {
        room: db.room, question_id: r.question_id,
        parent_id: r.parent_id || null, kind: r.kind === "question" ? "question" : "answer",
        name: String(r.name || "").trim().slice(0, 40) || "Anonymous",
        stance: r.stance || null,
        body: String(r.body || "").trim().slice(0, 2000)
      };
      if (!shared) {
        row.id = "local-" + Date.now();
        row.created_at = new Date().toISOString();
        var all = local(); all.push(row);
        localStorage.setItem(LS, JSON.stringify(all));
        return Promise.resolve(row);
      }
      return fetch(db.url + "/rest/v1/" + db.table, {
        method: "POST",
        headers: Object.assign(headers(), { Prefer: "return=representation" }),
        body: JSON.stringify(row)
      }).then(function (res) {
        if (!res.ok) throw new Error("Could not save your reply (" + res.status + ")");
        return res.json();
      }).then(function (rows) { return rows[0]; });
    }
  };
})();
