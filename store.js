/* Where replies are saved.

   Until a database is connected, replies are kept only in this browser
   (localStorage), so you can try the map but nobody else sees your replies.

   To share replies with the whole class, fill in QMAP_DB below with a
   Supabase project's URL and its public "anon" key. The key is meant to be
   public; the database's row rules decide what it can do (read and add
   replies, never delete).

   Editing: each new reply gets a secret edit key that stays in the poster's
   browser. The database keeps only a SHA-256 fingerprint of it, and its
   edit_response function changes a reply only when the key matches. So people
   can fix their own replies from the browser they posted from, and nobody
   else's. */
window.QMAP_DB = {
  url: "https://vpjgziycakdhbsmyetky.supabase.co",
  anonKey: "sb_publishable_-pwZ4GS6cjD24aTWdKGP4Q_BrDCRzqp", // public by design; row rules allow read + add, edits need the reply's key
  table: "responses",
  room: "teeming-2026-12-20" // groups replies, so the map can be reused for other calls
};

window.QStore = (function () {
  "use strict";
  var db = window.QMAP_DB;
  var shared = !!(db.url && db.anonKey);
  var LS = "qmap:" + db.room, KEYS = "qmap:keys:" + db.room;
  var COLS = "id,question_id,parent_id,kind,name,stance,body,created_at,edited_at,source,source_at,geometry,flip,stance_on,origin";

  function local() {
    try { return JSON.parse(localStorage.getItem(LS) || "[]"); } catch (e) { return []; }
  }
  function keys() {
    try { return JSON.parse(localStorage.getItem(KEYS) || "{}"); } catch (e) { return {}; }
  }
  function saveKey(id, key) {
    var k = keys(); k[id] = key;
    try { localStorage.setItem(KEYS, JSON.stringify(k)); } catch (e) {}
  }
  function hex(buf) {
    return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
  }
  /* A random secret key and its SHA-256 fingerprint (null if this browser can't make one). */
  function newKey() {
    if (!(window.crypto && crypto.getRandomValues && crypto.subtle)) return Promise.resolve(null);
    var key = hex(crypto.getRandomValues(new Uint8Array(32)));
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(key))
      .then(function (d) { return { key: key, hash: hex(d) }; })
      .catch(function () { return null; });
  }
  function headers() {
    return { apikey: db.anonKey, "Content-Type": "application/json" };
  }
  function rpc(name, body) {
    return fetch(db.url + "/rest/v1/rpc/" + name, { method: "POST", headers: headers(), body: JSON.stringify(body) })
      .then(function (res) { if (!res.ok) throw new Error(name + " " + res.status); return res.json(); });
  }

  return {
    shared: shared,
    /* All replies for this room, oldest first. */
    list: function () {
      if (!shared) return Promise.resolve(local());
      var u = db.url + "/rest/v1/" + db.table +
        "?select=" + COLS + "&room=eq." + encodeURIComponent(db.room) +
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
        parent_id: r.parent_id || null, kind: r.kind === "question" ? "question" : r.kind === "flip" ? "flip" : "answer",
        name: String(r.name || "").trim().slice(0, 40) || "Anonymous",
        stance: r.stance || null,
        body: String(r.body || "").trim().slice(0, 2000)
      };
      if (r.geometry) row.geometry = r.geometry;
      if (r.flip) row.flip = r.flip;
      if (r.draft_id) { row.draft_id = r.draft_id; row.source = r.source || "call"; row.source_at = r.source_at || null; row.origin = r.origin || null; }
      if (!shared) {
        row.id = "local-" + Date.now();
        row.created_at = new Date().toISOString();
        var all = local(); all.push(row);
        localStorage.setItem(LS, JSON.stringify(all));
        return Promise.resolve(row);
      }
      var k = null;
      return newKey().then(function (nk) {
        k = nk;
        if (k) row.edit_hash = k.hash;
        return fetch(db.url + "/rest/v1/" + db.table + "?select=" + COLS, {
          method: "POST",
          headers: Object.assign(headers(), { Prefer: "return=representation" }),
          body: JSON.stringify(row)
        });
      }).then(function (res) {
        if (!res.ok) throw new Error("Could not save your reply (" + res.status + ")");
        return res.json();
      }).then(function (rows) {
        if (k && rows[0]) saveKey(rows[0].id, k.key);
        return rows[0];
      });
    },
    /* Paraphrased drafts of what someone with this first name said on the call
       (only ones not yet added). Resolves to [] when there are none. */
    drafts: function (name) {
      name = String(name || "").trim();
      if (!shared || !name) return Promise.resolve([]);
      return fetch(db.url + "/rest/v1/rpc/drafts_for", {
        method: "POST", headers: headers(),
        body: JSON.stringify({ p_room: db.room, p_name: name })
      }).then(function (res) { return res.ok ? res.json() : []; })
        .then(function (d) { return Array.isArray(d) ? d : []; })
        .catch(function () { return []; });
    },
    /* Hand-drawn trails between two nodes ("connect the nodes"). */
    links: function () {
      if (!shared) { try { return Promise.resolve(JSON.parse(localStorage.getItem(LS + ":links") || "[]")); } catch (e) { return Promise.resolve([]); } }
      return fetch(db.url + "/rest/v1/links?select=id,a,b,name,why,created_at&room=eq." + encodeURIComponent(db.room) + "&order=created_at.asc&limit=2000", { headers: headers() })
        .then(function (r) { return r.ok ? r.json() : []; });
    },
    /* l = {a, b, name, why}. Resolves to the saved trail. */
    addLink: function (l) {
      var row = { room: db.room, a: l.a, b: l.b, name: String(l.name || "").trim().slice(0, 40) || "Anonymous",
        why: String(l.why || "").trim().slice(0, 400) || null };
      if (!shared) {
        row.id = "local-" + Date.now(); row.created_at = new Date().toISOString();
        var all = []; try { all = JSON.parse(localStorage.getItem(LS + ":links") || "[]"); } catch (e) {}
        all.push(row); localStorage.setItem(LS + ":links", JSON.stringify(all));
        return Promise.resolve(row);
      }
      return fetch(db.url + "/rest/v1/links?select=id,a,b,name,why,created_at", {
        method: "POST", headers: Object.assign(headers(), { Prefer: "return=representation" }), body: JSON.stringify(row)
      }).then(function (res) {
        if (!res.ok) throw new Error("Could not save that trail (" + res.status + ")");
        return res.json();
      }).then(function (rows) { return rows[0]; });
    },
    /* Hide call drafts their owner doesn't want on the map (kept, not deleted). */
    dismissDrafts: function (name, ids) {
      if (!shared || !ids.length) return Promise.resolve(0);
      return fetch(db.url + "/rest/v1/rpc/dismiss_drafts", {
        method: "POST", headers: headers(),
        body: JSON.stringify({ p_room: db.room, p_name: String(name || "").trim(), p_ids: ids })
      }).then(function (res) { if (!res.ok) throw new Error("Couldn\u2019t hide that (" + res.status + ")"); return res.json(); });
    },
    /* Host mode. The passphrase is only ever checked inside the database. */
    hostState: function () {
      if (!shared) return Promise.resolve(null);
      return rpc("host_state", { p_room: db.room }).then(function (d) { return Array.isArray(d) ? d[0] || null : null; }, function () { return null; });
    },
    hostLogin: function (pass) {
      return rpc("host_login", { p_room: db.room, p_pass: String(pass || "") }).then(function (ok) { return ok === true; });
    },
    /* Quiet Host mode log (Chipper's ask): popup opened, or a try and whether it worked.
       Never sends the passphrase. Fire and forget: it can never block or break the login. */
    hostEvent: function (event, ok) {
      try {
        if (!shared) return;
        rpc("host_event", { p_room: db.room, p_event: event, p_ok: ok == null ? null : !!ok }).catch(function () {});
      } catch (e) {}
    },
    hostSpotlight: function (pass, node, note) {
      return rpc("host_spotlight", { p_room: db.room, p_pass: pass, p_node: node || "", p_note: note || "" }).then(function (ok) { return ok === true; });
    },
    /* Private call notes (Fireflies summaries and transcripts), host passphrase only. */
    hostDocs: function (pass) {
      return rpc("host_docs_list", { p_room: db.room, p_pass: pass });
    },
    hostTranscript: function (pass, id) {
      return rpc("host_doc_transcript", { p_room: db.room, p_pass: pass, p_id: id });
    },
    hostChangePass: function (oldPass, newPass) {
      return rpc("host_change_pass", { p_room: db.room, p_old: oldPass, p_new: newPass }).then(function (ok) { return ok === true; });
    },
    /* Anyone can turn a follow-up question into an agree / disagree / it depends one. */
    turnOnStance: function (id) {
      if (!shared) return Promise.resolve(true);
      return rpc("turn_on_stance", { p_room: db.room, p_id: id }).then(function (ok) { return ok === true; });
    },
    /* Can this browser edit reply `id`? */
    canEdit: function (id) {
      return shared ? !!keys()[id] : String(id).indexOf("local-") === 0;
    },
    /* Change your own reply. f = {body, stance}. Resolves to the updated reply. */
    edit: function (id, f) {
      var body = String(f.body || "").trim().slice(0, 2000), stance = f.stance || null;
      if (!shared) {
        var all = local(), hit = null;
        all.forEach(function (r) { if (r.id === id) { r.body = body; if (r.kind !== "question") r.stance = stance; r.edited_at = new Date().toISOString(); hit = r; } });
        localStorage.setItem(LS, JSON.stringify(all));
        return hit ? Promise.resolve(hit) : Promise.reject(new Error("Couldn\u2019t find that reply"));
      }
      var key = keys()[id];
      if (!key) return Promise.reject(new Error("This browser doesn\u2019t have the edit key for that reply"));
      return fetch(db.url + "/rest/v1/rpc/edit_response", {
        method: "POST", headers: headers(),
        body: JSON.stringify({ p_id: id, p_key: key, p_body: body, p_stance: stance })
      }).then(function (res) {
        if (!res.ok) throw new Error("Could not save your edit (" + res.status + ")");
        return res.json();
      }).then(function (r) {
        if (!r) throw new Error("Couldn\u2019t save that edit");
        return r;
      });
    }
  };
})();
