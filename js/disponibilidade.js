/* Rancho Trindade Praia — calendário de datas livres
   Lê a planilha de reservas do Google (aba Reservas: Entrada, Saída) e
   mostra cada dia como livre ou ocupado. Nunca lê nem mostra a coluna
   Observação. Regra: a noite da Entrada até a noite anterior à Saída
   ficam ocupadas; o dia da Saída fica livre para uma nova entrada. */
(function () {
  "use strict";
  var root = document.getElementById("disponibilidade");
  if (!root) return;

  var SHEET_ID = root.getAttribute("data-sheet-id");
  var WA_NUMBER = root.getAttribute("data-wa") || "";
  var MONTHS_AHEAD = 12;      // quantos meses à frente dá para navegar
  var TIMEOUT_MS = 12000;

  var MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho",
    "agosto", "setembro", "outubro", "novembro", "dezembro"];
  var SEMANA = ["D", "S", "T", "Q", "Q", "S", "S"];
  var SEMANA_LONGA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

  var monthsBox = root.querySelector(".cal-months");
  var statusEl = root.querySelector(".cal-status");
  var prevBtn = root.querySelector("[data-cal-prev]");
  var nextBtn = root.querySelector("[data-cal-next]");
  var waBtn = root.querySelector(".cal-wa");
  var waLabel = waBtn ? waBtn.querySelector("span") : null;
  var waDefault = waLabel ? waLabel.textContent : "";

  var today = new Date();
  today = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  var firstMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  var offset = 0;               // mês exibido = firstMonth + offset
  var busy = null;              // { "2027-01-09": true } ou null se não carregou
  var selected = null;          // data escolhida (Date)

  function key(d) {
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + "-" + (m < 10 ? "0" : "") + m + "-" + (day < 10 ? "0" : "") + day;
  }
  function fmt(d) {
    var m = d.getMonth() + 1, day = d.getDate();
    return (day < 10 ? "0" : "") + day + "/" + (m < 10 ? "0" : "") + m + "/" + d.getFullYear();
  }
  function visibleCount() {
    return window.matchMedia("(min-width: 760px)").matches ? 2 : 1;
  }

  /* ---------- Leitura das datas vindas da planilha ---------- */
  function parseCell(c) {
    if (!c || c.v == null || c.v === "") return null;
    var v = c.v, m;
    if (typeof v === "string") {
      m = /^Date\((\d+),(\d+),(\d+)/.exec(v);                 // formato da API: Date(2027,0,9)
      if (m) return new Date(+m[1], +m[2], +m[3]);
      m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(v.trim());    // 09/01/2027 digitado como texto
      if (m) return new Date(+m[3], +m[2] - 1, +m[1]);
      m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v.trim());            // 2027-01-09
      if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    }
    if (c.f) {
      m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(c.f).trim());
      if (m) return new Date(+m[3], +m[2] - 1, +m[1]);
    }
    return null;
  }
  function buildBusy(rows) {
    var map = {};
    rows.forEach(function (r) {
      var c = r && r.c ? r.c : [];
      var ini = parseCell(c[0]), fim = parseCell(c[1]);
      if (!ini || isNaN(ini)) return;
      if (!fim || isNaN(fim) || fim <= ini) fim = new Date(ini.getFullYear(), ini.getMonth(), ini.getDate() + 1);
      var guard = 0;
      for (var d = new Date(ini); d < fim && guard < 400; d.setDate(d.getDate() + 1), guard++) {
        map[key(d)] = true;
      }
    });
    return map;
  }

  /* ---------- Desenho do calendário ---------- */
  function renderMonth(base) {
    var y = base.getFullYear(), mo = base.getMonth();
    var wrap = document.createElement("div");
    wrap.className = "cal-month";
    var h = document.createElement("h3");
    h.className = "cal-title";
    h.textContent = MESES[mo].charAt(0).toUpperCase() + MESES[mo].slice(1) + " de " + y;
    wrap.appendChild(h);

    var grid = document.createElement("div");
    grid.className = "cal-grid";
    grid.setAttribute("role", "grid");
    grid.setAttribute("aria-label", MESES[mo] + " de " + y);
    SEMANA.forEach(function (s, i) {
      var w = document.createElement("span");
      w.className = "cal-wd";
      w.setAttribute("aria-hidden", "true");
      w.title = SEMANA_LONGA[i];
      w.textContent = s;
      grid.appendChild(w);
    });
    var startDow = new Date(y, mo, 1).getDay();
    for (var i = 0; i < startDow; i++) {
      var blank = document.createElement("span");
      blank.className = "cal-blank";
      blank.setAttribute("aria-hidden", "true");
      grid.appendChild(blank);
    }
    var days = new Date(y, mo + 1, 0).getDate();
    for (var dnum = 1; dnum <= days; dnum++) {
      var d = new Date(y, mo, dnum);
      var past = d < today;
      var state = past ? "past" : (busy ? (busy[key(d)] ? "busy" : "free") : "unknown");
      var b = document.createElement("button");
      b.type = "button";
      b.className = "cal-day is-" + state;
      if (+d === +today) b.className += " is-today";
      if (selected && +d === +selected) { b.className += " is-selected"; b.setAttribute("aria-pressed", "true"); }
      b.textContent = dnum;
      b.setAttribute("data-date", key(d));
      var label = dnum + " de " + MESES[mo] + ", " + SEMANA_LONGA[d.getDay()];
      if (state === "busy") label += ", ocupado";
      else if (state === "free") label += ", livre";
      else if (state === "past") label += ", já passou";
      b.setAttribute("aria-label", label);
      if (state !== "free") b.disabled = true;
      grid.appendChild(b);
    }
    wrap.appendChild(grid);
    return wrap;
  }

  function render() {
    var n = visibleCount();
    var maxOffset = MONTHS_AHEAD - n;
    if (offset > maxOffset) offset = maxOffset;
    if (offset < 0) offset = 0;
    monthsBox.innerHTML = "";
    for (var i = 0; i < n; i++) {
      monthsBox.appendChild(renderMonth(new Date(firstMonth.getFullYear(), firstMonth.getMonth() + offset + i, 1)));
    }
    prevBtn.disabled = offset <= 0;
    nextBtn.disabled = offset >= maxOffset;
  }

  function setStatus(text, kind) {
    statusEl.textContent = text;
    statusEl.className = "cal-status" + (kind ? " is-" + kind : "");
  }

  function updateWa() {
    if (!waBtn || !WA_NUMBER) return;
    var msg = "Olá, André Trindade! Vi o site do Rancho Trindade e gostaria de consultar ";
    if (selected) {
      msg += "a disponibilidade a partir de " + fmt(selected) + ".";
      waLabel.textContent = "Consultar a partir de " + fmt(selected).slice(0, 5);
    } else {
      msg += "datas disponíveis.";
      waLabel.textContent = waDefault;
    }
    waBtn.href = "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(msg);
  }

  monthsBox.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest(".cal-day.is-free") : null;
    if (!b) return;
    var p = b.getAttribute("data-date").split("-");
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    selected = selected && +selected === +d ? null : d;
    render();
    updateWa();
    var again = monthsBox.querySelector('[data-date="' + key(d) + '"]');
    if (again) again.focus();
  });
  prevBtn.addEventListener("click", function () { offset -= 1; render(); });
  nextBtn.addEventListener("click", function () { offset += 1; render(); });

  var lastN = visibleCount();
  window.addEventListener("resize", function () {
    var n = visibleCount();
    if (n !== lastN) { lastN = n; render(); }
  });

  // deslizar para o lado troca de mês no celular
  var touchX = null;
  monthsBox.addEventListener("touchstart", function (e) { touchX = e.touches[0].clientX; }, { passive: true });
  monthsBox.addEventListener("touchend", function (e) {
    if (touchX == null) return;
    var dx = e.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) < 50) return;
    if (dx < 0 && !nextBtn.disabled) nextBtn.click();
    if (dx > 0 && !prevBtn.disabled) prevBtn.click();
  }, { passive: true });

  /* ---------- Busca na planilha (JSONP do Google Visualization) ---------- */
  function fail() {
    busy = null;
    root.classList.add("cal-offline");
    setStatus("Não foi possível carregar as datas agora. Consulte a disponibilidade pelo WhatsApp.", "error");
    render();
  }

  function load() {
    if (!SHEET_ID) { fail(); return; }
    setStatus("Carregando as datas…", "loading");
    var done = false;
    var cb = "__rtCal" + Date.now();
    var script = document.createElement("script");
    function cleanup() {
      try { delete window[cb]; } catch (err) { window[cb] = undefined; }
      if (script.parentNode) script.parentNode.removeChild(script);
    }
    var timer = setTimeout(function () { if (!done) { done = true; cleanup(); fail(); } }, TIMEOUT_MS);
    window[cb] = function (resp) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      cleanup();
      if (!resp || resp.status === "error" || !resp.table) { fail(); return; }
      busy = buildBusy(resp.table.rows || []);
      root.classList.remove("cal-offline");
      var now = new Date();
      setStatus("Atualizado às " + now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) + ". Confirme a data pelo WhatsApp.", "ok");
      render();
    };
    var q = encodeURIComponent("select A, B where A is not null");
    script.src = "https://docs.google.com/spreadsheets/d/" + encodeURIComponent(SHEET_ID) +
      "/gviz/tq?gid=0&headers=1&tq=" + q + "&tqx=out:json;responseHandler:" + cb +
      "&_=" + Math.floor(Date.now() / 60000);
    script.async = true;
    script.onerror = function () { if (!done) { done = true; clearTimeout(timer); cleanup(); fail(); } };
    // Se a planilha não estiver liberada, o Google devolve uma página de login,
    // o script "carrega" mas não chama o retorno: tratamos como falha.
    script.onload = function () {
      setTimeout(function () { if (!done) { done = true; clearTimeout(timer); cleanup(); fail(); } }, 1500);
    };
    document.head.appendChild(script);
  }

  render();
  updateWa();
  load();
  // Quem volta para a aba depois de um tempo vê as datas atualizadas
  var lastLoad = Date.now();
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible" && Date.now() - lastLoad > 5 * 60000) {
      lastLoad = Date.now();
      load();
    }
  });
})();
