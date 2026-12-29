// Risk questionnaire: scored in the browser only. Nothing is saved or sent anywhere.
const PARTS = [
  { title: "חלק א׳: אלימות פיזית ואיומים", qs: [
    "האם בן הזוג שלך איים עלייך בנשק, סכין או חפץ מסוכן אחר?",
    "האם הוא אי פעם חנק אותך, או ניסה לחנוק אותך, בדרך כלשהי?",
    "האם הוא איים להרוג אותך, את הילדים או את עצמו?",
    "האם אי פעם נזקקת לטיפול רפואי (כולל ביקור במיון) עקב פגיעה פיזית ממנו?",
    "האם האלימות הפיזית מחמירה בתדירותה או בחומרתה?",
  ] },
  { title: "חלק ב׳: אלימות פסיכולוגית, רגשית ומעקב", qs: [
    "האם הוא מונע ממך גישה לכסף, טלפון, תחבורה או טיפול רפואי?",
    "האם הוא מקנא בצורה קיצונית או מאשים אותך בבגידה?",
    "האם הוא עוקב אחרייך, מתקשר שוב ושוב או משתמש באמצעים טכנולוגיים כדי לדעת היכן את?",
    "האם הוא הרס רכוש שהיה חשוב לך (תמונות, חפצים אישיים)?",
    "האם יש לו היסטוריה של אלימות כלפי אנשים אחרים או חיות מחמד?",
  ] },
  { title: "חלק ג׳: מאפיינים נוספים", qs: [
    "האם הוא משתמש בסמים או אלכוהול באופן קבוע או מופרז?",
    "האם הוא מאיים שתאבדי את הילדים אם תעזבי אותו?",
    "האם יש שינוי דרמטי לאחרונה בנסיבות חייו (אובדן עבודה, פרידה מבת זוג קודמת)?",
  ] },
];
const OPTS = [{ label: "כן", pts: 2 }, { label: "לעיתים", pts: 1 }, { label: "לא", pts: 0 }];
const BASE = "font: inherit; font-weight: 700; font-size: 16px; min-width: 76px; min-height: 44px; padding: 8px 14px; border-radius: 999px; cursor: pointer; ";
const ON = "background: #23202A; color: #FFFFFF; border: 2px solid #23202A;";
const OFF = "background: #FFFFFF; color: #23202A; border: 2px solid #8A7F88;";

// "Yes" or "sometimes" on weapon threats, strangulation or death threats means danger to life at any score.
const CRITICAL = [1, 2, 3];
const HIGH_SCORE = 15;

const $ = (id) => document.getElementById(id);
const answers = {};
let wasDone = false;
let wasDanger = false;
const root = document.getElementById("quiz");
const buttons = {};
let n = 0;
for (const part of PARTS) {
  const sec = document.createElement("div");
  sec.innerHTML = `<h2 style="margin: 0 0 8px; font-family: 'Frank Ruhl Libre', serif; font-size: 30px; color: #23202A"></h2><p style="margin: 0 0 20px; font-size: 15px; color: #625A68">כן – 2 נקודות · לעיתים – נקודה אחת · לא – 0 נקודות</p><div style="display: flex; flex-direction: column; gap: 12px"></div>`;
  sec.querySelector("h2").textContent = part.title;
  const list = sec.querySelector("div");
  for (const text of part.qs) {
    n += 1;
    const id = n;
    const fs = document.createElement("fieldset");
    fs.style.cssText = "margin: 0; border: 1px solid #F1DDE4; border-radius: 14px; padding: 18px 22px; display: flex; flex-wrap: wrap; gap: 12px 24px; align-items: center; justify-content: space-between";
    const lg = document.createElement("legend");
    lg.style.cssText = "position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0)";
    lg.textContent = text;
    const p = document.createElement("p");
    p.style.cssText = "margin: 0; flex: 999 1 360px; font-size: 18px; color: #23202A";
    p.innerHTML = `<span style="color: #A23B62; font-weight: 700">${id}.</span> `;
    p.append(document.createTextNode(text));
    const row = document.createElement("div");
    row.style.cssText = "display: flex; flex-wrap: wrap; gap: 8px; flex: 1 1 auto";
    buttons[id] = [];
    for (const o of OPTS) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = o.label;
      b.addEventListener("click", () => { answers[id] = o.pts; update(); });
      buttons[id].push({ b, pts: o.pts });
      row.append(b);
    }
    fs.append(lg, p, row);
    list.append(fs);
  }
  root.append(sec);
}

function update() {
  for (const [id, list] of Object.entries(buttons)) {
    for (const { b, pts } of list) {
      const sel = answers[id] === pts;
      b.style.cssText = BASE + (sel ? ON : OFF);
      b.setAttribute("aria-pressed", sel ? "true" : "false");
    }
  }
  const vals = Object.values(answers);
  const score = vals.reduce((a, b) => a + b, 0);
  const done = vals.length === n;
  const danger = done && (score >= HIGH_SCORE || CRITICAL.some((id) => answers[id] > 0));
  const left = Object.keys(buttons).filter((id) => !(id in answers));
  $("answered").textContent = vals.length;
  $("missing").textContent = vals.length && left.length && left.length <= 5 ? ` נשארו השאלות: ${left.join(", ")}.` : "";
  $("score").textContent = score;
  $("counts").textContent = OPTS.map((o) => `${o.label}: ${vals.filter((v) => v === o.pts).length}`).join(" · ");
  $("pending").hidden = done;
  $("summary").hidden = !done;
  $("res-low").hidden = !done || danger || score > 6;
  $("res-mid").hidden = !done || danger || score <= 6;
  $("res-high").hidden = !danger;
  if (danger && !wasDanger) showEmergency(true);
  else if (done && !wasDone) toSummary();
  wasDone = done;
  wasDanger = danger;
}
function toSummary() {
  $("summary-title").focus({ preventScroll: true });
  $("summary").scrollIntoView({ block: "center" });
}
function showEmergency(on) {
  $("quiz-view").hidden = on;
  $("emergency-view").hidden = !on;
  if (on) { window.scrollTo(0, 0); $("emergency-title").focus({ preventScroll: true }); }
  else toSummary();
}
$("open-emergency").addEventListener("click", () => showEmergency(true));
$("back-to-quiz").addEventListener("click", () => showEmergency(false));
$("reset").addEventListener("click", () => { for (const k of Object.keys(answers)) delete answers[k]; update(); window.scrollTo(0, 0); });
update();
