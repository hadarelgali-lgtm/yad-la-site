// Renders a Wix Form from its live schema and drives it through Wix's form store.
// Fields are never named here: the owner can change them in the Wix dashboard.
import { createFormStore, FORM_ERROR } from "./wix/form-store.js";

const HE = {
  "This field is required.": "יש למלא את השדה הזה.",
  "Enter a first name.": "יש להזין שם.",
  "Enter a last name.": "יש להזין שם משפחה.",
  "Enter an email address like example@mysite.com.": "יש להזין כתובת מייל תקינה, למשל name@gmail.com.",
  "Enter a phone number.": "יש להזין מספר טלפון.",
  "Enter a valid phone number.": "יש להזין מספר טלפון תקין.",
  "Choose an option.": "יש לבחור אפשרות.",
  "Check the box to continue.": "יש לסמן את התיבה כדי להמשיך.",
  "Enter an answer.": "יש למלא את השדה הזה.",
  "The chosen value is not allowed.": "האפשרות שנבחרה אינה זמינה.",
  "The spam check did not pass. Please try again.": "בדיקת האבטחה לא עברה. נסי שוב.",
  "This form no longer exists.": "הטופס אינו זמין כרגע.",
  "The form could not be loaded. Please try again.": "לא הצלחנו לטעון את הטופס. נסי לרענן את העמוד.",
};
const he = (msg) => (msg ? HE[msg] || (/[֐-׿]/.test(msg) ? msg : "משהו לא תקין בשדה הזה. נסי שוב.") : "");

const INPUT_CSS = "font: inherit; font-weight: 400; padding: 12px 14px; border: 1px solid #8A7F88; border-radius: 10px; min-height: 48px; box-sizing: border-box; width: 100%; background: #FFFFFF; color: #23202A";

function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "style") n.style.cssText = v;
    else if (k === "text") n.textContent = v;
    else n.setAttribute(k, v === true ? "" : v);
  }
  for (const k of kids) if (k) n.append(k);
  return n;
}

// Israeli numbers typed locally (050-1234567) become E.164 (+972501234567), which Wix requires.
function toE164(raw, country) {
  const s = String(raw || "").replace(/[^\d+]/g, "");
  if (country === "IL" && /^0\d{8,9}$/.test(s)) return "+972" + s.slice(1);
  if (/^972\d{8,9}$/.test(s)) return "+" + s;
  return s;
}

