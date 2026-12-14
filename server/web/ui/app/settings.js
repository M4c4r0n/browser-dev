import { el } from "../dom.js";

const SCHEMES = [["auto", "OS に合わせる"], ["light", "明るい"], ["dark", "暗い"]];

function section(label, body) {
  return el("div", { className: "set-sec" }, [el("div", { className: "set-label", textContent: label }), body]);
}

function schemePicker() {
  const current = window.bdevTheme.get().scheme;
  const buttons = SCHEMES.map(([value, label]) => {
    const btn = el("button", { type: "button", textContent: label, className: value === current ? "on" : "" });
    btn.addEventListener("click", () => {
      window.bdevTheme.set({ scheme: value });
      buttons.forEach((other) => other.classList.toggle("on", other === btn));
    });
    return btn;
  });
  return el("div", { className: "k-seg" }, buttons);
}

export function openSettings() {
  if (document.querySelector(".set-back")) return;
  const box = el("div", { className: "k-modal set-box" });
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-label", "設定");
  const back = el("div", { className: "k-modal-back set-back" }, [box]);
  const close = () => {
    back.remove();
    document.removeEventListener("keydown", onKey, true);
  };
  const onKey = (e) => {
    if (e.key !== "Escape") return;
    e.stopPropagation();
    close();
  };
  const done = el("button", { type: "button", className: "k-btn primary", textContent: "閉じる" });
  done.addEventListener("click", close);
  box.append(
    el("h3", { textContent: "設定" }),
    section("表示", schemePicker()),
    el("div", { className: "k-modal-acts" }, [done]),
  );
  back.addEventListener("click", (e) => { if (e.target === back) close(); });
  document.addEventListener("keydown", onKey, true);
  document.body.append(back);
  box.querySelector("button.on, button").focus();
}
