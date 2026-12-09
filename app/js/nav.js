// Chuyển màn hình đơn giản, có ngăn xếp để quay lại.

const screens = {};
let root = null;
let current = null;
let stack = [];

export function initNav(rootEl, screenMap) {
  root = rootEl;
  Object.assign(screens, screenMap);
}

export function go(name, params = {}, replace = false) {
  if (current?.cleanup) current.cleanup();
  if (!replace && current) stack.push(current.route);
  const res = screens[name]({ params });
  root.replaceChildren(res.el);
  current = { route: { name, params }, cleanup: res.cleanup };
}

export function back() {
  const prev = stack.pop();
  go(prev ? prev.name : 'home', prev ? prev.params : {}, true);
}

export function home() {
  stack = [];
  go('home', {}, true);
}

export function reset(name, params = {}) {
  stack = [];
  go(name, params, true);
}

export function currentName() {
  return current?.route.name;
}

export function appRoot() {
  return root;
}