export function mountWixForm(root) {
  const formId = root.dataset.formId;
  const thanksTitle = root.dataset.thanksTitle || "תודה, הפרטים התקבלו";
  const backHref = root.dataset.backHref;
  const backText = root.dataset.backText;
  const store = createFormStore({ formId });
  let built = null; // { formEl, targets: Set, errEls: Map, button, formErr }
  const touched = new Set();
  let submitted = false;

  function errorNode(target) {
    return el("p", { id: `err-${target}`, role: "alert", style: "margin: 4px 0 0; color: #9B1048; font-size: 14px; font-weight: 600; min-height: 0" });
  }

  function labelText(f, form) {
    const req = f.required && form.requiredIndicator !== "NONE";
    const mark = form.requiredIndicator === "TEXT" ? " (חובה)" : " *";
    return el("span", {}, document.createTextNode(f.label), req ? el("span", { "aria-hidden": "true", style: "color: #A23B62", text: mark }) : null);
  }

  function control(f, form) {
    const name = f.target;
    const describedBy = `err-${name}`;
    const onBlur = () => { touched.add(name); store.validate(name); };
    const need = f.required ? "true" : null;
    const wrap = el("div", { "data-target": name, style: "display: flex; flex-direction: column; gap: 6px" });

    if (f.control === "checkbox") {
      const box = el("input", { type: "checkbox", "aria-required": need, name, id: `f-${name}`, "aria-describedby": describedBy, style: "width: 20px; height: 20px; margin: 2px 0 0; flex: none; accent-color: #23202A" });
      box.checked = !!store.getState().values[name];
      box.addEventListener("change", () => { store.setValue(name, box.checked); touched.add(name); store.validate(name); });
      const lab = el("label", { for: `f-${name}`, style: "display: flex; gap: 10px; align-items: flex-start; font-size: 15px; color: #3D3843; cursor: pointer" }, box, labelText(f, form));
      wrap.append(lab, errorNode(name));
      return wrap;
    }

    if (f.control === "radio") {
      const fs = el("fieldset", { role: f.required ? "radiogroup" : null, "aria-required": need, style: "margin: 0; padding: 0; border: none; display: flex; flex-direction: column; gap: 10px", "aria-describedby": describedBy });
      fs.append(el("legend", { style: "font-weight: 600; color: #23202A; padding: 0; margin-bottom: 10px" }, labelText(f, form)));
      const row = el("div", { style: "display: flex; flex-wrap: wrap; gap: 10px" });
      f.choices.forEach((c, i) => {
        const r = el("input", { type: "radio", name, value: c.value, id: `f-${name}-${i}`, style: "width: 18px; height: 18px; margin: 0; accent-color: #23202A" });
        r.checked = store.getState().values[name] === c.value;
        r.addEventListener("change", () => { store.setValue(name, c.value); touched.add(name); store.validate(name); });
        row.append(el("label", { for: `f-${name}-${i}`, style: "display: inline-flex; gap: 10px; align-items: center; border: 1px solid #8A7F88; border-radius: 999px; padding: 10px 20px; min-height: 48px; box-sizing: border-box; cursor: pointer" }, r, el("span", { text: c.label })));
      });
      fs.append(row);
      wrap.append(fs, errorNode(name));
      return wrap;
    }

    let input;
    if (f.control === "select") {
      input = el("select", { name, id: `f-${name}`, style: INPUT_CSS });
      input.append(el("option", { value: "", text: "בחרי…" }));
      for (const c of f.choices) input.append(el("option", { value: c.value, text: c.label }));
      input.value = store.getState().values[name] || "";
      input.addEventListener("change", () => store.setValue(name, input.value));
    } else if (f.control === "textarea" || f.identifier === "TEXT_AREA") {
      input = el("textarea", { name, id: `f-${name}`, rows: "3", style: INPUT_CSS + "; resize: vertical", placeholder: f.placeholder || null });
      input.value = store.getState().values[name] || "";
      input.addEventListener("input", () => store.setValue(name, input.value));
    } else {
      const type = { email: "email", phone: "tel", url: "url", number: "number", date: "date", time: "time", datetime: "datetime-local" }[f.control] || "text";
      const ac = f.identifier === "CONTACTS_EMAIL" ? "email" : f.identifier === "CONTACTS_PHONE" ? "tel" : f.identifier === "CONTACTS_FIRST_NAME" ? "name" : null;
      input = el("input", { type, name, id: `f-${name}`, style: INPUT_CSS, placeholder: f.placeholder || (f.control === "phone" ? "050-1234567" : null), autocomplete: ac, dir: f.control === "phone" || f.control === "email" ? "ltr" : null, inputmode: f.control === "phone" ? "tel" : null });
      if (f.control === "phone") {
        input.addEventListener("input", () => store.setValue(name, toE164(input.value, f.phoneCountry)));
      } else {
        input.value = store.getState().values[name] || "";
        input.addEventListener("input", () => store.setValue(name, input.value));
      }
    }
    if (f.readOnly) input.disabled = true;
    input.setAttribute("aria-describedby", describedBy);
    if (need) input.setAttribute("aria-required", "true");
    input.addEventListener("blur", onBlur);
    wrap.append(el("label", { for: `f-${name}`, style: "font-weight: 600; color: #23202A" }, labelText(f, form)), input);
    if (f.description) wrap.append(el("span", { style: "font-size: 14px; color: #625A68", text: f.description }));
    wrap.append(errorNode(name));
    return wrap;
  }

  function build(s) {
    const form = s.form;
    const formEl = el("form", { novalidate: true, style: "display: flex; flex-direction: column; gap: 20px" });
    const step = form.steps[s.step] || form.steps[0];
    const fields = form.fields.filter((x) => !step || x.stepId === step.id || form.steps.length <= 1);
    for (const f of fields) formEl.append(control(f, form));
    const formErr = el("p", { role: "alert", style: "margin: 0; color: #9B1048; font-weight: 600" });
    const button = el("button", { type: "submit", style: "align-self: flex-start; background: #23202A; color: #FFFFFF; border: none; font: inherit; font-weight: 700; padding: 14px 36px; border-radius: 999px; min-height: 48px; cursor: pointer", text: form.submitText || "שליחה" });
    const note = el("p", { style: "margin: 0; font-size: 14px; color: #625A68" }, el("span", { style: "color: #A23B62", text: "*" }), document.createTextNode(" " + (root.dataset.note || "שדה חובה.")));
    formEl.append(formErr, button, note);
    formEl.addEventListener("submit", async (e) => {
      e.preventDefault();
      submitted = true;
      await store.submit(e);
      const bad = root.querySelector('[aria-invalid="true"]');
      if (bad) bad.focus();
    });
    root.replaceChildren(formEl);
    built = { formEl, button, formErr, targets: fields.map((x) => x.target).join("|") };
  }

  function render() {
    const s = store.getState();
    if (s.outcome) {
      const msg = s.outcome.message || "";
      if (s.outcome.url) { if (s.outcome.newTab) window.open(s.outcome.url); else window.location.assign(s.outcome.url); return; }
      const box = el("div", { role: "status", tabindex: "-1", style: "text-align: center; padding: 40px 8px; display: flex; flex-direction: column; align-items: center; gap: 16px" },
        el("img", { src: "assets/hands.svg", alt: "", "aria-hidden": "true", style: "height: 48px; width: auto; display: block" }),
        el("h2", { style: "margin: 0; font-family: 'Frank Ruhl Libre', serif; font-size: 32px; color: #23202A", text: thanksTitle }));
      for (const p of msg.split("\n").filter(Boolean)) box.append(el("p", { style: "margin: 0; font-size: 18px", text: p }));
      if (backHref) box.append(el("a", { href: backHref, style: "font-weight: 700", text: backText || "חזרה" }));
      root.replaceChildren(box);
      box.focus();
      built = null;
      return;
    }
    if (!s.form) {
      if (s.errors[FORM_ERROR]) { root.replaceChildren(el("p", { role: "alert", style: "margin: 0; color: #9B1048; font-weight: 600", text: he(s.errors[FORM_ERROR]) })); return; }
      if (!root.firstChild) root.append(el("p", { style: "margin: 0; color: #625A68", text: "טוען את הטופס…" }));
      return;
    }
    if (s.closed) { root.replaceChildren(el("p", { style: "margin: 0", text: s.form.disabledMessage || "הטופס אינו מקבל פניות כרגע." })); built = null; return; }
    const step = s.form.steps[s.step] || s.form.steps[0];
    const targets = s.form.fields.filter((x) => !step || x.stepId === step.id || s.form.steps.length <= 1).map((x) => x.target).join("|");
    if (!built || built.targets !== targets) build(s);
    for (const f of s.form.fields) {
      const show = submitted || touched.has(f.target);
      const msg = show ? he(s.errors[f.target]) : "";
      const p = built.formEl.querySelector(`#err-${CSS.escape(f.target)}`);
      if (p) p.textContent = msg;
      built.formEl.querySelectorAll(`[name="${CSS.escape(f.target)}"]`).forEach((n) => n.setAttribute("aria-invalid", msg ? "true" : "false"));
    }
    built.formErr.textContent = he(s.errors[FORM_ERROR]);
    built.button.disabled = s.loading;
    built.button.style.opacity = s.loading ? "0.6" : "1";
  }

  store.subscribe(render);
  render();
  store.start();
}

document.querySelectorAll("[data-form-id]").forEach(mountWixForm);
