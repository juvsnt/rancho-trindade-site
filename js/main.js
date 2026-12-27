/* Rancho Trindade Praia — interações (galeria, tela cheia, mapa) */
(function () {
  "use strict";
  var body = document.body;
  var buttons = Array.prototype.slice.call(document.querySelectorAll("[data-photo]"));
  // lista única de fotos, na ordem em que aparecem na galeria completa
  var photos = [];
  var seen = {};
  document.querySelectorAll("#galeria-completa [data-photo]").forEach(function (b) {
    var i = +b.getAttribute("data-photo");
    if (!seen[i]) {
      seen[i] = true;
      var img = b.querySelector("img");
      photos[i] = { src: img.getAttribute("data-full") || img.getAttribute("src"), alt: img.getAttribute("alt") };
    }
  });

  /* ---------- Galeria completa ---------- */
  var sheet = document.getElementById("galeria-completa");
  var lastFocus = null;
  function openSheet(cat) {
    lastFocus = document.activeElement;
    sheet.classList.add("open");
    sheet.setAttribute("aria-hidden", "false");
    body.classList.add("no-scroll");
    if (history.pushState) history.pushState({ sheet: true }, "", "#fotos-todas");
    var target = cat ? document.getElementById("cat-" + cat) : null;
    setTimeout(function () {
      if (target) target.scrollIntoView({ block: "start" });
      else sheet.scrollTop = 0;
      sheet.querySelector(".icon-btn").focus();
    }, 30);
  }
  function closeSheet(fromPop) {
    if (!sheet.classList.contains("open")) return;
    sheet.classList.remove("open");
    sheet.setAttribute("aria-hidden", "true");
    if (!lb.classList.contains("open")) body.classList.remove("no-scroll");
    if (!fromPop && location.hash === "#fotos-todas") history.back();
    if (lastFocus) lastFocus.focus();
  }
  document.querySelectorAll("[data-open-gallery]").forEach(function (el) {
    el.addEventListener("click", function (e) {
      e.preventDefault();
      openSheet(el.getAttribute("data-open-gallery"));
    });
  });
  sheet.querySelector("[data-close-sheet]").addEventListener("click", function () { closeSheet(false); });
  sheet.querySelectorAll(".chips a").forEach(function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      var t = document.querySelector(a.getAttribute("href"));
      if (t) t.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  /* ---------- Tela cheia (lightbox) ---------- */
  var lb = document.getElementById("lightbox");
  var lbImg = lb.querySelector("img");
  var lbCap = lb.querySelector(".lb-caption");
  var lbCount = lb.querySelector(".lb-count");
  var current = 0;
  var lbFocus = null;
  function show(i) {
    current = (i + photos.length) % photos.length;
    var p = photos[current];
    lbImg.style.opacity = 0;
    lbImg.onload = function () { lbImg.style.opacity = 1; };
    lbImg.src = p.src;
    lbImg.alt = p.alt;
    lbCap.textContent = p.alt;
    lbCount.textContent = (current + 1) + " de " + photos.length;
    // pré-carrega a próxima
    var n = new Image(); n.src = photos[(current + 1) % photos.length].src;
  }
  function openLb(i) {
    lbFocus = document.activeElement;
    lb.classList.add("open");
    lb.setAttribute("aria-hidden", "false");
    body.classList.add("no-scroll");
    show(i);
    lb.querySelector("[data-close-lb]").focus();
  }
  function closeLb() {
    lb.classList.remove("open");
    lb.setAttribute("aria-hidden", "true");
    if (!sheet.classList.contains("open")) body.classList.remove("no-scroll");
    if (lbFocus) lbFocus.focus();
  }
  buttons.forEach(function (b) {
    b.addEventListener("click", function () { openLb(+b.getAttribute("data-photo")); });
  });
  lb.querySelector("[data-close-lb]").addEventListener("click", closeLb);
  lb.querySelector(".lb-prev").addEventListener("click", function () { show(current - 1); });
  lb.querySelector(".lb-next").addEventListener("click", function () { show(current + 1); });
  lb.querySelector(".lb-stage").addEventListener("click", function (e) {
    if (e.target === e.currentTarget) closeLb();
  });
  // deslizar com o dedo
  var x0 = null, y0 = null;
  var stage = lb.querySelector(".lb-stage");
  stage.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  stage.addEventListener("touchend", function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) show(current + (dx < 0 ? 1 : -1));
    else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) closeLb();
    x0 = null;
  });

  document.addEventListener("keydown", function (e) {
    if (lb.classList.contains("open")) {
      if (e.key === "Escape") closeLb();
      else if (e.key === "ArrowRight") show(current + 1);
      else if (e.key === "ArrowLeft") show(current - 1);
      else if (e.key === "Tab") trap(e, lb);
    } else if (sheet.classList.contains("open")) {
      if (e.key === "Escape") closeSheet(false);
      else if (e.key === "Tab") trap(e, sheet);
    }
  });
  function trap(e, root) {
    var f = root.querySelectorAll("button, a[href]");
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  window.addEventListener("popstate", function () {
    if (lb.classList.contains("open")) closeLb();
    closeSheet(true);
  });

  /* ---------- Contador da faixa de fotos (celular) ---------- */
  var strip = document.querySelector(".strip");
  var counter = document.querySelector(".strip-meta .counter");
  if (strip && counter && "IntersectionObserver" in window) {
    var items = strip.querySelectorAll("li");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && en.intersectionRatio > 0.6) {
          counter.textContent = (Array.prototype.indexOf.call(items, en.target) + 1) + " / " + items.length;
        }
      });
    }, { root: strip, threshold: [0.6] });
    items.forEach(function (li) { io.observe(li); });
  }

  /* ---------- Mapa sob demanda (evita carregar o Google sem necessidade) ---------- */
  var mapBtn = document.querySelector("[data-load-map]");
  if (mapBtn) {
    mapBtn.addEventListener("click", function () {
      var holder = mapBtn.closest(".map-placeholder");
      var f = document.createElement("iframe");
      f.src = mapBtn.getAttribute("data-load-map");
      f.title = "Mapa com a localização do Rancho Trindade Praia";
      f.loading = "lazy";
      f.referrerPolicy = "no-referrer-when-downgrade";
      holder.replaceWith(f);
    });
  }

  /* ---------- Ocultar/mostrar marcações da versão de demonstração ---------- */
  var t = document.querySelector("[data-toggle-notes]");
  if (t) {
    t.addEventListener("click", function () {
      var hidden = body.classList.toggle("hide-notes");
      t.textContent = hidden ? "Mostrar marcações para o proprietário" : "Ocultar marcações para o proprietário";
    });
  }
  var y = document.getElementById("ano");
  if (y) y.textContent = new Date().getFullYear();
})();
