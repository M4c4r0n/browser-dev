import { el } from "../dom.js";

const THEMES = [
  ["classic", "クラシック", "これまでの見た目"],
  ["neo", "Neo", "枠を減らした、IDE らしい見た目"],
];
const SCHEMES = [["auto", "OS に合わせる"], ["light", "明るい"], ["dark", "暗い"]];

function section(label, body) {
  return el("div", { className: "set-sec" }, [el("div", { className: "set-label", textContent: label }), body]);
}

function themePicker(onChange) {
  const current = window.bdevTheme.get().theme;
  const cards = THEMES.map(([value, name, note]) => {
    const card = el("button", { type: "button", className: `set-theme ${value}${value === current ? " on" : ""}` }, [
      el("span", { className: "set-preview" }, [el("i"), el("i")]),
      el("b", { textContent: name }),
      el("small", { textContent: note }),
    ]);
    card.addEventListener("click", () => {
      window.bdevTheme.set({ theme: value });
      cards.forEach((other) => other.classList.toggle("on", other === card));
      onChange();
    });
    return card;
  });
  return el("div", { className: "set-themes" }, cards);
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
  const seg = el("div", { className: "k-seg" }, buttons);
  // テーマを変えると既定の明暗も変わりうるので、選択状態を読み直せるようにしておく
  seg.sync = () => {
    const now = window.bdevTheme.get().scheme;
    buttons.forEach((btn, i) => btn.classList.toggle("on", SCHEMES[i][0] === now));
  };
  return seg;
}

export function openSettings() {
  if (document.querySelector(".set-back")) return;
  const box = el("div", { className: "k-modal set-box" });
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-label", "設定");
  const back = el("div", { className: "k-modal-back set-back" }, [box]);
  const opener = document.activeElement;
  const close = () => {
    back.remove();
    document.removeEventListener("keydown", onKey, true);
    opener?.focus();
  };
  const onKey = (e) => {
    if (e.key !== "Escape") return;
    e.stopPropagation();
    close();
  };
  const scheme = schemePicker();
  const done = el("button", { type: "button", className: "k-btn primary", textContent: "閉じる" });
  done.addEventListener("click", close);
  box.append(
    el("h3", { textContent: "設定" }),
    section("テーマ", themePicker(() => scheme.sync())),
    section("表示", scheme),
    el("div", { className: "k-modal-acts" }, [done]),
  );
  back.addEventListener("click", (e) => { if (e.target === back) close(); });
  document.addEventListener("keydown", onKey, true);
  document.body.append(back);
  (box.querySelector("button.on") || box.querySelector("button")).focus();
}
