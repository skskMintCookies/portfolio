const BOARD_SIZE = 5;
const CELL_SIZE = 100;
const CENTER = CELL_SIZE / 2;
const MIDDLE_ROW = Math.floor(BOARD_SIZE / 2);
const START = MIDDLE_ROW * BOARD_SIZE;
const GOAL = START + BOARD_SIZE - 1;
const NORTH = 1;
const EAST = 2;
const SOUTH = 4;
const WEST = 8;
const ALL_DIRECTIONS = NORTH | EAST | SOUTH | WEST;
const DIRECTIONS = [
  { bit: NORTH, opposite: SOUTH, row: -1, col: 0, label: "上" },
  { bit: EAST, opposite: WEST, row: 0, col: 1, label: "右" },
  { bit: SOUTH, opposite: NORTH, row: 1, col: 0, label: "下" },
  { bit: WEST, opposite: EAST, row: 0, col: -1, label: "左" },
];
const PIPE_TYPES = [NORTH | SOUTH, NORTH | EAST, NORTH | EAST | WEST];
const RIBBON_COLORS = Object.freeze({
  rosePink: "#c77d89",
  berryRed: "#a64d5d",
  cocoaBrown: "#805443",
  apricot: "#d58a60",
});
const TURN_DEGREES = 90;
const TURN_DURATION_MS = 180;
const COOKIE_POSITIONS = [
  [32, 45],
  [73, 44],
  [52, 37],
  [42, 51],
  [64, 50],
];
const BEND_RADIUS = CELL_SIZE / 4;
const COOKIE_INTERVAL_SECONDS = 0.25;
const COOKIE_CELL_SECONDS = 0.12;
const SVG_NS = "http://www.w3.org/2000/svg";
const PHASE = Object.freeze({ PLAYING: "playing", DELIVERING: "delivering", PACKING: "packing", PACKED: "packed" });

