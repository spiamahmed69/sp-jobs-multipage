/* SP Jobs — client-side logic: dark mode, filters, saved jobs (localStorage), demo apply/contact. No eval(). */
(function () {
  "use strict";
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---- dark mode ---- */
  var root = document.documentElement;
  try {
    if (localStorage.getItem("spjobs_theme") === "dark") root.setAttribute("data-theme", "dark");
  } catch (e) {}
  var themeBtn = $("#themeBtn");
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var dark = root.getAttribute("data-theme") === "dark";
      if (dark) { root.removeAttribute("data-theme"); themeBtn.textContent = "🌙"; }
      else { root.setAttribute("data-theme", "dark"); themeBtn.textContent = "☀️"; }
      try { localStorage.setItem("spjobs_theme", dark ? "light" : "dark"); } catch (e) {}
    });
    if (root.getAttribute("data-theme") === "dark") themeBtn.textContent = "☀️";
  }
  var menuBtn = $("#menuBtn"), nav = $("#mainNav");
  if (menuBtn && nav) menuBtn.addEventListener("click", function () { nav.classList.toggle("open"); });

  /* ---- localStorage helpers ---- */
  function load(key) {
    try { return JSON.parse(localStorage.getItem(key) || "[]"); } catch (e) { return []; }
  }
  function save(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }

  /* ---- save buttons ---- */
  function refreshSaveButtons() {
    var saved = load("spjobs_saved");
    $$(".save-btn").forEach(function (b) {
      var slug = b.getAttribute("data-slug");
      var isSaved = saved.some(function (s) { return s.slug === slug; });
      b.classList.toggle("saved", isSaved);
      b.textContent = isSaved ? "★ সংরক্ষিত" : "☆ সংরক্ষণ করুন";
    });
  }
  $$(".save-btn").forEach(function (b) {
    b.addEventListener("click", function () {
      var saved = load("spjobs_saved");
      var slug = b.getAttribute("data-slug");
      var idx = -1;
      saved.forEach(function (s, i) { if (s.slug === slug) idx = i; });
      if (idx >= 0) saved.splice(idx, 1);
      else saved.push({ slug: slug, title: b.getAttribute("data-title") });
      save("spjobs_saved", saved);
      refreshSaveButtons();
    });
  });
  refreshSaveButtons();

  /* ---- saved page ---- */
  var savedGrid = $("#savedGrid");
  if (savedGrid) {
    var saved = load("spjobs_saved");
    var empty = $("#savedEmpty");
    if (saved.length === 0) { if (empty) empty.hidden = false; }
    else {
      if (empty) empty.hidden = true;
      savedGrid.innerHTML = saved.map(function (s) {
        return '<article class="job-card"><span class="sample-tag">নমুনা</span>' +
          '<h3><a href="/jobs/' + s.slug + '/">' + s.title + '</a></h3>' +
          '<div class="card-actions"><a class="btn" href="/jobs/' + s.slug + '/">বিস্তারিত দেখুন</a>' +
          '<button class="btn ghost unsave-btn" data-slug="' + s.slug + '">সংরক্ষণ বাতিল</button></div></article>';
      }).join("");
      $$(".unsave-btn", savedGrid).forEach(function (b) {
        b.addEventListener("click", function () {
          var cur = load("spjobs_saved").filter(function (s) { return s.slug !== b.getAttribute("data-slug"); });
          save("spjobs_saved", cur);
          location.reload();
        });
      });
    }
  }

  /* ---- jobs filter ---- */
  var grid = $("#jobGrid");
  if (grid) {
    var params = new URLSearchParams(location.search);
    var qEl = $("#q"), catEl = $("#fCat"), locEl = $("#fLoc"), typeEl = $("#fType"), sortEl = $("#fSort");
    if (params.get("q")) qEl.value = params.get("q");
    if (params.get("loc")) locEl.value = params.get("loc");
    var cards = $$(".job-card", grid).map(function (c) {
      return { el: c, salary: salaryMin(c) };
    });
    function salaryMin(card) {
      var txt = card.textContent.replace(/[০-৯]/g, function (d) { return "০১২৩৪৫৬৭৮৯".indexOf(d); });
      var m = (txt.match(/৳([\d,]+)/) || [])[1];
      return m ? parseInt(m.replace(/,/g, ""), 10) : 0;
    }
    function applyFilter() {
      var q = (qEl.value || "").trim().toLowerCase();
      var cat = catEl.value, loc = locEl.value, typ = typeEl.value, sort = sortEl.value;
      var shown = 0;
      var list = cards.slice();
      if (sort === "salary-desc") list.sort(function (a, b) { return b.salary - a.salary; });
      else if (sort === "salary-asc") list.sort(function (a, b) { return a.salary - b.salary; });
      else if (sort === "title") list.sort(function (a, b) {
        return (a.el.getAttribute("data-title") || "").localeCompare(b.el.getAttribute("data-title") || "", "bn");
      });
      list.forEach(function (item) { grid.appendChild(item.el); });
      list.forEach(function (item) {
        var c = item.el;
        var hay = (c.getAttribute("data-title") || "").toLowerCase();
        var ok = (!q || hay.indexOf(q) !== -1) &&
          (!cat || c.getAttribute("data-cat") === cat) &&
          (!loc || c.getAttribute("data-loc") === loc) &&
          (!typ || c.getAttribute("data-type") === typ);
        c.style.display = ok ? "" : "none";
        if (ok) shown++;
      });
      var rc = $("#resultCount");
      if (rc) rc.textContent = shown + "টি নমুনা চাকরি পাওয়া গেছে।";
      var nr = $("#noResult");
      if (nr) nr.hidden = shown !== 0;
    }
    [qEl, catEl, locEl, typeEl, sortEl].forEach(function (el) {
      el.addEventListener("input", applyFilter);
      el.addEventListener("change", applyFilter);
    });
    applyFilter();
  }

  /* ---- demo apply form ---- */
  var applyForm = $("#applyForm");
  if (applyForm) {
    applyForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var data = { job: applyForm.getAttribute("data-job"), date: new Date().toISOString() };
      var fd = new FormData(applyForm);
      fd.forEach(function (v, k) { data[k] = String(v); });
      var apps = load("spjobs_apps");
      apps.push(data);
      save("spjobs_apps", apps);
      var msg = $("#applyMsg");
      if (msg) {
        msg.hidden = false;
        msg.textContent = "ডেমো আবেদন সংরক্ষিত হয়েছে — শুধু আপনার ব্রাউজারে। কোথাও পাঠানো হয়নি, কারণ এটি একটি নমুনা চাকরি।";
      }
      applyForm.reset();
    });
  }

  /* ---- demo contact form ---- */
  var contactForm = $("#contactForm");
  if (contactForm) {
    contactForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var msg = $("#contactMsg");
      if (msg) {
        msg.hidden = false;
        msg.textContent = "ডেমো বার্তা পাওয়া গেছে — তবে এটি কোথাও পাঠানো হয়নি। এটি একটি ডেমো ফরম।";
      }
      contactForm.reset();
    });
  }
})();
