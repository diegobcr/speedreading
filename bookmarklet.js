// Fonte legível do bookmarklet "Speed Reader".
// Pega só o texto da matéria (título + parágrafos + intertítulos) e abre o Speed Reader com ele.
// A versão minificada para colar no favorito fica em instalar.html.
(function () {
  var APP = "https://diegobcr.github.io/speedreading/";
  var SKIP = "nav,aside,footer,header,figure,figcaption,form,button,script,style,noscript,iframe,[role=complementary],[aria-hidden=true]";
  var clean = function (s) { return (s || "").replace(/\s+/g, " ").trim(); };

  // Se o usuário selecionou um trecho, usa só ele.
  var sel = clean(String(window.getSelection()));
  if (sel.length > 200) return go(sel);

  // Acha o bloco com mais texto em parágrafos (o corpo da matéria).
  var scores = new Map();
  document.querySelectorAll("p").forEach(function (p) {
    if (p.closest(SKIP)) return;
    var len = clean(p.textContent).length;
    if (len < 60) return;
    var el = p.parentElement, w = 1;
    for (var i = 0; el && i < 3; i++, el = el.parentElement, w /= 2) {
      scores.set(el, (scores.get(el) || 0) + len * w);
    }
  });
  var best = null, top = 0;
  scores.forEach(function (v, el) { if (v > top) { top = v; best = el; } });
  if (!best) return alert("Não achei o texto da matéria. Selecione o trecho e clique de novo.");

  var parts = [];
  var h1 = document.querySelector("h1");
  if (h1) parts.push(clean(h1.textContent));
  var sub = findSubtitle();
  if (sub) parts.push(sub);
  best.querySelectorAll("p,h2,h3,h4,blockquote,li").forEach(function (el) {
    if (el.closest(SKIP)) return;
    if (el.parentElement.closest("p,blockquote,li")) return; // evita duplicar aninhados
    var t = clean(el.textContent);
    if (!t) return;
    var isP = /^(P|BLOCKQUOTE)$/.test(el.tagName);
    var linkText = clean(Array.prototype.map.call(el.querySelectorAll("a"), function (a) { return a.textContent; }).join(" "));
    if (linkText.length > t.length * 0.6) return; // "Leia mais", listas de links
    if (el.tagName === "LI" && t.length < 80) return; // listas curtas de navegação/relacionadas
    if (isP && t.length < 25 && !/[.!?:"”]$/.test(t)) return; // legendas e créditos soltos
    if (/ — (Foto|Imagem|Vídeo):| \| (Foto|Imagem):/.test(t)) return; // legendas de foto
    if (parts[parts.length - 1] !== t) parts.push(t);
  });
  go(parts.join("\n\n"));

  // Linha fina (subtítulo): o elemento visível que repete a descrição da página,
  // ou um bloco marcado como subtítulo. Só vale se vier depois do título e fora do corpo.
  function findSubtitle() {
    var after = function (el) { return !h1 || (h1.compareDocumentPosition(el) & 4); };
    var ok = function (el) { return el && !best.contains(el) && after(el) && clean(el.textContent).length > 30; };
    var m = document.querySelector('meta[property="og:description"],meta[name="description"]');
    var desc = clean(m && m.content);
    if (desc.length > 30) {
      var key = desc.slice(0, 50), els = document.body.querySelectorAll("h2,h3,p,div,span");
      for (var i = 0; i < els.length; i++) {
        var t = clean(els[i].textContent);
        if (t.indexOf(key) === 0 && t.length < desc.length + 80 && ok(els[i])) return t;
      }
    }
    var el = document.querySelector('[itemprop=alternativeHeadline],[class*=subtitle],[class*=standfirst],[class*=linha-fina],[class*=dek]');
    return ok(el) && clean(el.textContent).length < 400 ? clean(el.textContent) : "";
  }

  function go(text) {
    window.open(APP + "#t=" + encodeURIComponent(text), "speedreading");
  }
})();
