import { api, nameOfEvent, onEvent } from "./api.js";

const sameSet = (a, b) => a.size === b.size && [...a].every((x) => b.has(x));

export function createStore(ctx) {
  let comments = [];
  let snapshot = "";
  let working = false;
  let workingSince = 0;
  let agents = 0;
  let commands = 0;
  let processing = new Set();
  let queued = new Set();
  let timer = 0;
  let unsubscribe = () => {};
  const subscribers = new Set();
  const notify = () => subscribers.forEach((fn) => fn());

  function applyState(state) {
    const nextWorking = Boolean(state && state.working);
    const nextProcessing = new Set((state && state.processing) || []);
    const nextQueued = new Set((state && state.queued) || []);
    const nextAgents = (state && state.agents) || 0;
    const nextCommands = (state && state.commands) || 0;
    if (nextWorking === working && nextAgents === agents && nextCommands === commands && sameSet(nextProcessing, processing) && sameSet(nextQueued, queued)) return;
    // サーバは動き始めた時刻を持たないので、画面が「動いている」と知った時刻から数える
    if (nextWorking && !working) workingSince = Date.now();
    working = nextWorking;
    agents = nextAgents;
    commands = nextCommands;
    processing = nextProcessing;
    queued = nextQueued;
    notify();
  }

  async function refresh() {
    try {
      const [next, detail] = await Promise.all([api.comments(ctx.work), api.work(ctx.work)]);
      applyState(detail.state);
      const json = JSON.stringify(next);
      if (json === snapshot) return;
      snapshot = json;
      comments = next;
      notify();
    } catch {}
  }

  return {
    get comments() { return comments; },
    get working() { return working; },
    get workingSince() { return workingSince; },
    get agents() { return agents; },
    get commands() { return commands; },
    get processing() { return processing; },
    get queued() { return queued; },
    subscribe(fn) { subscribers.add(fn); return () => subscribers.delete(fn); },
    refresh,
    async add(entry) {
      await api.addComment(ctx.work, entry);
      await refresh();
    },
    cancel: (created) => api.cancel(ctx.work, created),
    async start() {
      await refresh();
      unsubscribe = onEvent((event) => {
        if (nameOfEvent(event) !== ctx.work) return;
        if (event.kind === "comments") refresh();
        else if (event.kind === "state") applyState(event.state);
      });
      timer = setInterval(refresh, 15000);
    },
    stop() {
      clearInterval(timer);
      unsubscribe();
      subscribers.clear();
    },
  };
}
