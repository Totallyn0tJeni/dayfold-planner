function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/* Dayfold planner, written in React. All data is saved in this browser. */
const {
  useState,
  useEffect
} = React;
const KEY = "dayfold.planner.v1";
const THEMES = [["blossom", "Cherry blossom"], ["sea", "Open sea"], ["desert", "Desert light"], ["night", "Night lake"], ["lantern", "Lantern festival"], ["coral", "Coral reef"], ["morning", "Morning valley"], ["moonlight", "Moonlight"]];
const PENS = ["#3b2a33", "#b8336a", "#2f6f8f"];
const TEMPLATES = [["Yearly goals", "Top three for the year\n1.\n2.\n3.\n\nWhat would make this year a good one?\n"], ["Monthly money", "Income this month:\nFixed bills:\nGroceries budget:\nSavings goal:\nWhat cost more than planned?\n"], ["Food log", "Breakfast:\nLunch:\nDinner:\nSnacks:\nWater (glasses):\nHow I felt after eating:\n"], ["Contacts and websites", "Name, role, how we know each other:\n\nWebsites and logins (do not write passwords here):\n"], ["Reading notes", "Book:\nAuthor:\nWhat I learned:\nQuotes to keep:\nNext step:\n"], ["Trip planner", "Where:\nWhen:\nBudget:\nThings to book:\nPacking list:\n"]];
const MOODS = ["", "Rough", "Low", "Okay", "Good", "Great"];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const WK = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const LOCK_MONTHS = 2; // removed items wait two months before they can be put back

/* ---------- Dates and small helpers ---------- */
const pad = n => String(n).padStart(2, "0");
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseYmd = s => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const today = () => ymd(new Date());
const addDays = (s, n) => {
  const d = parseYmd(s);
  d.setDate(d.getDate() + n);
  return ymd(d);
};
const mondayOf = s => {
  const d = parseYmd(s);
  d.setDate(d.getDate() - (d.getDay() + 6) % 7);
  return ymd(d);
};
const weekDays = s => {
  const m = mondayOf(s);
  return Array.from({
    length: 7
  }, (_, i) => addDays(m, i));
};
const fmtLong = s => parseYmd(s).toLocaleDateString(undefined, {
  weekday: "long",
  day: "numeric",
  month: "long"
});
const fmtShort = s => parseYmd(s).toLocaleDateString(undefined, {
  weekday: "short",
  day: "numeric"
});
const fmtMoney = n => "$" + Number(n || 0).toFixed(2);
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const lockDate = at => {
  const d = parseYmd(at);
  d.setMonth(d.getMonth() + LOCK_MONTHS);
  return ymd(d);
};
const timeText = e => e.start ? e.start + (e.end ? "–" + e.end : "") : "Anytime";

/* ---------- Saved data ---------- */
function defaults() {
  return {
    theme: "blossom",
    events: [],
    habits: [],
    habitLog: {},
    water: {},
    sleep: {},
    mood: {},
    journal: {},
    notes: [],
    openNote: null,
    goals: [],
    money: [],
    fund: {
      goal: 1000,
      saved: 0
    },
    reviews: {},
    life: null,
    vision: [],
    books: []
  };
}
function lifeDefaults() {
  return {
    over: JSON.parse(JSON.stringify(LIFE_OVER)),
    events: [],
    goals: [],
    extra: [],
    view: null,
    day: null
  };
}
function loadState() {
  let s;
  try {
    s = {
      ...defaults(),
      ...JSON.parse(localStorage.getItem(KEY) || "{}")
    };
  } catch (e) {
    s = defaults();
  }
  if (!s.life) s.life = lifeDefaults();
  return s;
}

/* ---------- Habits, streaks, journal ---------- */
const habitDone = (s, id, d) => !!(s.habitLog[d] && s.habitLog[d][id]);
function toggleHabit(n, id, d) {
  n.habitLog[d] = n.habitLog[d] || {};
  n.habitLog[d][id] = !n.habitLog[d][id];
}
function streak(s, id) {
  let d = today();
  if (!habitDone(s, id, d)) d = addDays(d, -1);
  let c = 0;
  while (habitDone(s, id, d)) {
    c++;
    d = addDays(d, -1);
  }
  return c;
}
function journalFor(n, d) {
  n.journal[d] = n.journal[d] || {
    grateful: ["", "", ""],
    text: "",
    goals: ""
  };
  return n.journal[d];
}
function habitTotalKept(s) {
  let c = 0;
  Object.keys(s.habitLog).forEach(d => Object.keys(s.habitLog[d] || {}).forEach(id => {
    if (s.habitLog[d][id]) c++;
  }));
  return c;
}
function activeDays(s) {
  return Object.keys(s.habitLog).filter(d => Object.values(s.habitLog[d] || {}).some(Boolean)).length;
}
function treeStage(days) {
  if (days >= 21) return "Full grown";
  if (days >= 7) return "Young tree";
  if (days >= 3) return "Sapling";
  return "Seed";
}

/* ---------- Quick entry: "Dentist Friday 3pm", "Coffee $4.50", "tomorrow call mom" ---------- */
function parseCapture(text, base) {
  const money = text.match(/\$\s?(\d+(?:\.\d{1,2})?)/);
  if (money) {
    const amount = parseFloat(money[1]);
    const note = text.replace(money[0], "").replace(/\s+/g, " ").trim();
    return {
      target: "money",
      item: {
        id: uid(),
        type: "spend",
        amount,
        category: note.split(" ")[0] || "Other",
        note,
        date: base
      },
      msg: `Filed a spend of ${fmtMoney(amount)}${note ? " for " + note : ""}`
    };
  }
  let title = text,
    date = base,
    start = null,
    kind = "task";
  const time = text.match(/\b(\d{1,2})(?::(\d{2}))?\s?(am|pm)\b/i);
  if (time) {
    let h = Number(time[1]) % 12;
    if (time[3].toLowerCase() === "pm") h += 12;
    start = pad(h) + ":" + pad(Number(time[2] || 0));
    title = title.replace(time[0], "");
    kind = "event";
  }
  const wd = text.match(/\b(mon|tue|wed|thu|fri|sat|sun)[a-z]*\b/i);
  if (wd) {
    date = addDays(mondayOf(base), WK.indexOf(wd[1].toLowerCase()));
    title = title.replace(wd[0], "");
  } else if (/\btomorrow\b/i.test(text)) {
    date = addDays(base, 1);
    title = title.replace(/\btomorrow\b/i, "");
  }
  title = title.replace(/\s+/g, " ").trim() || text.trim();
  return {
    target: "events",
    item: {
      id: uid(),
      date,
      start,
      end: null,
      title,
      kind,
      done: false
    },
    msg: `${kind === "event" ? "Event" : "Task"} added for ${fmtLong(date)}${start ? " at " + start : ""}`
  };
}

/* ---------- Life plan logic (your existing planner) ---------- */
const lifeRemoved = (L, id, base) => {
  const v = L.over[id];
  if (v && v.removed !== undefined) return !!v.removed;
  return !!(base && base.removed);
};
const lifeRemovedAt = (L, id, base) => L.over[id] && L.over[id].removedAt || base && base.updated || today();
function lifeOpps(L) {
  const short = t => t.split(" ").slice(0, 2).join(" ");
  const base = [...LIFE.apps.map(([id, title, note, status, from, to, sh]) => ({
    id,
    title,
    note,
    status,
    from,
    to,
    short: sh,
    pri: LIFE_PRI[id]
  })), ...LIFE.wishes.map(([id, title, url, note, from, to]) => ({
    id,
    title,
    url,
    note,
    status: 4,
    from,
    to,
    short: title,
    pri: LIFE_PRI[id]
  })), ...LIFE.found.map(f => ({
    ...f,
    status: f.status ?? 4,
    pri: f.pri ?? LIFE_PRI[f.id] ?? 2,
    short: short(f.title)
  })), ...L.extra.map(f => ({
    ...f,
    status: f.status ?? 4,
    pri: f.pri ?? 2,
    short: short(f.title)
  }))];
  return base.map(o => {
    const v = L.over[o.id] || {};
    return {
      ...o,
      ...v,
      removed: v.removed !== undefined ? !!v.removed : !!o.removed,
      removedAt: v.removedAt || o.updated || null,
      status: v.status !== undefined ? v.status : o.status,
      pri: v.pri ?? o.pri ?? 2
    };
  });
}
const lifeGroup = o => o.status >= 1 && o.status <= 3 ? 0 : o.status === 0 ? 1 : o.pri ?? 2;
const lifeWhen = o => o.due || o.from || "9999";
function lifeFindBase(L, id) {
  return [...lifeOpps(L), ...LIFE.planned, ...LIFE.events, ...L.events, ...LIFE.goals, ...L.goals].find(x => x.id === id);
}
function lifeRange(from, to) {
  const f = parseYmd(from).toLocaleDateString(undefined, {
    month: "long",
    day: "numeric"
  });
  if (!to || to === from) return parseYmd(from).toLocaleDateString(undefined, {
    month: "long",
    day: "numeric",
    year: "numeric"
  });
  const t = to.slice(0, 7) === from.slice(0, 7) ? parseYmd(to).getDate() : parseYmd(to).toLocaleDateString(undefined, {
    month: "long",
    day: "numeric"
  });
  return f + " to " + t + ", " + to.slice(0, 4);
}
function lifeDayItems(L, k) {
  const out = [];
  LIFE.exams.forEach(e => {
    if (e.date === k) out.push({
      title: e.title,
      note: e.note,
      exam: true,
      short: "Exam"
    });
  });
  LIFE.planned.forEach(e => {
    if (e.date === k && !lifeRemoved(L, e.id, e)) out.push({
      id: e.id,
      title: e.title,
      note: e.note,
      removable: true,
      short: e.title
    });
  });
  [...LIFE.events, ...L.events].forEach(e => {
    if (e.date === k && !lifeRemoved(L, e.id, e)) out.push({
      id: e.id,
      title: e.title,
      note: "",
      removable: true,
      short: e.title
    });
  });
  lifeOpps(L).forEach(o => {
    if (!o.removed && o.status !== 3 && o.from && o.from <= k && k <= (o.to || o.from)) {
      out.push({
        title: o.title,
        note: o.status === 2 ? "You are going" : "Not confirmed yet",
        maybe: o.status !== 2,
        short: o.short
      });
    }
  });
  return out;
}
function lifeCountdown(L) {
  const t = today(),
    c = [];
  LIFE.exams.forEach(e => c.push({
    date: e.date,
    title: e.title,
    note: e.note
  }));
  LIFE.planned.forEach(e => {
    if (!lifeRemoved(L, e.id, e)) c.push({
      date: e.date,
      title: e.title,
      note: e.note
    });
  });
  [...LIFE.events, ...L.events].forEach(e => {
    if (!lifeRemoved(L, e.id, e)) c.push({
      date: e.date,
      title: e.title,
      note: ""
    });
  });
  lifeOpps(L).forEach(o => {
    if (!o.removed && o.status === 2 && o.from) c.push({
      date: o.from,
      title: o.title,
      note: "You are going"
    });
  });
  return c.filter(x => x.date >= t).sort((a, b) => a.date.localeCompare(b.date))[0];
}

/* ---------- Shared pieces ---------- */
function eventsOn(s, d) {
  const mine = s.events.filter(e => e.date === d);
  const life = lifeDayItems(s.life, d).map(x => ({
    id: x.id || "",
    kind: "event",
    title: x.title,
    start: null,
    end: null,
    done: false,
    life: true,
    note: x.note || ""
  }));
  return [...mine, ...life].sort((a, b) => (a.start || "").localeCompare(b.start || ""));
}
function habitTotal(s, id) {
  return Object.keys(s.habitLog).filter(d => s.habitLog[d] && s.habitLog[d][id]).length;
}

