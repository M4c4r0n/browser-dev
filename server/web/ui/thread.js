import { el } from "./dom.js";
import { linkify, renderMarkdown } from "./markdown.js";

const USER_STATUSES = new Set(["open", "answered", "cancelled"]);

const pad = (n) => String(n).padStart(2, "0");

function timeNode(created) {
  const d = new Date(created);
  if (Number.isNaN(d.getTime())) return [];
  const now = new Date();
  const hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const md = `${d.getMonth() + 1}/${d.getDate()}`;
  const sameDay = d.toDateString() === now.toDateString();
  const text = sameDay ? hm : d.getFullYear() === now.getFullYear() ? `${md} ${hm}` : `${d.getFullYear()}/${md} ${hm}`;
  const full = `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${hm}`;
  return [el("time", { className: "mtime", dateTime: d.toISOString(), title: full, textContent: text })];
}

export function messageNode(m, store, latest = false) {
  if (!USER_STATUSES.has(m.status)) {
    return el("div", { className: `msg claude md${latest ? " latest" : ""}`, tabIndex: 0 }, [...timeNode(m.created), ...renderMarkdown(m.text)]);
  }
  const cancelled = m.status === "cancelled";
  const processing = !cancelled && store.processing.has(m.created);
  const queued = !cancelled && !processing && store.queued.has(m.created);
  const classes = ["msg", cancelled && "cancelled", processing && "processing", queued && "queued", (processing || queued) && "withbtn"];
  const node = el("div", { className: classes.filter(Boolean).join(" "), tabIndex: 0 }, [...timeNode(m.created), el("div", { className: "mtext" }, linkify(m.text))]);
  if (processing || queued) {
    const button = el("button", {
      className: "msgbtn",
      type: "button",
      textContent: processing ? "■ 停止" : "× 取消",
      title: processing ? "この処理を止めて、このコメントを取り消す。後ろのコメントは残る" : "このコメントだけを取り消す",
    });
    button.addEventListener("click", async () => {
      button.disabled = true;
      try {
        await store.cancel(m.created);
      } catch (e) {
        alert(`取り消せませんでした: ${e.message}`);
        button.disabled = false;
      }
    });
    node.append(button);
  }
  return node;
}

// latest 以外の時刻は、マウスを乗せるかフォーカスしたときだけ出る (thread.css)
export function renderThread(list, store) {
  const last = list.findLastIndex((m) => !USER_STATUSES.has(m.status));
  return list.map((m, i) => messageNode(m, store, i === last));
}

export const hasActive = (list, store) => list.some((m) => m.status === "open" && (store.processing.has(m.created) || store.queued.has(m.created)));

export const pendingNodes = (texts) => texts.map((t) => el("div", { className: "msg pending" }, linkify(t)));

const elapsed = (since) => {
  const s = Math.max(0, Math.floor((Date.now() - since) / 1000));
  return `${Math.floor(s / 60)}:${pad(s % 60)}`;
};

let ticking = 0;
function tick() {
  const nodes = document.querySelectorAll(".working-row .wtime");
  if (!nodes.length) { clearInterval(ticking); ticking = 0; return; }
  nodes.forEach((n) => { n.textContent = elapsed(Number(n.dataset.since)); });
}

// 返事が来る位置に「いま動いている」ことを出す。whole が真なら、この作業の claude が何をしていても出す
// (メインの会話)。偽なら、渡した会話のメッセージを処理しているときだけ出す (成果物上のコメント)
export function workingNode(list, store, { whole = false } = {}) {
  const thinking = list.some((m) => m.status === "open" && store.processing.has(m.created));
  if (!thinking && !(whole && store.working)) return [];
  const bg = [store.agents && `エージェント ${store.agents}`, store.commands && `コマンド ${store.commands}`].filter(Boolean);
  const label = thinking || !bg.length ? "考えています" : `裏で作業しています (${bg.join("・")})`;
  const since = store.workingSince;
  const time = el("span", { className: "wtime", textContent: elapsed(since) });
  time.dataset.since = String(since);
  const node = el("div", { className: "working-row", role: "status" }, [
    el("span", { className: "wdots", ariaHidden: "true" }, [el("i"), el("i"), el("i")]),
    el("span", { className: "wlabel", textContent: label }),
    time,
  ]);
  if (!ticking) ticking = setInterval(tick, 1000);
  return [node];
}
