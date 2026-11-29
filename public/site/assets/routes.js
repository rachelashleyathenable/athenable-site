/* Athenable — routes.js
   Seul fichier ajouté pour brancher la maquette (servie telle quelle depuis
   /site/*) sur les adresses publiques du vrai site. Ne modifie ni le HTML, ni
   site.css, ni le comportement de app.js/journal.js/academy.js : il se contente
   d'intercepter les clics sur les liens internes de la maquette et de les faire
   pointer vers l'adresse publique correspondante, au lieu de leur chemin de
   fichier relatif d'origine. Chargé avant app.js sur chaque page.

   MAP : chemin de fichier de la maquette (relatif à public/site/) -> adresse publique.
   Tenu synchronisé avec le tableau de réécriture de src/proxy.ts. */
(function () {
  var MAP = {
    "index.html": "/",
    "blog/index.html": "/blog",
    "blog/article.html": "/blog/article",
    "academy/index.html": "/academy",
    "client-access.html": "/client-access",
    "create-account.html": "/create-account",
    "payment.html": "/payment",
  };

  // Chemin du fichier maquette actuel (ex: "blog/index.html"), posé sur
  // <body data-site-path="..."> de chaque page copiée dans public/site/.
  var currentPath = document.body.getAttribute("data-site-path") || "index.html";
  var currentDir = currentPath.indexOf("/") === -1 ? "" : currentPath.slice(0, currentPath.lastIndexOf("/") + 1);

  // Résout un href relatif de la maquette (ex: "../index.html", "article.html",
  // "client-access.html") contre le dossier logique de la maquette (pas contre
  // l'URL publique actuelle, qui n'a pas la même profondeur) -> chemin canonique
  // relatif à public/site/ (ex: "index.html", "blog/article.html").
  function resolveMaquettePath(raw) {
    var segments = (currentDir + raw).split("/");
    var out = [];
    for (var i = 0; i < segments.length; i++) {
      var seg = segments[i];
      if (seg === "." || seg === "") continue;
      if (seg === "..") out.pop();
      else out.push(seg);
    }
    return out.join("/");
  }

  function isInterceptable(href) {
    if (!href) return false;
    if (href.charAt(0) === "#") return false; // ancre sur la même page : comportement natif
    if (/^([a-z][a-z0-9+.-]*:|\/\/)/i.test(href)) return false; // http(s):, mailto:, tel:, //host...
    if (href.charAt(0) === "/") return false; // déjà une adresse publique
    return true;
  }

  document.addEventListener(
    "click",
    function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest("a[href]");
      if (!a || a.target === "_blank") return;
      var raw = a.getAttribute("href");
      if (!isInterceptable(raw)) return;

      var hashIndex = raw.indexOf("#");
      var hash = hashIndex === -1 ? "" : raw.slice(hashIndex);
      var withoutHash = hashIndex === -1 ? raw : raw.slice(0, hashIndex);
      var queryIndex = withoutHash.indexOf("?");
      var query = queryIndex === -1 ? "" : withoutHash.slice(queryIndex);
      var pathOnly = queryIndex === -1 ? withoutHash : withoutHash.slice(0, queryIndex);

      if (!pathOnly) return; // "?x" ou "#x" seuls : laisse le navigateur gérer

      var canonical = resolveMaquettePath(pathOnly);
      var publicUrl = MAP[canonical];
      if (!publicUrl) return; // chemin hors du périmètre routé (ex: medtech-space.html) : comportement natif

      e.preventDefault();
      window.location.href = publicUrl + query + hash;
    },
    true,
  );
})();