/* A small tree that grows as you keep a habit. */
function Tree({
  days,
  size = 34
}) {
  const level = days >= 21 ? 3 : days >= 7 ? 2 : days >= 3 ? 1 : 0;
  const label = ["Seed", "Sapling", "Young tree", "Full grown"][level];
  return /*#__PURE__*/React.createElement("svg", {
    width: size,
    height: size,
    viewBox: "0 0 40 40",
    role: "img",
    "aria-label": label + ", " + days + " days kept",
    style: {
      flex: "none"
    }
  }, level === 0 && /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("path", {
    d: "M20 34 L20 24",
    stroke: "#6b8f4e",
    strokeWidth: "2",
    fill: "none",
    strokeLinecap: "round"
  }), /*#__PURE__*/React.createElement("ellipse", {
    cx: "23",
    cy: "23",
    rx: "4",
    ry: "2.4",
    fill: "#7fb069"
  }), /*#__PURE__*/React.createElement("ellipse", {
    cx: "17",
    cy: "26",
    rx: "3.4",
    ry: "2",
    fill: "#5b9a52"
  })), level === 1 && /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("rect", {
    x: "18.5",
    y: "24",
    width: "3",
    height: "10",
    fill: "#8a5a3c"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "20",
    cy: "20",
    r: "6",
    fill: "#7fb069"
  })), level === 2 && /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("rect", {
    x: "18.5",
    y: "20",
    width: "3",
    height: "14",
    fill: "#8a5a3c"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "20",
    cy: "16",
    r: "8",
    fill: "#7fb069"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "13",
    cy: "21",
    r: "5",
    fill: "#5b9a52"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "27",
    cy: "21",
    r: "5",
    fill: "#5b9a52"
  })), level === 3 && /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("rect", {
    x: "18",
    y: "20",
    width: "4",
    height: "15",
    fill: "#8a5a3c"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "20",
    cy: "12",
    r: "9",
    fill: "#5b9a52"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "11",
    cy: "19",
    r: "7",
    fill: "#7fb069"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "29",
    cy: "19",
    r: "7",
    fill: "#7fb069"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "20",
    cy: "23",
    r: "6",
    fill: "#4c8a48"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "23",
    cy: "9",
    r: "1.6",
    fill: "#f7b6c9"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "15",
    cy: "14",
    r: "1.6",
    fill: "#f7b6c9"
  })));
}

/* Original scenes, one per theme, drawn as simple shapes. */
const SCENES = {
  blossom: /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("rect", {
    width: "600",
    height: "160",
    fill: "#ffe3ee"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "500",
    cy: "46",
    r: "24",
    fill: "#fff6fa"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M0 118 Q150 72 300 108 T600 98 V160 H0Z",
    fill: "#f7c6d9"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M0 142 Q200 104 380 138 T600 132 V160 H0Z",
    fill: "#e89ab8"
  }), [[80, 72], [212, 56], [352, 66], [480, 60]].map(([x, y], i) => /*#__PURE__*/React.createElement("g", {
    key: i
  }, /*#__PURE__*/React.createElement("rect", {
    x: x - 3,
    y: y,
    width: "6",
    height: "42",
    fill: "#9a5b6e"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: x,
    cy: y,
    r: "22",
    fill: "#ffd1e0"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: x + 13,
    cy: y - 8,
    r: "12",
    fill: "#ffb8cf"
  })))),
  sea: /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("rect", {
    width: "600",
    height: "160",
    fill: "#d6f0f7"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "460",
    cy: "44",
    r: "22",
    fill: "#fff3c4"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M0 96 Q75 84 150 96 T300 96 T450 96 T600 96 V160 H0Z",
    fill: "#7cc4dc"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M0 116 Q75 104 150 116 T300 116 T450 116 T600 116 V160 H0Z",
    fill: "#4fa8c8"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M0 136 Q75 124 150 136 T300 136 T450 136 T600 136 V160 H0Z",
    fill: "#2f86ab"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M210 92 L250 92 L240 102 L218 102Z",
    fill: "#fff"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M234 92 V66 L262 90Z",
    fill: "#fffaf2"
  })),
  desert: /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("rect", {
    width: "600",
    height: "160",
    fill: "#fbe2b8"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "300",
    cy: "62",
    r: "34",
    fill: "#f5a04a"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M0 110 Q140 80 260 108 T600 96 V160 H0Z",
    fill: "#e9b97a"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M0 136 Q180 112 340 134 T600 124 V160 H0Z",
    fill: "#d89a58"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M470 80 L480 60 L490 80 Z",
    fill: "#8c6a3f"
  }), /*#__PURE__*/React.createElement("rect", {
    x: "476",
    y: "80",
    width: "6",
    height: "22",
    fill: "#8c6a3f"
  })),
  night: /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("rect", {
    width: "600",
    height: "160",
    fill: "#1b2240"
  }), [[60, 22], [130, 46], [220, 18], [330, 40], [420, 14], [520, 36], [560, 60]].map(([x, y], i) => /*#__PURE__*/React.createElement("circle", {
    key: i,
    cx: x,
    cy: y,
    r: "1.6",
    fill: "#fff"
  })), /*#__PURE__*/React.createElement("circle", {
    cx: "500",
    cy: "44",
    r: "20",
    fill: "#eef0ff"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M0 102 L120 58 L220 96 L330 48 L450 100 L600 62 V160 H0Z",
    fill: "#2c3766"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M0 124 H600 V160 H0Z",
    fill: "#253059"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M330 132 H470",
    stroke: "#e8ebff",
    strokeWidth: "2",
    opacity: ".35"
  })),
  lantern: /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("rect", {
    width: "600",
    height: "160",
    fill: "#2a1620"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "300",
    cy: "150",
    r: "90",
    fill: "#f5a04a",
    opacity: ".12"
  }), [[90, 60], [200, 40], [320, 70], [440, 46], [530, 78]].map(([x, y], i) => /*#__PURE__*/React.createElement("g", {
    key: i
  }, /*#__PURE__*/React.createElement("circle", {
    cx: x,
    cy: y,
    r: "18",
    fill: "#f5a04a",
    opacity: ".35"
  }), /*#__PURE__*/React.createElement("ellipse", {
    cx: x,
    cy: y,
    rx: "11",
    ry: "14",
    fill: "#ffb86b"
  }), /*#__PURE__*/React.createElement("path", {
    d: `M${x} ${y - 14} V${y + 14}`,
    stroke: "#8d4a2a",
    strokeWidth: "1"
  }))), /*#__PURE__*/React.createElement("path", {
    d: "M0 150 Q300 132 600 150 V160 H0Z",
    fill: "#3a2030"
  })),
  coral: /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("rect", {
    width: "600",
    height: "160",
    fill: "#bfe6ee"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "520",
    cy: "34",
    r: "16",
    fill: "#fff6e8"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M0 120 Q300 100 600 120 V160 H0Z",
    fill: "#7ccad2"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M70 160 V110 M70 124 L54 108 M70 130 L86 114",
    stroke: "#e0654f",
    strokeWidth: "7",
    strokeLinecap: "round",
    fill: "none"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M230 160 V116 M230 132 L214 116 M230 120 L246 104",
    stroke: "#f08a6e",
    strokeWidth: "7",
    strokeLinecap: "round",
    fill: "none"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M480 160 V112 M480 128 L466 114 M480 122 L494 108",
    stroke: "#e0654f",
    strokeWidth: "7",
    strokeLinecap: "round",
    fill: "none"
  }), [[150, 60], [380, 52], [300, 84]].map(([x, y], i) => /*#__PURE__*/React.createElement("circle", {
    key: i,
    cx: x,
    cy: y,
    r: "4",
    fill: "#fff",
    opacity: ".7"
  }))),
  morning: /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("rect", {
    width: "600",
    height: "160",
    fill: "#f4f8ec"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "300",
    cy: "50",
    r: "26",
    fill: "#ffe27a"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M0 110 Q160 70 320 104 T600 96 V160 H0Z",
    fill: "#a9d18e"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M0 134 Q220 108 420 130 T600 124 V160 H0Z",
    fill: "#7fb06a"
  })),
  moonlight: /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("rect", {
    width: "600",
    height: "160",
    fill: "#101634"
  }), [[70, 26], [170, 60], [260, 18], [380, 40], [470, 16], [556, 52]].map(([x, y], i) => /*#__PURE__*/React.createElement("circle", {
    key: i,
    cx: x,
    cy: y,
    r: "1.5",
    fill: "#fff"
  })), /*#__PURE__*/React.createElement("circle", {
    cx: "520",
    cy: "42",
    r: "22",
    fill: "#e6e0ff"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "530",
    cy: "36",
    r: "20",
    fill: "#101634"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M0 116 Q200 90 360 116 T600 108 V160 H0Z",
    fill: "#22305e"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M0 138 Q240 122 600 138 V160 H0Z",
    fill: "#1a2650"
  }))
};
function Scene({
  theme,
  small
}) {
  return /*#__PURE__*/React.createElement("svg", {
    className: "scene" + (small ? " scene-sm" : ""),
    viewBox: "0 0 600 160",
    preserveAspectRatio: "xMidYMid slice",
    role: "img",
    "aria-label": "Scene for this theme"
  }, SCENES[theme] || SCENES.blossom);
}
function NextFor({
  s,
  update
}) {
  const now = new Date(),
    t = today(),
    hhmm = pad(now.getHours()) + ":" + pad(now.getMinutes());
  const todays = s.events.filter(e => e.date === t && !e.done);
  const timed = todays.filter(e => e.start && e.start >= hhmm).sort((a, b) => a.start.localeCompare(b.start));
  const open = todays.filter(e => e.kind === "task" && !e.start);
  const pick = timed[0] || open[0];
  const lifeNext = lifeDayItems(s.life, t).find(x => x.exam);
  if (!pick && !lifeNext) return /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("b", null, "Next for you"), /*#__PURE__*/React.createElement("p", {
    className: "muted",
    style: {
      margin: "6px 0 0"
    }
  }, "Nothing else is due today. Enjoy the open time."));
  return /*#__PURE__*/React.createElement("div", {
    className: "card next"
  }, /*#__PURE__*/React.createElement("b", null, "Next for you"), pick ? /*#__PURE__*/React.createElement("p", {
    style: {
      margin: "6px 0 0"
    }
  }, pick.start ? pick.start + " · " : "", pick.title) : /*#__PURE__*/React.createElement("p", {
    style: {
      margin: "6px 0 0"
    }
  }, lifeNext.title, " (", lifeNext.note || "today", ")"), pick && /*#__PURE__*/React.createElement("button", {
    style: {
      marginTop: 8
    },
    onClick: () => update(n => {
      const x = n.events.find(v => v.id === pick.id);
      if (x) x.done = true;
    })
  }, "Mark done"));
}
function Strip({
  selected,
  setSelected
}) {
  const t = today();
  return /*#__PURE__*/React.createElement("div", {
    className: "strip"
  }, weekDays(selected).map((x, i) => /*#__PURE__*/React.createElement("button", {
    key: x,
    className: (x === selected ? "on " : "") + (x === t ? "today" : ""),
    onClick: () => setSelected(x)
  }, DAYS[i], /*#__PURE__*/React.createElement("br", null), /*#__PURE__*/React.createElement("b", null, parseYmd(x).getDate()))));
}
function ItemRow({
  e,
  update
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "item"
  }, e.kind === "task" && !e.life && /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    checked: e.done,
    onChange: () => update(n => {
      const x = n.events.find(v => v.id === e.id);
      if (x) x.done = !x.done;
    })
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    },
    className: e.done ? "done" : ""
  }, /*#__PURE__*/React.createElement("b", null, e.title), /*#__PURE__*/React.createElement("div", {
    className: "muted"
  }, e.life ? "From Life plan" + (e.note ? " · " + e.note : "") : (e.kind === "task" ? "Task" : "Event") + " · " + timeText(e))), !e.life && /*#__PURE__*/React.createElement("button", {
    className: "danger",
    "aria-label": "Delete",
    onClick: () => update(n => {
      n.events = n.events.filter(v => v.id !== e.id);
    })
  }, "\xD7"));
}
function Glasses({
  s,
  update,
  d
}) {
  const g = s.water[d] || 0;
  return /*#__PURE__*/React.createElement("div", {
    className: "glasses"
  }, Array.from({
    length: 8
  }, (_, i) => /*#__PURE__*/React.createElement("button", {
    key: i,
    className: "glass" + (i < g ? " full" : ""),
    "aria-label": "Glass " + (i + 1),
    onClick: () => update(n => {
      const cur = n.water[d] || 0,
        v = i + 1;
      n.water[d] = cur === v ? v - 1 : v;
    })
  })));
}
function SleepInput({
  s,
  update,
  d
}) {
  return /*#__PURE__*/React.createElement("input", {
    type: "number",
    min: "0",
    max: "24",
    step: "0.25",
    style: {
      width: 110,
      display: "inline-block"
    },
    value: s.sleep[d] ?? "",
    onChange: e => update(n => {
      n.sleep[d] = e.target.value === "" ? undefined : parseFloat(e.target.value);
    })
  });
}
function Moods({
  s,
  update,
  d
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "pill-row"
  }, MOODS.slice(1).map((l, i) => /*#__PURE__*/React.createElement("button", {
    key: l,
    className: s.mood[d] === i + 1 ? "primary" : "",
    onClick: () => update(n => {
      n.mood[d] = n.mood[d] === i + 1 ? undefined : i + 1;
    })
  }, l)));
}

