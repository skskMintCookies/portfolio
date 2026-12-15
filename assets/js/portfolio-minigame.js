(() => {
  "use strict";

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
  const TURN_DEGREES = 90;
  const TURN_DURATION_MS = 180;
  const COOKIE_COUNT = 5;
  const COOKIE_INTERVAL_SECONDS = 0.25;
  const COOKIE_CELL_SECONDS = 0.12;
  const SVG_NS = "http://www.w3.org/2000/svg";
  const PHASE = Object.freeze({ PLAYING: "playing", DELIVERING: "delivering", PACKED: "packed" });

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

  const dialog = document.getElementById("mint-cookie-factory");
  const boardElement = dialog.querySelector("[data-cookie-board]");
  const oven = dialog.querySelector("[data-cookie-oven]");
  const gift = dialog.querySelector("[data-cookie-gift]");
  const transport = dialog.querySelector("[data-cookie-transport]");
  const cookies = dialog.querySelector("[data-cookie-tokens]");
  const status = dialog.querySelector("[data-cookie-status]");
  const newGameButton = dialog.querySelector("[data-cookie-new]");
  const closeButton = dialog.querySelector("[data-cookie-close]");
  let board = [];
  let tiles = [];
  let phase = PHASE.PLAYING;

  boardElement.style.setProperty("--cookie-rows", BOARD_SIZE);
  boardElement.style.setProperty("--cookie-columns", BOARD_SIZE + 2);
  boardElement.style.setProperty("--cookie-turn-duration", TURN_DURATION_MS + "ms");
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

  function pipePath(mask) {
    return DIRECTIONS.filter((direction) => mask & direction.bit)
      .map((direction) => "M" + CENTER + " " + CENTER + " L" + (CENTER + direction.col * CENTER) + " " + (CENTER + direction.row * CENTER))
      .join(" ");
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
    tiles.forEach((tile) => tile.remove());
    setPhase(PHASE.PLAYING);
    board = scrambleBoard(buildSolvedBoard());
    tiles = board.map(createTile);
    boardElement.append(...tiles);
    tiles.forEach((_, index) => updateLabel(index));
    status.textContent = "輸送管を回して、製造機からギフトボックスまでつなげよう！";
    updateConnections();
  }

  function finishDelivery() {
    cookies.replaceChildren();
    setPhase(PHASE.PACKED);
    status.textContent = "できあがり！ミントクッキーのギフトをお届けしました。";
  }

  function deliveryPath(route) {
    const y = MIDDLE_ROW * CELL_SIZE + CENTER;
    const points = [
      [CENTER, y],
      ...route.map((index) => [((index % BOARD_SIZE) + 1) * CELL_SIZE + CENTER, Math.floor(index / BOARD_SIZE) * CELL_SIZE + CENTER]),
      [(BOARD_SIZE + 1) * CELL_SIZE + CENTER, y],
    ];
    return points.map((point, index) => (index === 0 ? "M" : "L") + point.join(" ")).join(" ");
  }

  function deliver(route) {
    setPhase(PHASE.DELIVERING);
    tiles.forEach((tile) => {
      tile.disabled = true;
    });
    status.textContent = "クッキーを輸送中…";
    newGameButton.focus();

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finishDelivery();
      return;
    }

    const path = deliveryPath(route);
    const motions = Array.from({ length: COOKIE_COUNT }, () => {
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
      motion.addEventListener("endEvent", () => cookie.setAttribute("visibility", "hidden"), { once: true });
      return motion;
    });
    const last = motions[motions.length - 1];
    last.addEventListener(
      "endEvent",
      () => {
        if (last.isConnected && dialog.open && phase === PHASE.DELIVERING) finishDelivery();
      },
      { once: true }
    );
    motions.forEach((motion, index) => motion.beginElementAt(TURN_DURATION_MS / 1000 + index * COOKIE_INTERVAL_SECONDS));
  }

  newGameButton.addEventListener("click", startGame);
  closeButton.addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    if (!dialog.open) cookies.replaceChildren();
  });

  window.play = () => {
    if (dialog.open) return;
    startGame();
    dialog.showModal();
  };

  console.log("%cMINT COOKIE FACTORY — 隠しゲームを発見！ Consoleで play() を実行。", "color: #16805c; font-weight: bold;");
})();
