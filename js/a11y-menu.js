// Display settings: text size, high contrast, underlined links. Kept only until the tab is closed.
(function () {
  var KEY = "yadla-display", SIZES = [1, 1.15, 1.3, 1.5];
  var st = { size: 0, contrast: false, links: false };
  try { st = Object.assign(st, JSON.parse(sessionStorage.getItem(KEY) || "{}")); } catch (e) {}
  var root = document.documentElement;
  var page = document.querySelector("body > div");
  function apply() {
    page.style.zoom = SIZES[st.size] || 1;
    root.classList.toggle("hc", st.contrast);
    root.classList.toggle("ul", st.links);
  }
  apply();

  var box = document.createElement("div");
  box.className = "a11y";
  box.innerHTML =
    '<div id="a11y-panel" class="a11y-panel" role="group" aria-label="הגדרות תצוגה" hidden>' +
    '<strong>הגדרות תצוגה</strong>' +
    '<button type="button" data-a="up">הגדלת הטקסט</button>' +
    '<button type="button" data-a="down">הקטנת הטקסט</button>' +
    '<button type="button" data-a="contrast">ניגודיות גבוהה</button>' +
    '<button type="button" data-a="links">הדגשת קישורים</button>' +
    '<button type="button" data-a="reset">איפוס</button>' +
    '<a href="accessibility.html">הצהרת נגישות</a>' +
    '<span class="sr" role="status"></span></div>' +
    '<button type="button" class="a11y-open" aria-expanded="false" aria-controls="a11y-panel">נגישות</button>';
  document.querySelector(".skip").after(box);
  var panel = box.querySelector(".a11y-panel"), open = box.querySelector(".a11y-open"), status = box.querySelector(".sr");
  function b(a) { return box.querySelector('[data-a="' + a + '"]'); }
  function paint() {
    b("contrast").setAttribute("aria-pressed", st.contrast);
    b("links").setAttribute("aria-pressed", st.links);
    b("up").setAttribute("aria-disabled", st.size === SIZES.length - 1);
    b("down").setAttribute("aria-disabled", st.size === 0);
  }
  function toggle(on) { panel.hidden = !on; open.setAttribute("aria-expanded", on); }
  open.addEventListener("click", function () { toggle(panel.hidden); });
  box.addEventListener("keydown", function (e) { if (e.key === "Escape" && !panel.hidden) { toggle(false); open.focus(); } });
  panel.addEventListener("click", function (e) {
    var a = e.target.dataset && e.target.dataset.a;
    if (!a) return;
    if (a === "up") st.size = Math.min(st.size + 1, SIZES.length - 1);
    if (a === "down") st.size = Math.max(st.size - 1, 0);
    if (a === "contrast") st.contrast = !st.contrast;
    if (a === "links") st.links = !st.links;
    if (a === "reset") st = { size: 0, contrast: false, links: false };
    try { sessionStorage.setItem(KEY, JSON.stringify(st)); } catch (err) {}
    apply(); paint();
    status.textContent = "גודל טקסט " + Math.round(SIZES[st.size] * 100) + "%";
  });
  paint();
})();