/* ---------- Pages ---------- */
function TodayPage({
  s,
  update,
  selected,
  setSelected
}) {
  const [text, setText] = useState("");
  const [flash, setFlash] = useState("");
  const isToday = selected === today();
  const h = new Date().getHours();
  const hello = h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  const done = s.habits.filter(x => habitDone(s, x.id, selected)).length;
  const spent = s.money.filter(m => m.date === selected && m.type === "spend").reduce((a, m) => a + m.amount, 0);
  const agenda = eventsOn(s, selected);
  const add = e => {
    e.preventDefault();
    if (!text.trim()) return;
    const r = parseCapture(text.trim(), selected);
    update(n => {
      if (r.target === "money") n.money.push(r.item);else n.events.push(r.item);
    });
    setFlash(r.msg);
    setText("");
  };
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Scene, {
    theme: s.theme
  }), /*#__PURE__*/React.createElement("h1", null, isToday ? hello : fmtLong(selected)), /*#__PURE__*/React.createElement("p", {
    className: "sub"
  }, isToday ? fmtLong(selected) : /*#__PURE__*/React.createElement(React.Fragment, null, "Planning ahead \xB7 ", /*#__PURE__*/React.createElement("button", {
    onClick: () => setSelected(today())
  }, "Back to today"))), /*#__PURE__*/React.createElement("p", {
    className: "muted",
    style: {
      marginTop: -4
    }
  }, activeDays(s), " day streak of any habit \xB7 ", habitTotalKept(s), " habit ticks in all \xB7 ", s.habits.filter(x => habitDone(s, x.id, today())).length, " of ", s.habits.length, " habits done today"), /*#__PURE__*/React.createElement(Strip, {
    selected: selected,
    setSelected: setSelected
  }), flash && /*#__PURE__*/React.createElement("div", {
    className: "flash"
  }, flash), /*#__PURE__*/React.createElement(NextFor, {
    s: s,
    update: update
  }), /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("form", {
    className: "formline",
    onSubmit: add
  }, /*#__PURE__*/React.createElement("input", {
    value: text,
    onChange: e => setText(e.target.value),
    placeholder: "Type a task, an event or a spend, e.g. Dentist Friday 3pm or Coffee $4.50",
    autoComplete: "off"
  }), /*#__PURE__*/React.createElement("button", {
    className: "primary"
  }, "Add")), /*#__PURE__*/React.createElement("p", {
    className: "muted",
    style: {
      margin: "8px 0 0"
    }
  }, "A time like 3pm makes an event. A dollar amount files a spend. A weekday or \"tomorrow\" picks the day.")), /*#__PURE__*/React.createElement("div", {
    className: "grid2"
  }, /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("h2", null, "Agenda"), agenda.length ? agenda.map(e => /*#__PURE__*/React.createElement(ItemRow, {
    key: (e.id || "") + e.title,
    e: e,
    update: update
  })) : /*#__PURE__*/React.createElement("p", {
    className: "empty"
  }, "Nothing on this day yet.")), /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("h2", null, "Habits ", /*#__PURE__*/React.createElement("span", {
    className: "muted"
  }, done, " of ", s.habits.length, " done")), s.habits.length ? s.habits.map(x => /*#__PURE__*/React.createElement("label", {
    className: "item",
    key: x.id
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    checked: habitDone(s, x.id, selected),
    onChange: () => update(n => toggleHabit(n, x.id, selected))
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      flex: 1
    }
  }, x.name), /*#__PURE__*/React.createElement(Tree, {
    days: habitTotal(s, x.id),
    size: 26
  }))) : /*#__PURE__*/React.createElement("p", {
    className: "empty"
  }, "No habits yet. Add some on the Habits page."))), /*#__PURE__*/React.createElement("div", {
    className: "quick"
  }, /*#__PURE__*/React.createElement("a", {
    className: "qcard",
    href: "#journal"
  }, /*#__PURE__*/React.createElement("span", {
    className: "qicon"
  }, "\u270E"), /*#__PURE__*/React.createElement("b", null, "Write by hand"), /*#__PURE__*/React.createElement("span", {
    className: "muted"
  }, "Draw in your journal")), /*#__PURE__*/React.createElement("div", {
    className: "qcard"
  }, /*#__PURE__*/React.createElement("span", {
    className: "qicon"
  }, "\uD83D\uDCA7"), /*#__PURE__*/React.createElement("b", null, "Pour a glass"), /*#__PURE__*/React.createElement("span", {
    className: "muted"
  }, s.water[selected] || 0, " of 8 glasses"), /*#__PURE__*/React.createElement(Glasses, {
    s: s,
    update: update,
    d: selected
  })), /*#__PURE__*/React.createElement("div", {
    className: "qcard"
  }, /*#__PURE__*/React.createElement("span", {
    className: "qicon"
  }, "\u273F"), /*#__PURE__*/React.createElement("b", null, "Keep a habit"), /*#__PURE__*/React.createElement("span", {
    className: "muted"
  }, done, " of ", s.habits.length, " done today"))), /*#__PURE__*/React.createElement("div", {
    className: "grid2"
  }, /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("h2", null, "Day summary"), /*#__PURE__*/React.createElement("p", null, fmtMoney(spent), " spent"), /*#__PURE__*/React.createElement("p", {
    className: "muted"
  }, "Sleep last night: ", /*#__PURE__*/React.createElement(SleepInput, {
    s: s,
    update: update,
    d: selected
  }), " hours"))));
}
function DayView({
  s,
  update,
  d
}) {
  const all = eventsOn(s, d);
  const drop = hour => ev => {
    ev.preventDefault();
    const id = ev.dataTransfer.getData("text/plain");
    if (!id) return;
    update(n => {
      const it = n.events.find(v => v.id === id);
      if (it) {
        it.date = d;
        it.start = hour === null ? null : pad(hour) + ":00";
      }
    });
  };
  const wrap = e => e.id && !e.life ? {
    draggable: true,
    onDragStart: ev => ev.dataTransfer.setData("text/plain", e.id)
  } : {};
  const anytime = all.filter(e => !e.start);
  const hours = Array.from({
    length: 17
  }, (_, i) => i + 6);
  return /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("p", {
    className: "muted",
    style: {
      marginTop: 0
    }
  }, "Drag a task or event onto an hour to book it. Drop it on Anytime to clear the time."), /*#__PURE__*/React.createElement("div", {
    className: "slot",
    onDragOver: ev => ev.preventDefault(),
    onDrop: drop(null)
  }, /*#__PURE__*/React.createElement("span", {
    className: "muted hour"
  }, "Anytime"), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }, anytime.map(e => /*#__PURE__*/React.createElement("div", _extends({
    key: (e.id || "") + e.title
  }, wrap(e)), /*#__PURE__*/React.createElement(ItemRow, {
    e: e,
    update: update
  }))))), hours.map(h => /*#__PURE__*/React.createElement("div", {
    key: h,
    className: "slot",
    onDragOver: ev => ev.preventDefault(),
    onDrop: drop(h)
  }, /*#__PURE__*/React.createElement("span", {
    className: "muted hour"
  }, pad(h), ":00"), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }, all.filter(e => e.start && Number(e.start.slice(0, 2)) === h).map(e => /*#__PURE__*/React.createElement("div", _extends({
    key: (e.id || "") + e.title
  }, wrap(e)), /*#__PURE__*/React.createElement(ItemRow, {
    e: e,
    update: update
  })))))));
}
function CalendarPage({
  s,
  update,
  selected,
  setSelected
}) {
  const days = weekDays(selected),
    t = today();
  const [view, setView] = useState("week");
  const monthStart = selected.slice(0, 8) + "01";
  const monthDays = Array.from({
    length: new Date(parseYmd(monthStart).getFullYear(), parseYmd(monthStart).getMonth() + 1, 0).getDate()
  }, (_, i) => addDays(monthStart, i));
  const lead = (parseYmd(monthStart).getDay() + 6) % 7;
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [kind, setKind] = useState("event");
  const add = e => {
    e.preventDefault();
    if (!title.trim()) return;
    update(n => {
      n.events.push({
        id: uid(),
        date: date || selected,
        start: start || null,
        end: end || null,
        title: title.trim(),
        kind,
        done: false
      });
    });
    setTitle("");
  };
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("h1", null, "Calendar"), /*#__PURE__*/React.createElement("p", {
    className: "sub"
  }, view === "month" ? parseYmd(monthStart).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric"
  }) : view === "day" ? fmtLong(selected) : "Week of " + fmtShort(days[0]) + " to " + fmtShort(days[6])), /*#__PURE__*/React.createElement("div", {
    className: "row",
    style: {
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => setSelected(addDays(selected, view === "month" ? -30 : view === "day" ? -1 : -7))
  }, "\u2039 Previous"), /*#__PURE__*/React.createElement("button", {
    onClick: () => setSelected(addDays(selected, view === "month" ? 30 : view === "day" ? 1 : 7))
  }, "Next \u203A"), /*#__PURE__*/React.createElement("button", {
    onClick: () => setSelected(today())
  }, "Today"), /*#__PURE__*/React.createElement("span", {
    style: {
      flex: 1
    }
  }), ["day", "week", "month"].map(v => /*#__PURE__*/React.createElement("button", {
    key: v,
    className: view === v ? "primary" : "",
    onClick: () => setView(v)
  }, v[0].toUpperCase() + v.slice(1)))), view === "month" ? /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("div", {
    className: "lp-grid"
  }, ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(d => /*#__PURE__*/React.createElement("div", {
    key: d,
    className: "muted",
    style: {
      textAlign: "center",
      fontSize: 12
    }
  }, d)), Array.from({
    length: lead
  }, (_, i) => /*#__PURE__*/React.createElement("span", {
    key: "p" + i
  })), monthDays.map(x => /*#__PURE__*/React.createElement("button", {
    key: x,
    className: "lp-day" + (x === t ? " today" : "") + (x === selected ? " sel" : ""),
    onClick: () => setSelected(x)
  }, /*#__PURE__*/React.createElement("span", {
    className: "n"
  }, parseYmd(x).getDate()), /*#__PURE__*/React.createElement("span", {
    className: "muted",
    style: {
      fontSize: 11
    }
  }, eventsOn(s, x).length ? eventsOn(s, x).length + " planned" : ""))))) : view === "day" ? /*#__PURE__*/React.createElement(DayView, {
    s: s,
    update: update,
    d: selected
  }) : /*#__PURE__*/React.createElement("div", {
    className: "week"
  }, days.map((x, i) => /*#__PURE__*/React.createElement("div", {
    key: x,
    className: "card daycol",
    onDragOver: ev => ev.preventDefault(),
    onDrop: ev => {
      ev.preventDefault();
      const id = ev.dataTransfer.getData("text/plain");
      if (id) update(n => {
        const it = n.events.find(v => v.id === id);
        if (it) it.date = x;
      });
    }
  }, /*#__PURE__*/React.createElement("h3", {
    className: x === t ? "accent" : ""
  }, DAYS[i], " ", parseYmd(x).getDate()), eventsOn(s, x).map(e => /*#__PURE__*/React.createElement(ItemRow, {
    key: (e.id || "") + e.title,
    e: e,
    update: update
  })), eventsOn(s, x).length === 0 && /*#__PURE__*/React.createElement("p", {
    className: "empty"
  }, "Free"), /*#__PURE__*/React.createElement("button", {
    style: {
      marginTop: 8
    },
    onClick: () => setSelected(x)
  }, "Open day")))), /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("h2", null, "Add to calendar"), /*#__PURE__*/React.createElement("form", {
    className: "formev",
    onSubmit: add
  }, /*#__PURE__*/React.createElement("input", {
    value: title,
    onChange: e => setTitle(e.target.value),
    placeholder: "Title"
  }), /*#__PURE__*/React.createElement("input", {
    type: "date",
    value: date,
    onChange: e => setDate(e.target.value),
    title: "Date (defaults to the selected day)"
  }), /*#__PURE__*/React.createElement("input", {
    type: "time",
    value: start,
    onChange: e => setStart(e.target.value),
    title: "Start"
  }), /*#__PURE__*/React.createElement("input", {
    type: "time",
    value: end,
    onChange: e => setEnd(e.target.value),
    title: "End"
  }), /*#__PURE__*/React.createElement("select", {
    value: kind,
    onChange: e => setKind(e.target.value)
  }, /*#__PURE__*/React.createElement("option", {
    value: "event"
  }, "Event"), /*#__PURE__*/React.createElement("option", {
    value: "task"
  }, "Task")), /*#__PURE__*/React.createElement("button", {
    className: "primary"
  }, "Add"))));
}
function JournalPage({
  s,
  update,
  selected
}) {
  const j = s.journal[selected] || {
    grateful: ["", "", ""],
    text: "",
    goals: ""
  };
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("h1", null, "Journal"), /*#__PURE__*/React.createElement("p", {
    className: "sub"
  }, fmtLong(selected), " \xB7 saves as you type"), /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("h3", null, "How was the day?"), /*#__PURE__*/React.createElement(Moods, {
    s: s,
    update: update,
    d: selected
  })), /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("h3", null, "Three things you are grateful for"), [0, 1, 2].map(i => /*#__PURE__*/React.createElement("input", {
    key: i,
    style: {
      marginBottom: 8
    },
    value: j.grateful[i] || "",
    placeholder: "Grateful for\u2026",
    onChange: e => update(n => {
      journalFor(n, selected).grateful[i] = e.target.value;
    })
  }))), /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("h3", null, "Goals this day was about"), /*#__PURE__*/React.createElement("textarea", {
    value: j.goals,
    placeholder: "What were you working toward?",
    onChange: e => update(n => {
      journalFor(n, selected).goals = e.target.value;
    })
  })), /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("h3", null, "Draw by hand"), /*#__PURE__*/React.createElement(DrawPad, {
    key: selected,
    saved: j.drawing || "",
    onSave: url => update(n => {
      if (url) journalFor(n, selected).drawing = url;else delete journalFor(n, selected).drawing;
    })
  })), /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("h3", null, "Write"), /*#__PURE__*/React.createElement("textarea", {
    style: {
      minHeight: 220
    },
    value: j.text,
    placeholder: "Write anything you like.",
    onChange: e => update(n => {
      journalFor(n, selected).text = e.target.value;
    })
  })));
}
function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

