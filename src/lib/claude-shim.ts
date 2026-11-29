// Polyfill de window.claude pour les artéfacts Minova réhébergés tels quels
// (voir le plan de portage). Injecté en <script> au tout début du <head>,
// avant le script de l'artéfact, dans le HTML généré par
// scripts/build-minova-artifacts.mjs. Doit être du JS pur (pas de TS, pas de
// bundler) : il tourne directement dans l'iframe de l'artéfact.
//
// Toutes les requêtes sont relatives (même origine que l'iframe), donc elles
// portent le cookie de session du client (voir raw-artifact-client.tsx).
// `app` identifie l'outil (ex. "minova-design") pour isoler ses données de
// celles des deux autres outils Minova — posé une fois par
// window.__CLAUDE_SHIM_APP__ (généré avec chaque artéfact).
export const CLAUDE_SHIM_SCRIPT = `
(function () {
  "use strict";
  var APP = window.__CLAUDE_SHIM_APP__;

  function postJson(url, body) {
    return fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }).then(function (r) {
      return r.json().then(function (data) {
        if (!r.ok) { var e = new Error(data && data.error || "request_failed"); e.code = data && data.error; throw e; }
        return data;
      });
    });
  }

  // ---------- db (Firestore-like) ----------
  function docRef(collection, docId) {
    return {
      id: docId,
      get: function () {
        return postJson("/api/client/db", { op: "docGet", app: APP, collection: collection, docId: docId })
          .then(function (r) { return { exists: r.exists, data: function () { return r.data; }, id: docId }; });
      },
      set: function (data) { return postJson("/api/client/db", { op: "docSet", app: APP, collection: collection, docId: docId, data: data }); },
      update: function (data) { return postJson("/api/client/db", { op: "docUpdate", app: APP, collection: collection, docId: docId, data: data }); },
      delete: function () { return postJson("/api/client/db", { op: "docDelete", app: APP, collection: collection, docId: docId }); },
      onSnapshot: function (cb, errCb) {
        this.get().then(function (snap) {
          cb({ exists: snap.exists, data: snap.data, id: docId, docs: [], empty: !snap.exists });
        }).catch(function (e) { errCb && errCb(e); });
        return function unsubscribe() {};
      },
    };
  }
  function collectionRef(collection) {
    var _orderBy = null, _limit = null;
    var self = {
      orderBy: function (field, dir) { _orderBy = [field, dir || "asc"]; return self; },
      limit: function (n) { _limit = n; return self; },
      doc: function (id) { return docRef(collection, id); },
      add: function (data) {
        return postJson("/api/client/db", { op: "collectionAdd", app: APP, collection: collection, data: data })
          .then(function (r) { return docRef(collection, r.id); });
      },
      get: function () {
        return postJson("/api/client/db", { op: "collectionGet", app: APP, collection: collection, orderBy: _orderBy, limit: _limit })
          .then(function (r) {
            var docs = r.docs.map(function (d) { return { id: d.id, data: function () { return d.data; } }; });
            return { docs: docs, empty: docs.length === 0, forEach: function (fn) { docs.forEach(fn); } };
          });
      },
      onSnapshot: function (cb, errCb) {
        self.get().then(cb).catch(function (e) { errCb && errCb(e); });
        return function unsubscribe() {};
      },
    };
    return self;
  }
  var dbApi = {
    collection: collectionRef,
    doc: function (path) {
      var parts = String(path).split("/");
      return docRef(parts[0], parts.slice(1).join("/"));
    },
  };

  // ---------- sample (assistant IA) ----------
  function toMessages(promptOrMessages) {
    if (Array.isArray(promptOrMessages)) {
      return promptOrMessages.map(function (m) {
        return { role: m.role === "assistant" || m.role === "a" ? "assistant" : "user", content: m.content || m.text || "" };
      });
    }
    return [{ role: "user", content: String(promptOrMessages) }];
  }
  function sample(promptOrMessages, opts) {
    opts = opts || {};
    var messages = toMessages(promptOrMessages);
    var images = opts.images ? opts.images.map(function (blob) { return blob; }) : null;
    function go(imgPayload) {
      if (opts.onText) {
        // streaming
        return fetch("/api/client/sample", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ mode: "text", messages: messages, modelTier: opts.modelTier, stream: true, images: imgPayload }),
          signal: opts.signal,
        }).then(function (r) {
          if (!r.ok) return r.json().then(function (d) { var e = new Error(d.error); e.code = d.error; throw e; });
          var reader = r.body.getReader(), decoder = new TextDecoder(), full = "";
          function pump() {
            return reader.read().then(function (res) {
              if (res.done) return { text: full };
              var chunk = decoder.decode(res.value, { stream: true });
              full += chunk;
              opts.onText({ text: full, delta: chunk });
              return pump();
            });
          }
          return pump();
        });
      }
      return postJson("/api/client/sample", { mode: "text", messages: messages, modelTier: opts.modelTier, images: imgPayload });
    }
    if (images && images.length) {
      return Promise.all(images.map(function (blob) {
        return new Promise(function (resolve) {
          var fr = new FileReader();
          fr.onload = function () { resolve({ data: String(fr.result).split(",")[1], mimeType: blob.type || "image/png" }); };
          fr.readAsDataURL(blob);
        });
      })).then(go);
    }
    return go(null);
  }
  sample.json = function (prompt, opts) {
    opts = opts || {};
    return postJson("/api/client/sample", { mode: "json", prompt: String(prompt), modelTier: opts.modelTier });
  };
  sample.limits = function () { return Promise.resolve({ images: { maxCount: 4 } }); };

  // ---------- assets ----------
  var assetsApi = {
    upload: function (file) {
      var fd = new FormData();
      fd.append("file", file);
      fd.append("app", APP);
      return fetch("/api/client/assets", { method: "POST", body: fd }).then(function (r) {
        return r.json().then(function (data) {
          if (!r.ok) { var e = new Error(data.error); e.code = data.error; throw e; }
          return { id: data.id, url: "/_blob/" + data.id, contentType: file.type };
        });
      });
    },
  };

  // ---------- downloads ----------
  var downloadsApi = {
    save: function (opts) {
      try {
        var data = opts.data;
        var blob = data instanceof Blob ? data : new Blob([data]);
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url; a.download = opts.filename || "fichier";
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
        return Promise.resolve({ status: "saved" });
      } catch (e) {
        return Promise.reject({ code: "unavailable" });
      }
    },
  };

  // ---------- mcp ----------
  var mcpApi = {
    callTool: function (server, tool, input) {
      return postJson("/api/client/mcp", { server: server, tool: tool, input: input || {} }).then(function (r) {
        if (r.error) { var e = new Error(r.error.message); e.code = r.error.code; throw e; }
        return r;
      });
    },
    listTools: function () {
      return fetch("/api/client/connections").then(function (r) { return r.json(); }).then(function (r) {
        var servers = Object.keys(r.connections || {}).map(function (k) {
          return { server: k, tools: ["available"], authStatus: r.connections[k] === "granted" ? "connected" : "needs_reauth" };
        });
        return { servers: servers };
      });
    },
  };

  // ---------- permissions ----------
  var permissionsApi = {
    state: function (cap) {
      return fetch("/api/client/connections").then(function (r) { return r.json(); }).then(function (r) {
        var s = (r.connections || {})[cap];
        return s === "granted" ? "granted" : s === "server_not_connected" ? "unavailable" : "prompt";
      });
    },
    request: function (caps) {
      var out = {};
      (caps || []).forEach(function (c) { out[c] = "granted"; });
      return Promise.resolve(out);
    },
    manage: function () { window.alert("Pour gérer vos connexions (Gmail, Outlook, HubSpot), contactez Athenable."); return Promise.resolve(); },
  };

  // ---------- user ----------
  var userApi = {
    id: function () { return "minova"; },
    me: function () { return Promise.resolve({ name: "Alessia" }); },
    canEdit: function () { return Promise.resolve(true); },
  };

  var CAPS = { db: dbApi, sample: sample, assets: assetsApi, downloads: downloadsApi, mcp: mcpApi, permissions: permissionsApi, user: userApi };

  window.claude = {
    use: function (name) {
      var cap = CAPS[name];
      return cap ? Promise.resolve(cap) : Promise.reject(new Error("capability_removed: " + name));
    },
  };
})();
`;
