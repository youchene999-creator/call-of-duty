// طبقة الشبكة: WebSocket إلى الخادم الذي قدّم الصفحة
const handlers = {};
let ws;

export const on = (type, fn) => { handlers[type] = fn; };
export const send = msg => { if (ws?.readyState === 1) ws.send(JSON.stringify(msg)); };

export function connect() {
  ws = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}`);
  ws.onopen = () => handlers.open?.();
  ws.onmessage = e => { const m = JSON.parse(e.data); handlers[m.t]?.(m); };
  ws.onclose = () => { handlers.close?.(); setTimeout(connect, 2000); };
}