/* Import a PDF as a note: its words are copied in, and the pages can be written on. */
async function importPdf(e, update) {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  try {
    const buf = await f.arrayBuffer();
    const pdf = await window.pdfjsLib.getDocument({
      data: buf.slice(0)
    }).promise;
    let text = "";
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      text += "Page " + i + "\n" + content.items.map(x => x.str).join(" ") + "\n\n";
    }
    const keep = f.size <= 1500000; // larger PDFs keep their words only, so the saved data stays within the browser's limit
    const pdfUrl = keep ? await readAsDataUrl(f) : "";
    const id = uid();
    update(n => {
      n.notes.push({
        id,
        title: f.name.replace(/\.pdf$/i, ""),
        body: text,
        pdf: pdfUrl,
        marks: {},
        updated: Date.now()
      });
      n.openNote = id;
    });
    if (!keep) alert("This PDF is big, so only its words were saved, not the pages.");
  } catch (err) {
    alert("That PDF could not be opened.");
  }
}

/* One PDF page with a pen layer on top. */
function PdfPage({
  doc,
  index,
  marks,
  onMark
}) {
  const bg = React.useRef(null),
    ov = React.useRef(null);
  const drawing = React.useRef(false),
    last = React.useRef(null);
  const [pen, setPen] = useState(PENS[0]);
  useEffect(() => {
    let live = true;
    doc.getPage(index).then(pg => {
      if (!live) return;
      const vp = pg.getViewport({
        scale: 1.4
      });
      const c = bg.current,
        o = ov.current;
      c.width = vp.width;
      c.height = vp.height;
      o.width = vp.width;
      o.height = vp.height;
      return pg.render({
        canvasContext: c.getContext("2d"),
        viewport: vp
      }).promise.then(() => {
        if (!live || !marks) return;
        const img = new Image();
        img.onload = () => o.getContext("2d").drawImage(img, 0, 0, o.width, o.height);
        img.src = marks;
      });
    });
    return () => {
      live = false;
    };
  }, [doc, index]);
  const pos = e => {
    const r = ov.current.getBoundingClientRect();
    return [(e.clientX - r.left) * ov.current.width / r.width, (e.clientY - r.top) * ov.current.height / r.height];
  };
  const down = e => {
    drawing.current = true;
    last.current = pos(e);
    ov.current.setPointerCapture(e.pointerId);
  };
  const move = e => {
    if (!drawing.current) return;
    const ctx = ov.current.getContext("2d"),
      p = pos(e);
    ctx.strokeStyle = pen;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(last.current[0], last.current[1]);
    ctx.lineTo(p[0], p[1]);
    ctx.stroke();
    last.current = p;
  };
  const up = () => {
    if (!drawing.current) return;
    drawing.current = false;
    onMark(index, ov.current.toDataURL());
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "pdfwrap"
  }, /*#__PURE__*/React.createElement("canvas", {
    ref: bg,
    className: "bgc"
  }), /*#__PURE__*/React.createElement("canvas", {
    ref: ov,
    className: "ovc",
    onPointerDown: down,
    onPointerMove: move,
    onPointerUp: up,
    onPointerLeave: up
  }), /*#__PURE__*/React.createElement("div", {
    className: "pill-row",
    style: {
      position: "absolute",
      top: 8,
      right: 8
    }
  }, PENS.map(c => /*#__PURE__*/React.createElement("button", {
    key: c,
    "aria-label": "Pen colour " + c,
    onClick: () => setPen(c),
    style: {
      background: c,
      width: 22,
      height: 22,
      borderRadius: 11,
      border: pen === c ? "3px solid #fff" : "1px solid #888"
    }
  })), /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      const o = ov.current;
      o.getContext("2d").clearRect(0, 0, o.width, o.height);
      onMark(index, "");
    }
  }, "Clear")));
}
function PdfView({
  note,
  update
}) {
  const [doc, setDoc] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const buf = await (await fetch(note.pdf)).arrayBuffer();
        const d = await window.pdfjsLib.getDocument({
          data: buf
        }).promise;
        if (live) setDoc(d);
      } catch (e) {
        if (live) setErr("This PDF could not be shown.");
      }
    })();
    return () => {
      live = false;
    };
  }, [note.id]);
  if (err) return /*#__PURE__*/React.createElement("p", {
    className: "muted"
  }, err);
  if (!doc) return /*#__PURE__*/React.createElement("p", {
    className: "muted"
  }, "Opening PDF\u2026");
  const onMark = (page, url) => update(n => {
    const x = n.notes.find(v => v.id === note.id);
    if (!x) return;
    x.marks = x.marks || {};
    if (url) x.marks[page] = url;else delete x.marks[page];
  });
  return /*#__PURE__*/React.createElement("div", null, Array.from({
    length: doc.numPages
  }, (_, i) => /*#__PURE__*/React.createElement(PdfPage, {
    key: i + 1,
    doc: doc,
    index: i + 1,
    marks: note.marks && note.marks[i + 1],
    onMark: onMark
  })));
}
function NotesPage({
  s,
  update
}) {
  const notes = [...s.notes].sort((a, b) => b.updated - a.updated);
  const open = s.notes.find(n => n.id === s.openNote) || notes[0];
  const edit = (field, value) => update(n => {
    const x = n.notes.find(v => v.id === open.id);
    if (x) {
      x[field] = value;
      x.updated = Date.now();
    }
  });
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("h1", null, "Notes"), /*#__PURE__*/React.createElement("p", {
    className: "sub"
  }, "Free-form pages that save as you type."), /*#__PURE__*/React.createElement("div", {
    className: "notes-layout"
  }, /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("button", {
    className: "primary",
    style: {
      width: "100%",
      marginBottom: 10
    },
    onClick: () => update(n => {
      const note = {
        id: uid(),
        title: "",
        body: "",
        updated: Date.now()
      };
      n.notes.push(note);
      n.openNote = note.id;
    })
  }, "New note"), /*#__PURE__*/React.createElement("label", {
    className: "fileBtn",
    style: {
      display: "block",
      textAlign: "center",
      marginBottom: 10
    }
  }, /*#__PURE__*/React.createElement("input", {
    type: "file",
    accept: "application/pdf",
    hidden: true,
    onChange: e => importPdf(e, update)
  }), "Import a PDF"), notes.map(n => /*#__PURE__*/React.createElement("div", {
    className: "item",
    key: n.id
  }, /*#__PURE__*/React.createElement("button", {
    style: {
      flex: 1,
      textAlign: "left",
      background: open && open.id === n.id ? "var(--soft)" : undefined
    },
    onClick: () => update(x => {
      x.openNote = n.id;
    })
  }, n.title || "Untitled", /*#__PURE__*/React.createElement("div", {
    className: "muted"
  }, new Date(n.updated).toLocaleDateString())))), !notes.length && /*#__PURE__*/React.createElement("p", {
    className: "empty"
  }, "No notes yet.")), /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, open ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("input", {
    value: open.title,
    placeholder: "Title",
    style: {
      font: "22px var(--serif)",
      marginBottom: 10
    },
    onChange: e => edit("title", e.target.value)
  }), open.pdf && /*#__PURE__*/React.createElement(PdfView, {
    note: open,
    update: update
  }), open.pdf && /*#__PURE__*/React.createElement("p", {
    className: "muted"
  }, "The words from this PDF are below, so you can search and copy them."), /*#__PURE__*/React.createElement("textarea", {
    style: {
      minHeight: 260
    },
    value: open.body,
    onChange: e => edit("body", e.target.value)
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 10
    }
  }, /*#__PURE__*/React.createElement("button", {
    className: "danger",
    onClick: () => update(n => {
      n.notes = n.notes.filter(v => v.id !== open.id);
      n.openNote = null;
    })
  }, "Delete note"))) : /*#__PURE__*/React.createElement("p", {
    className: "empty"
  }, "Pick a note or create one."))));
}
function GoalsPage({
  s,
  update
}) {
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState("");
  const [step, setStep] = useState({});
  const add = e => {
    e.preventDefault();
    if (!title.trim()) return;
    const t = Number(target) || null;
    update(n => {
      n.goals.push({
        id: uid(),
        title: title.trim(),
        target: t,
        current: 0,
        milestones: []
      });
    });
    setTitle("");
    setTarget("");
  };
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("h1", null, "Goals"), /*#__PURE__*/React.createElement("p", {
    className: "sub"
  }, "Tick off steps, or count up a number goal."), /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("form", {
    className: "formgoal",
    onSubmit: add
  }, /*#__PURE__*/React.createElement("input", {
    value: title,
    onChange: e => setTitle(e.target.value),
    placeholder: "A goal for this year, e.g. Run a 10K"
  }), /*#__PURE__*/React.createElement("input", {
    type: "number",
    min: "1",
    value: target,
    onChange: e => setTarget(e.target.value),
    placeholder: "Number target (optional)"
  }), /*#__PURE__*/React.createElement("button", {
    className: "primary"
  }, "Add goal"))), s.goals.map(g => {
    if (g.target) {
      const pct = Math.min(100, Math.round((g.current || 0) / g.target * 100));
      return /*#__PURE__*/React.createElement("div", {
        className: "card",
        key: g.id
      }, /*#__PURE__*/React.createElement("div", {
        className: "row",
        style: {
          justifyContent: "space-between"
        }
      }, /*#__PURE__*/React.createElement("h2", null, g.title), /*#__PURE__*/React.createElement("button", {
        className: "danger",
        onClick: () => update(n => {
          n.goals = n.goals.filter(v => v.id !== g.id);
        })
      }, "Delete goal")), /*#__PURE__*/React.createElement("p", {
        className: "muted"
      }, g.current || 0, " of ", g.target), /*#__PURE__*/React.createElement("div", {
        className: "bar"
      }, /*#__PURE__*/React.createElement("i", {
        style: {
          width: pct + "%"
        }
      })), /*#__PURE__*/React.createElement("button", {
        className: "primary",
        onClick: () => update(n => {
          const x = n.goals.find(v => v.id === g.id);
          x.current = Math.min(x.target, (x.current || 0) + 1);
        })
      }, "+1"));
    }
    const ms = g.milestones || [];
    const done = ms.filter(m => m.done).length;
    const pct = ms.length ? Math.round(done / ms.length * 100) : 0;
    return /*#__PURE__*/React.createElement("div", {
      className: "card",
      key: g.id
    }, /*#__PURE__*/React.createElement("div", {
      className: "row",
      style: {
        justifyContent: "space-between"
      }
    }, /*#__PURE__*/React.createElement("h2", null, g.title), /*#__PURE__*/React.createElement("button", {
      className: "danger",
      onClick: () => update(n => {
        n.goals = n.goals.filter(v => v.id !== g.id);
      })
    }, "Delete goal")), /*#__PURE__*/React.createElement("p", {
      className: "muted"
    }, done, " of ", ms.length, " steps \xB7 ", pct, "%"), /*#__PURE__*/React.createElement("div", {
      className: "bar"
    }, /*#__PURE__*/React.createElement("i", {
      style: {
        width: pct + "%"
      }
    })), ms.map(m => /*#__PURE__*/React.createElement("label", {
      className: "item",
      key: m.id
    }, /*#__PURE__*/React.createElement("input", {
      type: "checkbox",
      checked: m.done,
      onChange: () => update(n => {
        const x = n.goals.find(v => v.id === g.id).milestones.find(v => v.id === m.id);
        x.done = !x.done;
      })
    }), /*#__PURE__*/React.createElement("span", {
      className: m.done ? "done" : "",
      style: {
        flex: 1
      }
    }, m.text), /*#__PURE__*/React.createElement("button", {
      className: "danger",
      "aria-label": "Delete step",
      onClick: () => update(n => {
        const x = n.goals.find(v => v.id === g.id);
        x.milestones = x.milestones.filter(v => v.id !== m.id);
      })
    }, "\xD7"))), /*#__PURE__*/React.createElement("form", {
      className: "formline",
      style: {
        marginTop: 10
      },
      onSubmit: e => {
        e.preventDefault();
        const text = (step[g.id] || "").trim();
        if (!text) return;
        update(n => {
          const x = n.goals.find(v => v.id === g.id);
          x.milestones = x.milestones || [];
          x.milestones.push({
            id: uid(),
            text,
            done: false
          });
        });
        setStep({
          ...step,
          [g.id]: ""
        });
      }
    }, /*#__PURE__*/React.createElement("input", {
      value: step[g.id] || "",
      onChange: e => setStep({
        ...step,
        [g.id]: e.target.value
      }),
      placeholder: "Add a step"
    }), /*#__PURE__*/React.createElement("button", null, "Add step")));
  }), !s.goals.length && /*#__PURE__*/React.createElement("p", {
    className: "empty"
  }, "No goals yet."));
}
function HabitsPage({
  s,
  update
}) {
  const [name, setName] = useState("");
  const days = Array.from({
    length: 14
  }, (_, i) => addDays(today(), i - 13));
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("h1", null, "Habits"), /*#__PURE__*/React.createElement("p", {
    className: "sub"
  }, "Tap a day to mark it. The number is your current streak."), /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("form", {
    className: "formline",
    onSubmit: e => {
      e.preventDefault();
      if (!name.trim()) return;
      update(n => {
        n.habits.push({
          id: uid(),
          name: name.trim()
        });
      });
      setName("");
    }
  }, /*#__PURE__*/React.createElement("input", {
    value: name,
    onChange: e => setName(e.target.value),
    placeholder: "New habit, e.g. Move 30 minutes"
  }), /*#__PURE__*/React.createElement("button", {
    className: "primary"
  }, "Add habit"))), /*#__PURE__*/React.createElement("div", {
    className: "card",
    style: {
      overflowX: "auto"
    }
  }, s.habits.length ? /*#__PURE__*/React.createElement("div", {
    className: "heat"
  }, /*#__PURE__*/React.createElement("div", null), days.map(x => /*#__PURE__*/React.createElement("div", {
    key: x,
    className: "muted",
    style: {
      textAlign: "center",
      fontSize: 11
    }
  }, parseYmd(x).getDate())), s.habits.map(h => /*#__PURE__*/React.createElement(React.Fragment, {
    key: h.id
  }, /*#__PURE__*/React.createElement("div", {
    className: "name"
  }, /*#__PURE__*/React.createElement(Tree, {
    days: habitTotal(s, h.id),
    size: 28
  }), /*#__PURE__*/React.createElement("span", null, h.name), /*#__PURE__*/React.createElement("span", {
    className: "muted"
  }, streak(s, h.id), "d"), /*#__PURE__*/React.createElement("button", {
    className: "danger",
    style: {
      padding: "2px 7px"
    },
    "aria-label": "Delete habit",
    onClick: () => update(n => {
      n.habits = n.habits.filter(v => v.id !== h.id);
    })
  }, "\xD7")), days.map(x => /*#__PURE__*/React.createElement("button", {
    key: x,
    className: "cell" + (habitDone(s, h.id, x) ? " on" : ""),
    "aria-label": x,
    onClick: () => update(n => toggleHabit(n, h.id, x))
  }))))) : /*#__PURE__*/React.createElement("p", {
    className: "empty"
  }, "Add a habit to start tracking.")));
}
function MoneyPage({
  s,
  update,
  selected
}) {
  const [form, setForm] = useState({
    type: "spend",
    amount: "",
    category: "",
    note: "",
    date: ""
  });
  const month = selected.slice(0, 7);
  const entries = s.money.filter(m => m.date.startsWith(month)).sort((a, b) => b.date.localeCompare(a.date));
  const spent = entries.filter(m => m.type === "spend").reduce((a, m) => a + m.amount, 0);
  const income = entries.filter(m => m.type === "income").reduce((a, m) => a + m.amount, 0);
  const f = s.fund,
    pct = Math.min(100, Math.round((f.saved || 0) / Math.max(1, f.goal) * 100));
  const submit = e => {
    e.preventDefault();
    const amount = parseFloat(form.amount);
    if (!(amount > 0)) return;
    update(n => {
      n.money.push({
        id: uid(),
        type: form.type,
        amount,
        category: form.category || "Other",
        note: form.note,
        date: form.date || selected
      });
    });
    setForm({
      ...form,
      amount: "",
      category: "",
      note: ""
    });
  };
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("h1", null, "Money"), /*#__PURE__*/React.createElement("p", {
    className: "sub"
  }, parseYmd(selected).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric"
  })), /*#__PURE__*/React.createElement("div", {
    className: "grid3"
  }, /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("div", {
    className: "stat-label"
  }, "Spent this month"), /*#__PURE__*/React.createElement("div", {
    className: "big"
  }, fmtMoney(spent))), /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("div", {
    className: "stat-label"
  }, "Income this month"), /*#__PURE__*/React.createElement("div", {
    className: "big"
  }, fmtMoney(income))), /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("div", {
    className: "stat-label"
  }, "Emergency fund"), /*#__PURE__*/React.createElement("div", {
    className: "big"
  }, fmtMoney(f.saved), " of ", fmtMoney(f.goal)), /*#__PURE__*/React.createElement("div", {
    className: "bar"
  }, /*#__PURE__*/React.createElement("i", {
    style: {
      width: pct + "%"
    }
  })), /*#__PURE__*/React.createElement("div", {
    className: "pill-row"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => update(n => {
      n.fund.saved = Math.max(0, (n.fund.saved || 0) + 25);
    })
  }, "+$25"), /*#__PURE__*/React.createElement("button", {
    onClick: () => update(n => {
      n.fund.saved = Math.max(0, (n.fund.saved || 0) + 100);
    })
  }, "+$100"), /*#__PURE__*/React.createElement("button", {
    onClick: () => update(n => {
      n.fund.saved = Math.max(0, (n.fund.saved || 0) - 25);
    })
  }, "\u2212$25")), /*#__PURE__*/React.createElement("div", {
    className: "formline",
    style: {
      marginTop: 10
    }
  }, /*#__PURE__*/React.createElement("input", {
    type: "number",
    min: "1",
    defaultValue: f.goal,
    onBlur: e => {
      const g = Number(e.target.value);
      if (g > 0) update(n => {
        n.fund.goal = g;
      });
    }
  }), /*#__PURE__*/React.createElement("span", {
    className: "muted"
  }, "goal")))), /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("form", {
    className: "formmoney",
    onSubmit: submit
  }, /*#__PURE__*/React.createElement("select", {
    value: form.type,
    onChange: e => setForm({
      ...form,
      type: e.target.value
    })
  }, /*#__PURE__*/React.createElement("option", {
    value: "spend"
  }, "Spend"), /*#__PURE__*/React.createElement("option", {
    value: "income"
  }, "Income")), /*#__PURE__*/React.createElement("input", {
    type: "number",
    step: "0.01",
    min: "0.01",
    placeholder: "Amount",
    value: form.amount,
    onChange: e => setForm({
      ...form,
      amount: e.target.value
    })
  }), /*#__PURE__*/React.createElement("input", {
    placeholder: "Category, e.g. Groceries",
    value: form.category,
    onChange: e => setForm({
      ...form,
      category: e.target.value
    })
  }), /*#__PURE__*/React.createElement("input", {
    placeholder: "Note",
    value: form.note,
    onChange: e => setForm({
      ...form,
      note: e.target.value
    })
  }), /*#__PURE__*/React.createElement("input", {
    type: "date",
    value: form.date,
    onChange: e => setForm({
      ...form,
      date: e.target.value
    })
  }), /*#__PURE__*/React.createElement("button", {
    className: "primary"
  }, "Add"))), /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, entries.map(m => /*#__PURE__*/React.createElement("div", {
    className: "item",
    key: m.id
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }, /*#__PURE__*/React.createElement("b", null, m.category || "Other"), " ", /*#__PURE__*/React.createElement("span", {
    className: "muted"
  }, m.note || "", " \xB7 ", m.date)), /*#__PURE__*/React.createElement("span", null, m.type === "income" ? "+" : "−", fmtMoney(m.amount)), /*#__PURE__*/React.createElement("button", {
    className: "danger",
    "aria-label": "Delete entry",
    onClick: () => update(n => {
      n.money = n.money.filter(v => v.id !== m.id);
    })
  }, "\xD7"))), !entries.length && /*#__PURE__*/React.createElement("p", {
    className: "empty"
  }, "Nothing logged this month.")));
}
function HealthPage({
  s,
  update,
  selected
}) {
  const days = Array.from({
    length: 7
  }, (_, i) => addDays(selected, i - 6));
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("h1", null, "Health"), /*#__PURE__*/React.createElement("p", {
    className: "sub"
  }, "Water, sleep and mood for ", fmtLong(selected)), /*#__PURE__*/React.createElement("div", {
    className: "grid2"
  }, /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("h2", null, "Water"), /*#__PURE__*/React.createElement("p", {
    className: "muted"
  }, s.water[selected] || 0, " of 8 glasses"), /*#__PURE__*/React.createElement(Glasses, {
    s: s,
    update: update,
    d: selected
  })), /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("h2", null, "Sleep and mood"), /*#__PURE__*/React.createElement("p", null, /*#__PURE__*/React.createElement(SleepInput, {
    s: s,
    update: update,
    d: selected
  }), " hours last night"), /*#__PURE__*/React.createElement("h3", {
    style: {
      marginTop: 14
    }
  }, "Mood"), /*#__PURE__*/React.createElement(Moods, {
    s: s,
    update: update,
    d: selected
  }))), /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("h2", null, "Last seven days"), /*#__PURE__*/React.createElement("table", {
    className: "tbl"
  }, /*#__PURE__*/React.createElement("tbody", null, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", null, "Day"), /*#__PURE__*/React.createElement("th", null, "Water"), /*#__PURE__*/React.createElement("th", null, "Sleep"), /*#__PURE__*/React.createElement("th", null, "Mood")), days.map(x => /*#__PURE__*/React.createElement("tr", {
    key: x
  }, /*#__PURE__*/React.createElement("td", null, fmtShort(x)), /*#__PURE__*/React.createElement("td", null, s.water[x] || 0, " / 8"), /*#__PURE__*/React.createElement("td", null, s.sleep[x] ?? "–"), /*#__PURE__*/React.createElement("td", null, s.mood[x] ? MOODS[s.mood[x]] : "–")))))));
}
function ReviewPage({
  s,
  update,
  selected
}) {
  const mon = mondayOf(selected),
    days = weekDays(mon),
    r = s.reviews[mon] || {};
  const kept = days.reduce((a, x) => a + s.habits.filter(h => habitDone(s, h.id, x)).length, 0);
  const possible = s.habits.length * 7;
  const keptPct = possible ? Math.round(kept / possible * 100) : 0;
  const tasks = s.events.filter(e => e.kind === "task" && days.includes(e.date));
  const tasksDone = tasks.filter(e => e.done).length;
  const glasses = days.reduce((a, x) => a + (s.water[x] || 0), 0);
  const spent = s.money.filter(m => m.type === "spend" && days.includes(m.date)).reduce((a, m) => a + m.amount, 0);
  const moods = days.map(x => s.mood[x]).filter(Boolean);
  const avgMood = moods.length ? (moods.reduce((a, b) => a + b, 0) / moods.length).toFixed(1) : "–";
  const prompts = [["wins", "What were the wins?"], ["drained", "What drained you?"], ["learned", "What did you learn?"], ["next", "What will you stop, start and continue?"]];
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("h1", null, "Review"), /*#__PURE__*/React.createElement("p", {
    className: "sub"
  }, "Week of ", fmtShort(mon), " to ", fmtShort(days[6]), ". Look back, then plan."), /*#__PURE__*/React.createElement("div", {
    className: "grid5"
  }, /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("div", {
    className: "stat-label"
  }, "Habits kept"), /*#__PURE__*/React.createElement("div", {
    className: "big"
  }, keptPct, "%")), /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("div", {
    className: "stat-label"
  }, "Tasks done"), /*#__PURE__*/React.createElement("div", {
    className: "big"
  }, tasksDone, " of ", tasks.length)), /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("div", {
    className: "stat-label"
  }, "Water"), /*#__PURE__*/React.createElement("div", {
    className: "big"
  }, glasses, " of 56")), /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("div", {
    className: "stat-label"
  }, "Spent"), /*#__PURE__*/React.createElement("div", {
    className: "big"
  }, fmtMoney(spent))), /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("div", {
    className: "stat-label"
  }, "Average mood"), /*#__PURE__*/React.createElement("div", {
    className: "big"
  }, avgMood))), /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, prompts.map(([k, l]) => /*#__PURE__*/React.createElement("div", {
    key: k
  }, /*#__PURE__*/React.createElement("h3", {
    style: {
      marginTop: 14
    }
  }, l), /*#__PURE__*/React.createElement("textarea", {
    value: r[k] || "",
    onChange: e => update(n => {
      n.reviews[mon] = n.reviews[mon] || {};
      n.reviews[mon][k] = e.target.value;
    })
  })))));
}
function LifePage({
  s,
  update
}) {
  const L = s.life,
    t = today();
  const view = L.view || t.slice(0, 7);
  const [y, m] = view.split("-").map(Number);
  const day = L.day || t;
  const first = new Date(y, m - 1, 1).getDay(),
    last = new Date(y, m, 0).getDate();
  const cells = [];
  for (let i = 0; i < first; i++) cells.push(/*#__PURE__*/React.createElement("span", {
    key: "p" + i
  }));
  for (let i = 1; i <= last; i++) {
    const k = ymd(new Date(y, m - 1, i));
    const its = lifeDayItems(L, k);
    const cls = ["lp-day", its.some(x => x.exam) ? "exam" : "", k === t ? "today" : "", k === day ? "sel" : ""].join(" ");
    cells.push(/*#__PURE__*/React.createElement("button", {
      key: k,
      className: cls,
      onClick: () => update(n => {
        n.life.day = k;
      })
    }, /*#__PURE__*/React.createElement("span", {
      className: "n"
    }, i), its.slice(0, 2).map((x, j) => /*#__PURE__*/React.createElement("span", {
      key: j,
      className: "lp-tag"
    }, x.short || x.title))));
  }
  const shiftMonth = d => update(n => {
    const [yy, mm] = (n.life.view || t.slice(0, 7)).split("-").map(Number);
    n.life.view = ymd(new Date(yy, mm - 1 + d, 1)).slice(0, 7);
  });
  const up = lifeCountdown(L);
  const n = up ? Math.round((parseYmd(up.date) - parseYmd(t)) / 864e5) : null;
  const dayList = lifeDayItems(L, day);
  const opps = lifeOpps(L).filter(o => !o.removed);
  const removeItem = id => update(n => {
    n.life.over[id] = {
      ...(n.life.over[id] || {}),
      removed: true,
      removedAt: today()
    };
  });
  const restoreItem = (id, base) => {
    const at = lifeRemovedAt(s.life, id, base);
    const isGoal = [...LIFE.goals, ...s.life.goals].some(g => g.id === id);
    if (!isGoal && today() < lockDate(at)) return;
    update(n => {
      n.life.over[id] = {
        ...(n.life.over[id] || {}),
        removed: false,
        removedAt: null
      };
    });
  };
  const setStatus = (id, status) => update(n => {
    n.life.over[id] = {
      ...(n.life.over[id] || {}),
      status
    };
  });
  const removed = [];
  lifeOpps(L).filter(o => o.removed).forEach(o => removed.push({
    id: o.id,
    title: o.title,
    type: "Opportunity",
    base: o
  }));
  [...LIFE.planned, ...LIFE.events, ...L.events].forEach(e => {
    if (lifeRemoved(L, e.id, e)) removed.push({
      id: e.id,
      title: e.title,
      type: "Calendar",
      base: e
    });
  });
  [...LIFE.goals, ...L.goals].forEach(g => {
    if (lifeRemoved(L, g.id, g)) removed.push({
      id: g.id,
      title: g.title,
      type: "Goal",
      base: g
    });
  });
  const [ev, setEv] = useState({
    title: "",
    date: ""
  });
  const [opp, setOpp] = useState({
    title: "",
    url: "",
    date: "",
    note: ""
  });
  const [goal, setGoal] = useState("");
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("h1", null, "Life plan"), /*#__PURE__*/React.createElement("p", {
    className: "sub"
  }, "Your exams, applications, goals and calendar. Saved in this browser."), /*#__PURE__*/React.createElement("div", {
    className: "card",
    style: {
      display: "flex",
      gap: 18,
      alignItems: "center",
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      minWidth: 110,
      textAlign: "center"
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "big",
    style: {
      fontSize: 52,
      color: "var(--accent)"
    }
  }, up ? n === 0 ? "Today" : n : "–"), n ? /*#__PURE__*/React.createElement("div", {
    className: "muted"
  }, n === 1 ? "day to go" : "days to go") : null), /*#__PURE__*/React.createElement("div", null, up ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("b", {
    style: {
      fontSize: 18
    }
  }, up.title), /*#__PURE__*/React.createElement("div", {
    className: "muted"
  }, fmtLong(up.date), up.note ? " · " + up.note : "")) : "Nothing coming up. Add your next date below.")), /*#__PURE__*/React.createElement("div", {
    className: "grid2"
  }, /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("div", {
    className: "row",
    style: {
      justifyContent: "space-between"
    }
  }, /*#__PURE__*/React.createElement("h2", {
    style: {
      margin: 0
    }
  }, parseYmd(view + "-01").toLocaleDateString(undefined, {
    month: "long",
    year: "numeric"
  })), /*#__PURE__*/React.createElement("div", {
    className: "row"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => shiftMonth(-1)
  }, "\u2039"), /*#__PURE__*/React.createElement("button", {
    onClick: () => update(n => {
      n.life.view = t.slice(0, 7);
      n.life.day = t;
    })
  }, "Today"), /*#__PURE__*/React.createElement("button", {
    onClick: () => shiftMonth(1)
  }, "\u203A"))), /*#__PURE__*/React.createElement("div", {
    className: "lp-grid",
    style: {
      marginTop: 12
    }
  }, ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(d => /*#__PURE__*/React.createElement("div", {
    key: d,
    className: "muted",
    style: {
      textAlign: "center",
      fontSize: 12
    }
  }, d)), cells), /*#__PURE__*/React.createElement("p", {
    className: "muted",
    style: {
      marginTop: 8
    }
  }, "Exams are shaded. Applications you are not sure about show as tags."), /*#__PURE__*/React.createElement("h3", {
    style: {
      marginTop: 14
    }
  }, fmtLong(day)), dayList.map((x, i) => /*#__PURE__*/React.createElement("div", {
    className: "item",
    key: i
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      flex: 1
    }
  }, /*#__PURE__*/React.createElement("b", null, x.title), x.note ? /*#__PURE__*/React.createElement("div", {
    className: "muted"
  }, x.note) : null), x.removable && /*#__PURE__*/React.createElement("button", {
    className: "danger",
    "aria-label": "Remove",
    onClick: () => removeItem(x.id)
  }, "\xD7"))), /*#__PURE__*/React.createElement("form", {
    className: "formline",
    style: {
      marginTop: 10
    },
    onSubmit: e => {
      e.preventDefault();
      if (!ev.title.trim()) return;
      update(n => {
        n.life.events.push({
          id: uid(),
          title: ev.title.trim(),
          date: ev.date || day
        });
      });
      setEv({
        title: "",
        date: ""
      });
    }
  }, /*#__PURE__*/React.createElement("input", {
    value: ev.title,
    onChange: e => setEv({
      ...ev,
      title: e.target.value
    }),
    placeholder: "Add something to a day"
  }), /*#__PURE__*/React.createElement("input", {
    type: "date",
    value: ev.date,
    onChange: e => setEv({
      ...ev,
      date: e.target.value
    })
  }), /*#__PURE__*/React.createElement("button", {
    className: "primary"
  }, "Add"))), /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("h2", null, "Things to join and applications"), /*#__PURE__*/React.createElement("p", {
    className: "muted"
  }, "Open a section. Pick a status from the menu."), LIFE_GROUPS.map(([g, label]) => {
    const list = opps.filter(o => lifeGroup(o) === g).sort((a, b) => lifeWhen(a).localeCompare(lifeWhen(b)));
    if (!list.length) return null;
    return /*#__PURE__*/React.createElement("details", {
      className: "lp-sec",
      key: g,
      open: g === 1
    }, /*#__PURE__*/React.createElement("summary", null, label, " (", list.length, ")"), list.map(o => /*#__PURE__*/React.createElement("div", {
      className: "item",
      key: o.id
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        flex: 1,
        minWidth: 0
      }
    }, /*#__PURE__*/React.createElement("b", null, o.url ? /*#__PURE__*/React.createElement("a", {
      href: o.url,
      target: "_blank",
      rel: "noopener"
    }, o.title) : o.title), /*#__PURE__*/React.createElement("div", {
      className: "muted"
    }, o.note || "", o.from ? " · " + lifeRange(o.from, o.to || o.from) : "")), /*#__PURE__*/React.createElement("select", {
      style: {
        width: "auto"
      },
      value: o.status,
      "aria-label": "Status of " + o.title,
      onChange: e => setStatus(o.id, Number(e.target.value))
    }, LIFE_STATUS.map((x, i) => /*#__PURE__*/React.createElement("option", {
      key: i,
      value: i
    }, x))), /*#__PURE__*/React.createElement("button", {
      className: "danger",
      "aria-label": "Remove",
      onClick: () => removeItem(o.id)
    }, "\xD7"))));
  }), /*#__PURE__*/React.createElement("form", {
    className: "formline",
    style: {
      marginTop: 10,
      flexWrap: "wrap"
    },
    onSubmit: e => {
      e.preventDefault();
      if (!opp.title.trim()) return;
      const d = opp.date || null;
      update(n => {
        n.life.extra.push({
          id: uid(),
          title: opp.title.trim(),
          url: opp.url || undefined,
          note: opp.note,
          from: d,
          to: d,
          status: 4,
          pri: 2,
          kind: "found"
        });
      });
      setOpp({
        title: "",
        url: "",
        date: "",
        note: ""
      });
    }
  }, /*#__PURE__*/React.createElement("input", {
    value: opp.title,
    onChange: e => setOpp({
      ...opp,
      title: e.target.value
    }),
    placeholder: "Add an opportunity"
  }), /*#__PURE__*/React.createElement("input", {
    value: opp.url,
    onChange: e => setOpp({
      ...opp,
      url: e.target.value
    }),
    placeholder: "Link (optional)"
  }), /*#__PURE__*/React.createElement("input", {
    type: "date",
    value: opp.date,
    onChange: e => setOpp({
      ...opp,
      date: e.target.value
    })
  }), /*#__PURE__*/React.createElement("input", {
    value: opp.note,
    onChange: e => setOpp({
      ...opp,
      note: e.target.value
    }),
    placeholder: "Note (optional)"
  }), /*#__PURE__*/React.createElement("button", {
    className: "primary"
  }, "Add")))), /*#__PURE__*/React.createElement("div", {
    className: "grid2"
  }, /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("h2", null, "Stuff I want to do"), [...LIFE.goals, ...L.goals].filter(g => !lifeRemoved(L, g.id, g)).map(g => {
    const done = !!(L.over[g.id] && L.over[g.id].done);
    return /*#__PURE__*/React.createElement("div", {
      className: "item",
      key: g.id
    }, /*#__PURE__*/React.createElement("input", {
      type: "checkbox",
      checked: done,
      onChange: () => update(n => {
        const v = n.life.over[g.id] || {};
        n.life.over[g.id] = {
          ...v,
          done: !v.done
        };
      })
    }), /*#__PURE__*/React.createElement("span", {
      style: {
        flex: 1
      },
      className: done ? "done" : ""
    }, /*#__PURE__*/React.createElement("b", null, g.title), g.note ? /*#__PURE__*/React.createElement("div", {
      className: "muted"
    }, g.note) : null), /*#__PURE__*/React.createElement("button", {
      className: "danger",
      "aria-label": "Remove",
      onClick: () => removeItem(g.id)
    }, "\xD7"));
  }), /*#__PURE__*/React.createElement("form", {
    className: "formline",
    style: {
      marginTop: 10
    },
    onSubmit: e => {
      e.preventDefault();
      if (!goal.trim()) return;
      update(n => {
        n.life.goals.push({
          id: uid(),
          title: goal.trim(),
          note: ""
        });
      });
      setGoal("");
    }
  }, /*#__PURE__*/React.createElement("input", {
    value: goal,
    onChange: e => setGoal(e.target.value),
    placeholder: "Something new you want to do"
  }), /*#__PURE__*/React.createElement("button", {
    className: "primary"
  }, "Add goal"))), /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("h2", null, "Removed"), /*#__PURE__*/React.createElement("p", {
    className: "muted"
  }, "Removed items stay here for two months, then you can put them back."), removed.map(r => {
    const at = lifeRemovedAt(L, r.id, r.base);
    const lock = lockDate(at);
    return /*#__PURE__*/React.createElement("div", {
      className: "item",
      key: r.id + r.type
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        flex: 1
      }
    }, /*#__PURE__*/React.createElement("b", null, r.title), /*#__PURE__*/React.createElement("div", {
      className: "muted"
    }, r.type)), t >= lock || r.type === "Goal" ? /*#__PURE__*/React.createElement("button", {
      onClick: () => restoreItem(r.id, r.base)
    }, "Put back") : /*#__PURE__*/React.createElement("span", {
      className: "muted"
    }, "Can be put back on ", fmtLong(lock)));
  }), !removed.length && /*#__PURE__*/React.createElement("p", {
    className: "empty"
  }, "Nothing removed."))));
}
function DrawPad({
  saved,
  onSave
}) {
  const ref = React.useRef(null);
  const drawing = React.useRef(false),
    last = React.useRef(null);
  const [pen, setPen] = useState(PENS[0]);
  useEffect(() => {
    if (!saved) return;
    const c = ref.current,
      img = new Image();
    img.onload = () => c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    img.src = saved;
  }, []);
  const pos = e => {
    const r = ref.current.getBoundingClientRect();
    return [(e.clientX - r.left) * ref.current.width / r.width, (e.clientY - r.top) * ref.current.height / r.height];
  };
  const down = e => {
    drawing.current = true;
    last.current = pos(e);
    ref.current.setPointerCapture(e.pointerId);
  };
  const move = e => {
    if (!drawing.current) return;
    const ctx = ref.current.getContext("2d"),
      p = pos(e);
    ctx.strokeStyle = pen;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(last.current[0], last.current[1]);
    ctx.lineTo(p[0], p[1]);
    ctx.stroke();
    last.current = p;
  };
  const up = () => {
    if (!drawing.current) return;
    drawing.current = false;
    onSave(ref.current.toDataURL());
  };
  const clear = () => {
    const c = ref.current;
    c.getContext("2d").clearRect(0, 0, c.width, c.height);
    onSave("");
  };
  return /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "pill-row",
    style: {
      marginBottom: 8
    }
  }, PENS.map(c => /*#__PURE__*/React.createElement("button", {
    key: c,
    "aria-label": "Pen colour " + c,
    onClick: () => setPen(c),
    style: {
      background: c,
      width: 28,
      height: 28,
      borderRadius: 14,
      border: pen === c ? "3px solid var(--accent)" : "1px solid var(--line)"
    }
  })), /*#__PURE__*/React.createElement("button", {
    onClick: clear
  }, "Clear")), /*#__PURE__*/React.createElement("canvas", {
    ref: ref,
    width: 800,
    height: 300,
    className: "pad",
    onPointerDown: down,
    onPointerMove: move,
    onPointerUp: up,
    onPointerLeave: up
  }));
}
function VisionPage({
  s,
  update
}) {
  const [title, setTitle] = useState("");
  const [img, setImg] = useState("");
  const addPic = e => {
    const f = e.target.files[0];
    if (!f) return;
    if (f.size > 400000) {
      alert("Please pick a picture under 400 KB so it saves in this browser.");
      return;
    }
    const r = new FileReader();
    r.onload = () => setImg(r.result);
    r.readAsDataURL(f);
  };
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("h1", null, "Vision board"), /*#__PURE__*/React.createElement("p", {
    className: "sub"
  }, "Goals, places and things you want. Tick them off as they happen."), /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("form", {
    className: "formline",
    onSubmit: e => {
      e.preventDefault();
      if (!title.trim()) return;
      update(n => {
        n.vision.push({
          id: uid(),
          title: title.trim(),
          img,
          done: false
        });
      });
      setTitle("");
      setImg("");
    }
  }, /*#__PURE__*/React.createElement("input", {
    value: title,
    onChange: e => setTitle(e.target.value),
    placeholder: "A dream, place or goal"
  }), /*#__PURE__*/React.createElement("input", {
    type: "file",
    accept: "image/*",
    onChange: addPic
  }), /*#__PURE__*/React.createElement("button", {
    className: "primary"
  }, "Add to board"))), /*#__PURE__*/React.createElement("div", {
    className: "vgrid"
  }, s.vision.map(v => /*#__PURE__*/React.createElement("div", {
    className: "card vcard",
    key: v.id
  }, v.img ? /*#__PURE__*/React.createElement("img", {
    src: v.img,
    alt: ""
  }) : /*#__PURE__*/React.createElement("div", {
    className: "vblank"
  }), /*#__PURE__*/React.createElement("div", {
    className: "row",
    style: {
      justifyContent: "space-between",
      marginTop: 8
    }
  }, /*#__PURE__*/React.createElement("label", {
    className: "row"
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    checked: v.done,
    onChange: () => update(n => {
      const x = n.vision.find(q => q.id === v.id);
      x.done = !x.done;
    })
  }), /*#__PURE__*/React.createElement("span", {
    className: v.done ? "done" : ""
  }, /*#__PURE__*/React.createElement("b", null, v.title))), /*#__PURE__*/React.createElement("button", {
    className: "danger",
    "aria-label": "Remove",
    onClick: () => update(n => {
      n.vision = n.vision.filter(q => q.id !== v.id);
    })
  }, "\xD7"))))), !s.vision.length && /*#__PURE__*/React.createElement("p", {
    className: "empty"
  }, "Nothing on the board yet."));
}
function LibraryPage({
  s,
  update
}) {
  const [title, setTitle] = useState("");
  const [total, setTotal] = useState("");
  const open = s.books.filter(b => b.status !== "done");
  const closed = s.books.filter(b => b.status === "done");
  const bar = b => Math.min(100, Math.round((b.read || 0) / Math.max(1, b.total) * 100));
  const card = b => /*#__PURE__*/React.createElement("div", {
    className: "card",
    key: b.id
  }, /*#__PURE__*/React.createElement("div", {
    className: "row",
    style: {
      justifyContent: "space-between"
    }
  }, /*#__PURE__*/React.createElement("b", null, b.title), /*#__PURE__*/React.createElement("button", {
    className: "danger",
    "aria-label": "Remove book",
    onClick: () => update(n => {
      n.books = n.books.filter(x => x.id !== b.id);
    })
  }, "\xD7")), /*#__PURE__*/React.createElement("p", {
    className: "muted"
  }, b.read || 0, " of ", b.total, " pages \xB7 ", bar(b), "%"), /*#__PURE__*/React.createElement("div", {
    className: "bar"
  }, /*#__PURE__*/React.createElement("i", {
    style: {
      width: bar(b) + "%"
    }
  })), b.status === "done" ? /*#__PURE__*/React.createElement("p", {
    style: {
      margin: "8px 0 0"
    }
  }, "Finished. Well done.") : /*#__PURE__*/React.createElement("div", {
    className: "pill-row",
    style: {
      marginTop: 8
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => update(n => {
      const x = n.books.find(q => q.id === b.id);
      x.read = Math.min(x.total, (x.read || 0) + 10);
    })
  }, "Read 10 pages"), /*#__PURE__*/React.createElement("button", {
    className: "primary",
    onClick: () => update(n => {
      const x = n.books.find(q => q.id === b.id);
      x.read = x.total;
      x.status = "done";
    })
  }, "Close the book")));
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("h1", null, "Library"), /*#__PURE__*/React.createElement("p", {
    className: "sub"
  }, "What you are reading, how far you have got, and what you have finished."), /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("form", {
    className: "formline",
    onSubmit: e => {
      e.preventDefault();
      const t = Number(total);
      if (!title.trim() || !(t > 0)) return;
      update(n => {
        n.books.push({
          id: uid(),
          title: title.trim(),
          total: t,
          read: 0,
          status: "reading"
        });
      });
      setTitle("");
      setTotal("");
    }
  }, /*#__PURE__*/React.createElement("input", {
    value: title,
    onChange: e => setTitle(e.target.value),
    placeholder: "Book title"
  }), /*#__PURE__*/React.createElement("input", {
    type: "number",
    min: "1",
    value: total,
    onChange: e => setTotal(e.target.value),
    placeholder: "Pages"
  }), /*#__PURE__*/React.createElement("button", {
    className: "primary"
  }, "Add book"))), /*#__PURE__*/React.createElement("div", {
    className: "grid2"
  }, open.map(card)), closed.length > 0 && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("h2", null, "Finished"), /*#__PURE__*/React.createElement("div", {
    className: "grid2"
  }, closed.map(card))), !s.books.length && /*#__PURE__*/React.createElement("p", {
    className: "empty"
  }, "No books yet."));
}
function TemplatesPage({
  update
}) {
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("h1", null, "Templates"), /*#__PURE__*/React.createElement("p", {
    className: "sub"
  }, "Start a page from a template. It opens as a note you can change."), /*#__PURE__*/React.createElement("div", {
    className: "grid3"
  }, TEMPLATES.map(([name, body]) => /*#__PURE__*/React.createElement("div", {
    className: "card",
    key: name
  }, /*#__PURE__*/React.createElement("h3", {
    style: {
      margin: "0 0 8px"
    }
  }, name), /*#__PURE__*/React.createElement("button", {
    className: "primary",
    onClick: () => {
      const id = uid();
      update(n => {
        n.notes.push({
          id,
          title: name,
          body,
          updated: Date.now()
        });
        n.openNote = id;
      });
      location.hash = "#notes";
    }
  }, "Start this page")))));
}
function SettingsPage({
  s,
  update,
  setS
}) {
  const exportData = () => {
    const blob = new Blob([JSON.stringify(s, null, 2)], {
      type: "application/json"
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "dayfold-backup-" + today() + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const importData = e => {
    const file = e.target.files[0];
    if (!file) return;
    file.text().then(text => {
      try {
        const data = JSON.parse(text);
        if (typeof data !== "object" || data === null) throw new Error("bad");
        setS({
          ...defaults(),
          ...data,
          life: data.life || lifeDefaults()
        });
      } catch (err) {
        alert("That file is not a Dayfold backup.");
      }
      e.target.value = "";
    });
  };
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("h1", null, "Settings"), /*#__PURE__*/React.createElement("p", {
    className: "sub"
  }, "Look and your data."), /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("h2", null, "Look"), /*#__PURE__*/React.createElement("div", {
    className: "pill-row"
  }, THEMES.map(([k, l]) => /*#__PURE__*/React.createElement("button", {
    key: k,
    className: s.theme === k ? "primary" : "",
    onClick: () => update(n => {
      n.theme = k;
    })
  }, l)))), /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("h2", null, "Starter examples"), /*#__PURE__*/React.createElement("p", {
    className: "muted"
  }, "Adds a few sample habits, tasks, a note and a book so you can see how each page works. You can delete them any time."), /*#__PURE__*/React.createElement("button", {
    className: "primary",
    onClick: () => update(n => {
      const h1 = uid(),
        h2 = uid(),
        t = today();
      n.habits.push({
        id: h1,
        name: "Drink water"
      }, {
        id: h2,
        name: "Take a walk"
      });
      n.habitLog[addDays(t, -1)] = {
        [h1]: true,
        [h2]: true
      };
      n.habitLog[addDays(t, -2)] = {
        [h1]: true
      };
      n.events.push({
        id: uid(),
        date: t,
        start: "15:00",
        end: null,
        title: "Coffee with a friend",
        kind: "event",
        done: false
      }, {
        id: uid(),
        date: t,
        start: null,
        end: null,
        title: "Reply to an email",
        kind: "task",
        done: false
      });
      n.notes.push({
        id: uid(),
        title: "My first note",
        body: "Write anything here. This note saves as you type.",
        updated: Date.now()
      });
      n.books.push({
        id: uid(),
        title: "A book I want to read",
        total: 200,
        read: 40,
        status: "reading"
      });
    })
  }, "Add starter examples")), /*#__PURE__*/React.createElement("div", {
    className: "card"
  }, /*#__PURE__*/React.createElement("h2", null, "Your data"), /*#__PURE__*/React.createElement("p", {
    className: "muted"
  }, "Everything is stored in this browser only. Export a backup to keep a copy or move to another device."), /*#__PURE__*/React.createElement("div", {
    className: "pill-row"
  }, /*#__PURE__*/React.createElement("button", {
    className: "primary",
    onClick: exportData
  }, "Export backup"), /*#__PURE__*/React.createElement("label", {
    className: "fileBtn"
  }, /*#__PURE__*/React.createElement("input", {
    type: "file",
    accept: "application/json",
    onChange: importData,
    hidden: true
  }), "Import backup"), /*#__PURE__*/React.createElement("button", {
    className: "danger",
    onClick: () => {
      if (confirm("Erase everything saved in this browser? This cannot be undone.")) setS(defaults());
    }
  }, "Erase everything"))));
}