function choose(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function shuffle(items) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

function neighbor(index, direction) {
  const row = Math.floor(index / BOARD_SIZE) + direction.row;
  const col = (index % BOARD_SIZE) + direction.col;
  return row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE ? row * BOARD_SIZE + col : null;
}

function rotate(mask) {
  return ((mask << 1) | (mask >> (DIRECTIONS.length - 1))) & ALL_DIRECTIONS;
}

function orientations(mask) {
  const result = [mask];
  for (let next = rotate(mask); next !== mask; next = rotate(next)) {
    result.push(next);
  }
  return result;
}

function trace(board) {
  const parents = new Map();
  if (board[START] & WEST) {
    parents.set(START, null);
    const queue = [START];
    for (let cursor = 0; cursor < queue.length; cursor++) {
      const index = queue[cursor];
      for (const direction of DIRECTIONS) {
        if (!(board[index] & direction.bit)) continue;
        const next = neighbor(index, direction);
        if (next === null || parents.has(next) || !(board[next] & direction.opposite)) continue;
        parents.set(next, index);
        queue.push(next);
      }
    }
  }
  const route = [];
  if (parents.has(GOAL) && board[GOAL] & EAST) {
    for (let index = GOAL; index !== null; index = parents.get(index)) {
      route.push(index);
    }
    route.reverse();
  }
  return { connected: new Set(parents.keys()), route };
}

function buildSolvedBoard() {
  const visited = new Set([START]);
  const route = [START];

  function findRoute(index) {
    if (index === GOAL) return true;
    for (const direction of shuffle(DIRECTIONS)) {
      const next = neighbor(index, direction);
      if (next === null || visited.has(next)) continue;
      visited.add(next);
      route.push(next);
      if (findRoute(next)) return true;
      route.pop();
    }
    return false;
  }

  findRoute(START);
  const board = Array.from({ length: BOARD_SIZE ** 2 }, () => choose(orientations(choose(PIPE_TYPES))));
  route.forEach((index, position) => {
    const previous = route[position - 1];
    const next = route[position + 1];
    const inlet = position === 0 ? WEST : DIRECTIONS.find((direction) => neighbor(index, direction) === previous).bit;
    const outlet = position === route.length - 1 ? EAST : DIRECTIONS.find((direction) => neighbor(index, direction) === next).bit;
    board[index] = inlet | outlet;
  });
  const branch = choose(route);
  board[branch] |= choose(DIRECTIONS.filter((direction) => !(board[branch] & direction.bit))).bit;
  return board;
}

function scrambleBoard(solved) {
  const board = solved.map((mask) => choose(orientations(mask)));
  if (trace(board).route.length) {
    board[START] = choose(orientations(board[START]).filter((mask) => !(mask & WEST)));
  }
  return board;
}

async function initialize() {
  const markupUrl = new URL("../html/portfolio-minigame.html", import.meta.url);
  const response = await fetch(markupUrl);
  if (!response.ok) throw new Error("クッキー工場の読み込みに失敗しました: " + response.status);
  const template = document.createElement("template");
  template.innerHTML = await response.text();
  const stylesheet = document.createElement("link");
  stylesheet.rel = "stylesheet";
  stylesheet.href = new URL("../css/portfolio-minigame.css", import.meta.url);
  await new Promise((resolve, reject) => {
    stylesheet.addEventListener("load", resolve, { once: true });
    stylesheet.addEventListener("error", () => {
      stylesheet.remove();
      reject(new Error("クッキー工場のスタイルを読み込めませんでした。"));
    }, { once: true });
    document.head.append(stylesheet);
  });
  document.body.append(template.content);

  const dialog = document.getElementById("mint-cookie-factory");
  const boardElement = dialog.querySelector("[data-cookie-board]");
  const oven = dialog.querySelector("[data-cookie-oven]");
  const gift = dialog.querySelector("[data-cookie-gift]");
  const transport = dialog.querySelector("[data-cookie-transport]");
  const cookies = dialog.querySelector("[data-cookie-tokens]");
  const filledCookies = gift.querySelector("[data-cookie-fill]");
  const ribbon = gift.querySelector("[data-cookie-ribbon]");
  const viewport = window.visualViewport;
  const status = dialog.querySelector("[data-cookie-status]");
  const newGameButton = dialog.querySelector("[data-cookie-new]");
  const closeButton = dialog.querySelector("[data-cookie-close]");
  let board = [];
  let tiles = [];
  let phase = PHASE.PLAYING;

  dialog.style.setProperty("--cookie-rows", BOARD_SIZE);
  dialog.style.setProperty("--cookie-columns", BOARD_SIZE + 2);
  dialog.style.setProperty("--cookie-turn-duration", TURN_DURATION_MS + "ms");
  oven.style.gridRow = gift.style.gridRow = MIDDLE_ROW + 1;
  oven.style.gridColumn = 1;
  gift.style.gridColumn = BOARD_SIZE + 2;
  transport.setAttribute("viewBox", "0 0 " + (BOARD_SIZE + 2) * CELL_SIZE + " " + BOARD_SIZE * CELL_SIZE);

  function svgElement(name, attributes = {}) {
    const element = document.createElementNS(SVG_NS, name);
    for (const [key, value] of Object.entries(attributes)) {
      element.setAttribute(key, value);
    }
    return element;
  }

  function pointToward(center, endpoint) {
    const distance = Math.abs(endpoint[0] - center[0]) + Math.abs(endpoint[1] - center[1]);
    return center.map((value, axis) => value + (endpoint[axis] - value) * BEND_RADIUS / distance);
  }

  function bend(previous, center, next) {
    const before = pointToward(center, previous);
    const after = pointToward(center, next);
    return "L" + before.join(" ") + " Q" + center.join(" ") + " " + after.join(" ");
  }

  function isElbow(mask) {
    return mask === (NORTH | EAST) || mask === (EAST | SOUTH) || mask === (SOUTH | WEST) || mask === (WEST | NORTH);
  }

  function pipePath(mask) {
    const center = [CENTER, CENTER];
    const ends = DIRECTIONS.filter((direction) => mask & direction.bit)
      .map((direction) => [CENTER + direction.col * CENTER, CENTER + direction.row * CENTER]);
    if (isElbow(mask)) {
      return "M" + ends[0].join(" ") + " " + bend(ends[0], center, ends[1]) + " L" + ends[1].join(" ");
    }
    return ends.map((end) => "M" + center.join(" ") + " L" + end.join(" ")).join(" ");
  }

  function updateLabel(index) {
    const row = Math.floor(index / BOARD_SIZE) + 1;
    const col = (index % BOARD_SIZE) + 1;
    const openings = DIRECTIONS.filter((direction) => board[index] & direction.bit)
      .map((direction) => direction.label)
      .join("・");
    tiles[index].setAttribute("aria-label", row + "行" + col + "列、接続口：" + openings + "。90度回転");
  }

  function updateConnections() {
    const { connected, route } = trace(board);
    tiles.forEach((tile, index) => {
      tile.classList.toggle("is-connected", connected.has(index));
    });
    gift.classList.toggle("is-connected", route.length > 0);
    if (route.length) deliver(route);
  }

  function createTile(mask, index) {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "mint-cookie-tile";
    tile.style.gridRow = Math.floor(index / BOARD_SIZE) + 1;
    tile.style.gridColumn = (index % BOARD_SIZE) + 2;
    const svg = svgElement("svg", { viewBox: "0 0 " + CELL_SIZE + " " + CELL_SIZE, "aria-hidden": "true" });
    const pipe = svgElement("g", { class: "mint-cookie-pipe" });
    const path = pipePath(mask);
    for (const className of ["mint-cookie-pipe-edge", "mint-cookie-pipe-body", "mint-cookie-pipe-gloss"]) {
      pipe.append(svgElement("path", { d: path, class: className }));
    }
    svg.append(pipe);
    tile.append(svg);
    let turns = 0;
    tile.addEventListener("click", () => {
      if (phase !== PHASE.PLAYING) return;
      board[index] = rotate(board[index]);
      turns++;
      pipe.style.transform = "rotate(" + turns * TURN_DEGREES + "deg)";
      updateLabel(index);
      updateConnections();
    });
    return tile;
  }

  function setPhase(next) {
    phase = next;
    dialog.dataset.cookiePhase = next;
  }

  function startGame() {
    cookies.replaceChildren();
    filledCookies.replaceChildren();
    tiles.forEach((tile) => tile.remove());
    setPhase(PHASE.PLAYING);
    gift.style.setProperty("--cookie-ribbon-color", choose(Object.values(RIBBON_COLORS)));
    board = scrambleBoard(buildSolvedBoard());
    tiles = board.map(createTile);
    boardElement.append(...tiles);
    tiles.forEach((_, index) => updateLabel(index));
    status.textContent = "輸送管を回して、オーブンからギフトボックスまでつなげよう！";
    updateConnections();
  }

  function finishDelivery() {
    cookies.replaceChildren();
    setPhase(PHASE.PACKING);
    status.textContent = "クッキーを梱包中…";
  }

  ribbon.addEventListener("animationend", (event) => {
    if (event.target !== ribbon || phase !== PHASE.PACKING || !dialog.open) return;
    setPhase(PHASE.PACKED);
    status.textContent = "できあがり！ミントクッキーのギフトをお届けしました。";
  });

  function deliveryPath(route) {
    const y = MIDDLE_ROW * CELL_SIZE + CENTER;
    const points = [
      [CENTER, y],
      ...route.map((index) => [((index % BOARD_SIZE) + 1) * CELL_SIZE + CENTER, Math.floor(index / BOARD_SIZE) * CELL_SIZE + CENTER]),
      [(BOARD_SIZE + 1) * CELL_SIZE + CENTER, y],
    ];
    const segments = route.map((index, position) => {
      const center = points[position + 1];
      return isElbow(board[index]) ? bend(points[position], center, points[position + 2]) : "L" + center.join(" ");
    });
    return ["M" + points[0].join(" "), ...segments, "L" + points.at(-1).join(" ")].join(" ");
  }

  function deliver(route) {
    setPhase(PHASE.DELIVERING);
    tiles.forEach((tile) => {
      tile.disabled = true;
    });
    status.textContent = "クッキーを輸送中…";
    newGameButton.focus();

    const path = deliveryPath(route);
    const motions = COOKIE_POSITIONS.map(([x, y], index) => {
      const cookie = svgElement("g", { visibility: "hidden" });
      const motion = svgElement("animateMotion", {
        path,
        dur: (route.length + 1) * COOKIE_CELL_SECONDS + "s",
        begin: "indefinite",
        fill: "freeze",
      });
      cookie.append(svgElement("use", { href: "#mint-cookie-token" }), motion);
      cookies.append(cookie);
      motion.addEventListener("beginEvent", () => cookie.setAttribute("visibility", "visible"), { once: true });
      motion.addEventListener("endEvent", () => {
        if (!motion.isConnected || !dialog.open || phase !== PHASE.DELIVERING) return;
        cookie.remove();
        filledCookies.append(svgElement("use", { href: "#mint-cookie-token", transform: "translate(" + x + " " + y + ") scale(0.85)" }));
        if (index === COOKIE_POSITIONS.length - 1) finishDelivery();
      }, { once: true });
      return motion;
    });
    motions.forEach((motion, index) => motion.beginElementAt(TURN_DURATION_MS / 1000 + index * COOKIE_INTERVAL_SECONDS));
  }

  newGameButton.addEventListener("click", startGame);
  closeButton.addEventListener("click", () => dialog.close());
  function updateViewport() {
    dialog.style.setProperty("--cookie-view-width", viewport.width + "px");
    dialog.style.setProperty("--cookie-view-height", viewport.height + "px");
    dialog.style.setProperty("--cookie-view-left", viewport.offsetLeft + "px");
    dialog.style.setProperty("--cookie-view-top", viewport.offsetTop + "px");
  }

  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    cookies.replaceChildren();
    setPhase(PHASE.PLAYING);
    viewport.removeEventListener("resize", updateViewport);
    viewport.removeEventListener("scroll", updateViewport);
  });

  return function openGame() {
    if (dialog.open) return;
    startGame();
    updateViewport();
    dialog.showModal();
    viewport.addEventListener("resize", updateViewport);
    viewport.addEventListener("scroll", updateViewport);
  };
}

let gameInitialization;

export async function play() {
  gameInitialization ??= initialize();
  const openGame = await gameInitialization;
  openGame();
}
