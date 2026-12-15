import { el } from "./dom.js";
import { linkify, renderMarkdown } from "./markdown.js";

const USER_STATUSES = new Set(["open", "answered", "cancelled"]);

export function messageNode(m, store) {
  if (!USER_STATUSES.has(m.status)) return el("div", { className: "msg claude md" }, renderMarkdown(m.text));
  const cancelled = m.status === "cancelled";
  const processing = !cancelled && store.processing.has(m.created);
  const queued = !cancelled && !processing && store.queued.has(m.created);
  const classes = ["msg", cancelled && "cancelled", processing && "processing", queued && "queued", (processing || queued) && "withbtn"];
  const node = el("div", { className: classes.filter(Boolean).join(" ") }, [el("div", { className: "mtext" }, linkify(m.text))]);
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

export const renderThread = (list, store) => list.map((m) => messageNode(m, store));

export const hasActive = (list, store) => list.some((m) => m.status === "open" && (store.processing.has(m.created) || store.queued.has(m.created)));

export const pendingNodes = (texts) => texts.map((t) => el("div", { className: "msg pending" }, linkify(t)));

// 返事が来る位置に「いま動いている」ことを出す。whole が真なら、この作業の claude が何をしていても出す
// (メインの会話)。偽なら、渡した会話のメッセージを処理しているときだけ出す (成果物上のコメント)
export function workingNode(list, store, { whole = false } = {}) {
  const thinking = list.some((m) => m.status === "open" && store.processing.has(m.created));
  if (!thinking && !(whole && store.working)) return [];
  const bg = [store.agents && `エージェント ${store.agents}`, store.commands && `コマンド ${store.commands}`].filter(Boolean);
  const label = thinking || !bg.length ? "考えています" : `裏で作業しています (${bg.join("・")})`;
  const node = el("div", { className: "working-row", role: "status" }, [
    el("span", { className: "wdots", ariaHidden: "true" }, [el("i"), el("i"), el("i")]),
    el("span", { className: "wlabel", textContent: label }),
  ]);
  return [node];
}