/* ---------- App shell ---------- */
const PAGES = [["today", "Today", TodayPage], ["calendar", "Calendar", CalendarPage], ["life", "Life plan", LifePage], ["journal", "Journal", JournalPage], ["notes", "Notes", NotesPage], ["templates", "Templates", TemplatesPage], ["vision", "Vision board", VisionPage], ["library", "Library", LibraryPage], ["goals", "Goals", GoalsPage], ["habits", "Habits", HabitsPage], ["money", "Money", MoneyPage], ["health", "Health", HealthPage], ["review", "Review", ReviewPage], ["settings", "Settings", SettingsPage]];
function App() {
  const [s, setS] = useState(loadState);
  const [hash, setHash] = useState(location.hash || "#today");
  const [selected, setSelected] = useState(today());
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(s));
    document.body.className = "theme-" + s.theme;
  }, [s]);
  /* Apply the synced Life plan (life-docs.json, refreshed every six hours from the claude.ai planner). */
  useEffect(() => {
    const BASE = new Set([...LIFE.apps.map(a => a[0]), ...LIFE.wishes.map(w => w[0]), ...LIFE.found.map(f => f.id), ...LIFE.planned.map(p => p.id), ...LIFE.events.map(e => e.id), ...LIFE.goals.map(g => g.id)]);
    fetch("life-docs.json", {
      cache: "no-store"
    }).then(r => r.ok ? r.json() : null).then(docs => {
      if (!docs || !Array.isArray(docs.items)) return;
      update(n => {
        n.life.syncedAt = docs.syncedAt || null;
        docs.items.forEach(d => {
          const data = d.data || {};
          const over = {
            ...(n.life.over[d.id] || {}),
            ...data
          };
          if (data.removed && !data.removedAt) over.removedAt = (d.updatedAt || "").slice(0, 10) || today();
          n.life.over[d.id] = over;
          if (data.kind === "found" && !BASE.has(d.id) && !n.life.extra.some(x => x.id === d.id)) {
            n.life.extra.push({
              id: d.id,
              title: data.title || "Untitled",
              url: data.url,
              note: data.note || "",
              pri: data.pri ?? 2,
              from: data.from,
              to: data.to || data.from,
              due: data.due,
              status: 4
            });
          }
        });
      });
    }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const f = () => setHash(location.hash || "#today");
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);
  const update = fn => setS(prev => {
    const next = JSON.parse(JSON.stringify(prev));
    fn(next);
    return next;
  });
  const page = PAGES.find(p => p[0] === hash.slice(1)) || PAGES[0];
  const Page = page[2];
  return /*#__PURE__*/React.createElement("div", {
    className: "app"
  }, /*#__PURE__*/React.createElement("aside", null, /*#__PURE__*/React.createElement("div", {
    className: "brand"
  }, "Dayfold"), /*#__PURE__*/React.createElement("nav", null, PAGES.map(([k, l]) => /*#__PURE__*/React.createElement("a", {
    key: k,
    href: "#" + k,
    className: k === page[0] ? "on" : ""
  }, l))), /*#__PURE__*/React.createElement("div", {
    className: "side-foot"
  }, "Today is ", fmtLong(today()))), /*#__PURE__*/React.createElement("main", null, page[0] !== "today" && /*#__PURE__*/React.createElement(Scene, {
    theme: s.theme,
    small: true
  }), /*#__PURE__*/React.createElement(Page, {
    s: s,
    update: update,
    selected: selected,
    setSelected: setSelected,
    setS: setS
  })));
}

/* PDF support: the library's worker is bundled in the page, so no internet is needed. */
if (window.pdfjsLib) {
  const workerText = document.getElementById("pdfworker").textContent;
  window.pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([workerText], {
    type: "text/javascript"
  }));
}
ReactDOM.createRoot(document.getElementById("root")).render(/*#__PURE__*/React.createElement(App, null));
