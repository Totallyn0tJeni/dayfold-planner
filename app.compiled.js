const { useState, useEffect } = React;
const KEY = "dayfold.planner.v1";
const THEMES = [
  ["blossom", "Cherry blossom"],
  ["sea", "Open sea"],
  ["desert", "Desert light"],
  ["night", "Night lake"],
  ["lantern", "Lantern festival"],
  ["coral", "Coral reef"],
  ["morning", "Morning valley"],
  ["moonlight", "Moonlight"]
];
const PENS = ["#3b2a33", "#b8336a", "#2f6f8f"];
const TEMPLATES = [
  ["Yearly goals", `Top three for the year
1.
2.
3.

What would make this year a good one?
`],
  ["Monthly money", `Income this month:
Fixed bills:
Groceries budget:
Savings goal:
What cost more than planned?
`],
  ["Food log", `Breakfast:
Lunch:
Dinner:
Snacks:
Water (glasses):
How I felt after eating:
`],
  ["Contacts and websites", `Name, role, how we know each other:

Websites and logins (do not write passwords here):
`],
  ["Reading notes", `Book:
Author:
What I learned:
Quotes to keep:
Next step:
`],
  ["Trip planner", `Where:
When:
Budget:
Things to book:
Packing list:
`]
];
const MOODS = ["", "Rough", "Low", "Okay", "Good", "Great"];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const WK = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const LOCK_MONTHS = 2;
const DESTINATIONS = [["Tokyo", "Japan"], ["Paris", "France"], ["New York", "United States"], ["London", "United Kingdom"], ["Sydney", "Australia"], ["Dubai", "United Arab Emirates"]];
const FLIGHT_LENGTHS = [25, 50, 90];
const pad = (n) => String(n).padStart(2, "0");
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseYmd = (s) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const today = () => ymd(new Date);
const addDays = (s, n) => {
  const d = parseYmd(s);
  d.setDate(d.getDate() + n);
  return ymd(d);
};
const mondayOf = (s) => {
  const d = parseYmd(s);
  d.setDate(d.getDate() - (d.getDay() + 6) % 7);
  return ymd(d);
};
const weekDays = (s) => {
  const m = mondayOf(s);
  return Array.from({ length: 7 }, (_, i) => addDays(m, i));
};
const fmtLong = (s) => parseYmd(s).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
const fmtShort = (s) => parseYmd(s).toLocaleDateString(undefined, { weekday: "short", day: "numeric" });
const fmtMoney = (n) => "$" + Number(n || 0).toFixed(2);
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const lockDate = (at) => {
  const d = parseYmd(at);
  d.setMonth(d.getMonth() + LOCK_MONTHS);
  return ymd(d);
};
const timeText = (e) => e.start ? e.start + (e.end ? "–" + e.end : "") : "Anytime";
const plural = (n, word) => n + " " + word + (n === 1 ? "" : "s");
const fmtMinutes = (m) => {
  const h = Math.floor(m / 60), r = m % 60;
  return h ? plural(h, "hour") + (r ? " " + plural(r, "minute") : "") : plural(r, "minute");
};
const fmtClock = (ms) => {
  const t = Math.max(0, Math.ceil(ms / 1000));
  return pad(Math.floor(t / 60)) + ":" + pad(t % 60);
};
const fmtTimeOfDay = (ms) => new Date(ms).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
function setTaskDone(x, done) {
  x.done = done;
  if (done)
    x.doneAt = today();
  else
    delete x.doneAt;
}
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
    fund: { goal: 1000, saved: 0 },
    reviews: {},
    life: null,
    vision: [],
    books: [],
    flights: [],
    flight: null,
    lastLanded: null
  };
}
function lifeDefaults() {
  return { over: JSON.parse(JSON.stringify(LIFE_OVER)), events: [], goals: [], extra: [], view: null, day: null };
}
function loadState() {
  let s;
  try {
    s = { ...defaults(), ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch (e) {
    s = defaults();
  }
  if (!s.life)
    s.life = lifeDefaults();
  return s;
}
const habitDone = (s, id, d) => !!(s.habitLog[d] && s.habitLog[d][id]);
function toggleHabit(n, id, d) {
  n.habitLog[d] = n.habitLog[d] || {};
  n.habitLog[d][id] = !n.habitLog[d][id];
}
function streak(s, id) {
  let d = today();
  if (!habitDone(s, id, d))
    d = addDays(d, -1);
  let c = 0;
  while (habitDone(s, id, d)) {
    c++;
    d = addDays(d, -1);
  }
  return c;
}
function journalFor(n, d) {
  n.journal[d] = n.journal[d] || { grateful: ["", "", ""], text: "", goals: "" };
  return n.journal[d];
}
function habitTotalKept(s) {
  let c = 0;
  Object.keys(s.habitLog).forEach((d) => Object.keys(s.habitLog[d] || {}).forEach((id) => {
    if (s.habitLog[d][id])
      c++;
  }));
  return c;
}
function activeDays(s) {
  return Object.keys(s.habitLog).filter((d) => Object.values(s.habitLog[d] || {}).some(Boolean)).length;
}
function treeStage(days) {
  if (days >= 21)
    return "Full grown";
  if (days >= 7)
    return "Young tree";
  if (days >= 3)
    return "Sapling";
  return "Seed";
}
function parseCapture(text, base) {
  const money = text.match(/\$\s?(\d+(?:\.\d{1,2})?)/);
  if (money) {
    const amount = parseFloat(money[1]);
    const note = text.replace(money[0], "").replace(/\s+/g, " ").trim();
    return {
      target: "money",
      item: { id: uid(), type: "spend", amount, category: note.split(" ")[0] || "Other", note, date: base },
      msg: `Filed a spend of ${fmtMoney(amount)}${note ? " for " + note : ""}`
    };
  }
  let title = text, date = base, start = null, kind = "task";
  const time = text.match(/\b(\d{1,2})(?::(\d{2}))?\s?(am|pm)\b/i);
  if (time) {
    let h = Number(time[1]) % 12;
    if (time[3].toLowerCase() === "pm")
      h += 12;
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
    item: { id: uid(), date, start, end: null, title, kind, done: false },
    msg: `${kind === "event" ? "Event" : "Task"} added for ${fmtLong(date)}${start ? " at " + start : ""}`
  };
}
const lifeRemoved = (L, id, base) => {
  const v = L.over[id];
  if (v && v.removed !== undefined)
    return !!v.removed;
  return !!(base && base.removed);
};
const lifeRemovedAt = (L, id, base) => L.over[id] && L.over[id].removedAt || base && base.updated || today();
function lifeOpps(L) {
  const short = (t) => t.split(" ").slice(0, 2).join(" ");
  const base = [
    ...LIFE.apps.map(([id, title, note, status, from, to, sh]) => ({ id, title, note, status, from, to, short: sh, pri: LIFE_PRI[id] })),
    ...LIFE.wishes.map(([id, title, url, note, from, to]) => ({ id, title, url, note, status: 4, from, to, short: title, pri: LIFE_PRI[id] })),
    ...LIFE.found.map((f) => ({ ...f, status: f.status ?? 4, pri: f.pri ?? LIFE_PRI[f.id] ?? 2, short: short(f.title) })),
    ...L.extra.map((f) => ({ ...f, status: f.status ?? 4, pri: f.pri ?? 2, short: short(f.title) }))
  ];
  return base.map((o) => {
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
const lifeGroup = (o) => o.status >= 1 && o.status <= 3 ? 0 : o.status === 0 ? 1 : o.pri ?? 2;
const lifeWhen = (o) => o.due || o.from || "9999";
function lifeFindBase(L, id) {
  return [...lifeOpps(L), ...LIFE.planned, ...LIFE.events, ...L.events, ...LIFE.goals, ...L.goals].find((x) => x.id === id);
}
function lifeRange(from, to) {
  const f = parseYmd(from).toLocaleDateString(undefined, { month: "long", day: "numeric" });
  if (!to || to === from)
    return parseYmd(from).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" });
  const t = to.slice(0, 7) === from.slice(0, 7) ? parseYmd(to).getDate() : parseYmd(to).toLocaleDateString(undefined, { month: "long", day: "numeric" });
  return f + " to " + t + ", " + to.slice(0, 4);
}
function lifeDayItems(L, k) {
  const out = [];
  LIFE.exams.forEach((e) => {
    if (e.date === k)
      out.push({ title: e.title, note: e.note, exam: true, short: "Exam" });
  });
  LIFE.planned.forEach((e) => {
    if (e.date === k && !lifeRemoved(L, e.id, e))
      out.push({ id: e.id, title: e.title, note: e.note, removable: true, short: e.title });
  });
  [...LIFE.events, ...L.events].forEach((e) => {
    if (e.date === k && !lifeRemoved(L, e.id, e))
      out.push({ id: e.id, title: e.title, note: "", removable: true, short: e.title });
  });
  lifeOpps(L).forEach((o) => {
    if (!o.removed && o.status !== 3 && o.from && o.from <= k && k <= (o.to || o.from)) {
      out.push({ title: o.title, note: o.status === 2 ? "You are going" : "Not confirmed yet", maybe: o.status !== 2, short: o.short });
    }
  });
  return out;
}
function lifeCountdown(L) {
  const t = today(), c = [];
  LIFE.exams.forEach((e) => c.push({ date: e.date, title: e.title, note: e.note }));
  LIFE.planned.forEach((e) => {
    if (!lifeRemoved(L, e.id, e))
      c.push({ date: e.date, title: e.title, note: e.note });
  });
  [...LIFE.events, ...L.events].forEach((e) => {
    if (!lifeRemoved(L, e.id, e))
      c.push({ date: e.date, title: e.title, note: "" });
  });
  lifeOpps(L).forEach((o) => {
    if (!o.removed && o.status === 2 && o.from)
      c.push({ date: o.from, title: o.title, note: "You are going" });
  });
  return c.filter((x) => x.date >= t).sort((a, b) => a.date.localeCompare(b.date))[0];
}
function eventsOn(s, d) {
  const mine = s.events.filter((e) => e.date === d);
  const life = lifeDayItems(s.life, d).map((x) => ({ id: x.id || "", kind: "event", title: x.title, start: null, end: null, done: false, life: true, note: x.note || "" }));
  return [...mine, ...life].sort((a, b) => (a.start || "").localeCompare(b.start || ""));
}
function habitTotal(s, id) {
  return Object.keys(s.habitLog).filter((d) => s.habitLog[d] && s.habitLog[d][id]).length;
}
function Tree({ days, size = 34 }) {
  const level = days >= 21 ? 3 : days >= 7 ? 2 : days >= 3 ? 1 : 0;
  const label = ["Seed", "Sapling", "Young tree", "Full grown"][level];
  return React.createElement("svg", {
    width: size,
    height: size,
    viewBox: "0 0 40 40",
    role: "img",
    "aria-label": label + ", " + days + " days kept",
    style: { flex: "none" }
  }, level === 0 && React.createElement("g", null, React.createElement("path", {
    d: "M20 34 L20 24",
    stroke: "#6b8f4e",
    strokeWidth: "2",
    fill: "none",
    strokeLinecap: "round"
  }), React.createElement("ellipse", {
    cx: "23",
    cy: "23",
    rx: "4",
    ry: "2.4",
    fill: "#7fb069"
  }), React.createElement("ellipse", {
    cx: "17",
    cy: "26",
    rx: "3.4",
    ry: "2",
    fill: "#5b9a52"
  })), level === 1 && React.createElement("g", null, React.createElement("rect", {
    x: "18.5",
    y: "24",
    width: "3",
    height: "10",
    fill: "#8a5a3c"
  }), React.createElement("circle", {
    cx: "20",
    cy: "20",
    r: "6",
    fill: "#7fb069"
  })), level === 2 && React.createElement("g", null, React.createElement("rect", {
    x: "18.5",
    y: "20",
    width: "3",
    height: "14",
    fill: "#8a5a3c"
  }), React.createElement("circle", {
    cx: "20",
    cy: "16",
    r: "8",
    fill: "#7fb069"
  }), React.createElement("circle", {
    cx: "13",
    cy: "21",
    r: "5",
    fill: "#5b9a52"
  }), React.createElement("circle", {
    cx: "27",
    cy: "21",
    r: "5",
    fill: "#5b9a52"
  })), level === 3 && React.createElement("g", null, React.createElement("rect", {
    x: "18",
    y: "20",
    width: "4",
    height: "15",
    fill: "#8a5a3c"
  }), React.createElement("circle", {
    cx: "20",
    cy: "12",
    r: "9",
    fill: "#5b9a52"
  }), React.createElement("circle", {
    cx: "11",
    cy: "19",
    r: "7",
    fill: "#7fb069"
  }), React.createElement("circle", {
    cx: "29",
    cy: "19",
    r: "7",
    fill: "#7fb069"
  }), React.createElement("circle", {
    cx: "20",
    cy: "23",
    r: "6",
    fill: "#4c8a48"
  }), React.createElement("circle", {
    cx: "23",
    cy: "9",
    r: "1.6",
    fill: "#f7b6c9"
  }), React.createElement("circle", {
    cx: "15",
    cy: "14",
    r: "1.6",
    fill: "#f7b6c9"
  })));
}
const SCENES = {
  blossom: React.createElement("g", null, React.createElement("rect", {
    width: "600",
    height: "160",
    fill: "#ffe3ee"
  }), React.createElement("circle", {
    cx: "500",
    cy: "46",
    r: "24",
    fill: "#fff6fa"
  }), React.createElement("path", {
    d: "M0 118 Q150 72 300 108 T600 98 V160 H0Z",
    fill: "#f7c6d9"
  }), React.createElement("path", {
    d: "M0 142 Q200 104 380 138 T600 132 V160 H0Z",
    fill: "#e89ab8"
  }), [[80, 72], [212, 56], [352, 66], [480, 60]].map(([x, y], i) => React.createElement("g", {
    key: i
  }, React.createElement("rect", {
    x: x - 3,
    y,
    width: "6",
    height: "42",
    fill: "#9a5b6e"
  }), React.createElement("circle", {
    cx: x,
    cy: y,
    r: "22",
    fill: "#ffd1e0"
  }), React.createElement("circle", {
    cx: x + 13,
    cy: y - 8,
    r: "12",
    fill: "#ffb8cf"
  })))),
  sea: React.createElement("g", null, React.createElement("rect", {
    width: "600",
    height: "160",
    fill: "#d6f0f7"
  }), React.createElement("circle", {
    cx: "460",
    cy: "44",
    r: "22",
    fill: "#fff3c4"
  }), React.createElement("path", {
    d: "M0 96 Q75 84 150 96 T300 96 T450 96 T600 96 V160 H0Z",
    fill: "#7cc4dc"
  }), React.createElement("path", {
    d: "M0 116 Q75 104 150 116 T300 116 T450 116 T600 116 V160 H0Z",
    fill: "#4fa8c8"
  }), React.createElement("path", {
    d: "M0 136 Q75 124 150 136 T300 136 T450 136 T600 136 V160 H0Z",
    fill: "#2f86ab"
  }), React.createElement("path", {
    d: "M210 92 L250 92 L240 102 L218 102Z",
    fill: "#fff"
  }), React.createElement("path", {
    d: "M234 92 V66 L262 90Z",
    fill: "#fffaf2"
  })),
  desert: React.createElement("g", null, React.createElement("rect", {
    width: "600",
    height: "160",
    fill: "#fbe2b8"
  }), React.createElement("circle", {
    cx: "300",
    cy: "62",
    r: "34",
    fill: "#f5a04a"
  }), React.createElement("path", {
    d: "M0 110 Q140 80 260 108 T600 96 V160 H0Z",
    fill: "#e9b97a"
  }), React.createElement("path", {
    d: "M0 136 Q180 112 340 134 T600 124 V160 H0Z",
    fill: "#d89a58"
  }), React.createElement("path", {
    d: "M470 80 L480 60 L490 80 Z",
    fill: "#8c6a3f"
  }), React.createElement("rect", {
    x: "476",
    y: "80",
    width: "6",
    height: "22",
    fill: "#8c6a3f"
  })),
  night: React.createElement("g", null, React.createElement("rect", {
    width: "600",
    height: "160",
    fill: "#1b2240"
  }), [[60, 22], [130, 46], [220, 18], [330, 40], [420, 14], [520, 36], [560, 60]].map(([x, y], i) => React.createElement("circle", {
    key: i,
    cx: x,
    cy: y,
    r: "1.6",
    fill: "#fff"
  })), React.createElement("circle", {
    cx: "500",
    cy: "44",
    r: "20",
    fill: "#eef0ff"
  }), React.createElement("path", {
    d: "M0 102 L120 58 L220 96 L330 48 L450 100 L600 62 V160 H0Z",
    fill: "#2c3766"
  }), React.createElement("path", {
    d: "M0 124 H600 V160 H0Z",
    fill: "#253059"
  }), React.createElement("path", {
    d: "M330 132 H470",
    stroke: "#e8ebff",
    strokeWidth: "2",
    opacity: ".35"
  })),
  lantern: React.createElement("g", null, React.createElement("rect", {
    width: "600",
    height: "160",
    fill: "#2a1620"
  }), React.createElement("circle", {
    cx: "300",
    cy: "150",
    r: "90",
    fill: "#f5a04a",
    opacity: ".12"
  }), [[90, 60], [200, 40], [320, 70], [440, 46], [530, 78]].map(([x, y], i) => React.createElement("g", {
    key: i
  }, React.createElement("circle", {
    cx: x,
    cy: y,
    r: "18",
    fill: "#f5a04a",
    opacity: ".35"
  }), React.createElement("ellipse", {
    cx: x,
    cy: y,
    rx: "11",
    ry: "14",
    fill: "#ffb86b"
  }), React.createElement("path", {
    d: `M${x} ${y - 14} V${y + 14}`,
    stroke: "#8d4a2a",
    strokeWidth: "1"
  }))), React.createElement("path", {
    d: "M0 150 Q300 132 600 150 V160 H0Z",
    fill: "#3a2030"
  })),
  coral: React.createElement("g", null, React.createElement("rect", {
    width: "600",
    height: "160",
    fill: "#bfe6ee"
  }), React.createElement("circle", {
    cx: "520",
    cy: "34",
    r: "16",
    fill: "#fff6e8"
  }), React.createElement("path", {
    d: "M0 120 Q300 100 600 120 V160 H0Z",
    fill: "#7ccad2"
  }), React.createElement("path", {
    d: "M70 160 V110 M70 124 L54 108 M70 130 L86 114",
    stroke: "#e0654f",
    strokeWidth: "7",
    strokeLinecap: "round",
    fill: "none"
  }), React.createElement("path", {
    d: "M230 160 V116 M230 132 L214 116 M230 120 L246 104",
    stroke: "#f08a6e",
    strokeWidth: "7",
    strokeLinecap: "round",
    fill: "none"
  }), React.createElement("path", {
    d: "M480 160 V112 M480 128 L466 114 M480 122 L494 108",
    stroke: "#e0654f",
    strokeWidth: "7",
    strokeLinecap: "round",
    fill: "none"
  }), [[150, 60], [380, 52], [300, 84]].map(([x, y], i) => React.createElement("circle", {
    key: i,
    cx: x,
    cy: y,
    r: "4",
    fill: "#fff",
    opacity: ".7"
  }))),
  morning: React.createElement("g", null, React.createElement("rect", {
    width: "600",
    height: "160",
    fill: "#f4f8ec"
  }), React.createElement("circle", {
    cx: "300",
    cy: "50",
    r: "26",
    fill: "#ffe27a"
  }), React.createElement("path", {
    d: "M0 110 Q160 70 320 104 T600 96 V160 H0Z",
    fill: "#a9d18e"
  }), React.createElement("path", {
    d: "M0 134 Q220 108 420 130 T600 124 V160 H0Z",
    fill: "#7fb06a"
  })),
  moonlight: React.createElement("g", null, React.createElement("rect", {
    width: "600",
    height: "160",
    fill: "#101634"
  }), [[70, 26], [170, 60], [260, 18], [380, 40], [470, 16], [556, 52]].map(([x, y], i) => React.createElement("circle", {
    key: i,
    cx: x,
    cy: y,
    r: "1.5",
    fill: "#fff"
  })), React.createElement("circle", {
    cx: "520",
    cy: "42",
    r: "22",
    fill: "#e6e0ff"
  }), React.createElement("circle", {
    cx: "530",
    cy: "36",
    r: "20",
    fill: "#101634"
  }), React.createElement("path", {
    d: "M0 116 Q200 90 360 116 T600 108 V160 H0Z",
    fill: "#22305e"
  }), React.createElement("path", {
    d: "M0 138 Q240 122 600 138 V160 H0Z",
    fill: "#1a2650"
  }))
};
function Scene({ theme, small }) {
  return React.createElement("svg", {
    className: "scene" + (small ? " scene-sm" : ""),
    viewBox: "0 0 600 160",
    preserveAspectRatio: "xMidYMid slice",
    role: "img",
    "aria-label": "Scene for this theme"
  }, SCENES[theme] || SCENES.blossom);
}
function NextFor({ s, update }) {
  const now = new Date, t = today(), hhmm = pad(now.getHours()) + ":" + pad(now.getMinutes());
  const todays = s.events.filter((e) => e.date === t && !e.done);
  const timed = todays.filter((e) => e.start && e.start >= hhmm).sort((a, b) => a.start.localeCompare(b.start));
  const open = todays.filter((e) => e.kind === "task" && !e.start);
  const pick = timed[0] || open[0];
  const lifeNext = lifeDayItems(s.life, t).find((x) => x.exam);
  if (!pick && !lifeNext)
    return React.createElement("div", {
      className: "card"
    }, React.createElement("b", null, "Next for you"), React.createElement("p", {
      className: "muted",
      style: { margin: "6px 0 0" }
    }, "Nothing else is due today. Enjoy the open time."));
  return React.createElement("div", {
    className: "card next"
  }, React.createElement("b", null, "Next for you"), pick ? React.createElement("p", {
    style: { margin: "6px 0 0" }
  }, pick.start ? pick.start + " · " : "", pick.title) : React.createElement("p", {
    style: { margin: "6px 0 0" }
  }, lifeNext.title, " (", lifeNext.note || "today", ")"), pick && React.createElement("button", {
    style: { marginTop: 8 },
    onClick: () => update((n) => {
      const x = n.events.find((v) => v.id === pick.id);
      if (x)
        setTaskDone(x, true);
    })
  }, "Mark done"));
}
function Strip({ selected, setSelected }) {
  const t = today();
  return React.createElement("div", {
    className: "strip"
  }, weekDays(selected).map((x, i) => React.createElement("button", {
    key: x,
    className: (x === selected ? "on " : "") + (x === t ? "today" : ""),
    onClick: () => setSelected(x)
  }, DAYS[i], React.createElement("br", null), React.createElement("b", null, parseYmd(x).getDate()))));
}
function ItemRow({ e, update }) {
  return React.createElement("div", {
    className: "item"
  }, e.kind === "task" && !e.life && React.createElement("input", {
    type: "checkbox",
    checked: e.done,
    onChange: () => update((n) => {
      const x = n.events.find((v) => v.id === e.id);
      if (x)
        setTaskDone(x, !x.done);
    })
  }), React.createElement("div", {
    style: { flex: 1 },
    className: e.done ? "done" : ""
  }, React.createElement("b", null, e.title), React.createElement("div", {
    className: "muted"
  }, e.life ? "From Life plan" + (e.note ? " · " + e.note : "") : (e.kind === "task" ? "Task" : "Event") + " · " + timeText(e))), !e.life && React.createElement("button", {
    className: "danger",
    "aria-label": "Delete",
    onClick: () => update((n) => {
      n.events = n.events.filter((v) => v.id !== e.id);
    })
  }, "×"));
}
function Glasses({ s, update, d }) {
  const g = s.water[d] || 0;
  return React.createElement("div", {
    className: "glasses"
  }, Array.from({ length: 8 }, (_, i) => React.createElement("button", {
    key: i,
    className: "glass" + (i < g ? " full" : ""),
    "aria-label": "Glass " + (i + 1),
    onClick: () => update((n) => {
      const cur = n.water[d] || 0, v = i + 1;
      n.water[d] = cur === v ? v - 1 : v;
    })
  })));
}
function SleepInput({ s, update, d }) {
  return React.createElement("input", {
    type: "number",
    min: "0",
    max: "24",
    step: "0.25",
    style: { width: 110, display: "inline-block" },
    value: s.sleep[d] ?? "",
    onChange: (e) => update((n) => {
      n.sleep[d] = e.target.value === "" ? undefined : parseFloat(e.target.value);
    })
  });
}
function Moods({ s, update, d }) {
  return React.createElement("div", {
    className: "pill-row"
  }, MOODS.slice(1).map((l, i) => React.createElement("button", {
    key: l,
    className: s.mood[d] === i + 1 ? "primary" : "",
    onClick: () => update((n) => {
      n.mood[d] = n.mood[d] === i + 1 ? undefined : i + 1;
    })
  }, l)));
}
function TodayPage({ s, update, selected, setSelected }) {
  const [text, setText] = useState("");
  const [flash, setFlash] = useState("");
  const isToday = selected === today();
  const h = new Date().getHours();
  const hello = h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  const done = s.habits.filter((x) => habitDone(s, x.id, selected)).length;
  const spent = s.money.filter((m) => m.date === selected && m.type === "spend").reduce((a, m) => a + m.amount, 0);
  const agenda = eventsOn(s, selected);
  const add = (e) => {
    e.preventDefault();
    if (!text.trim())
      return;
    const r = parseCapture(text.trim(), selected);
    update((n) => {
      if (r.target === "money")
        n.money.push(r.item);
      else
        n.events.push(r.item);
    });
    setFlash(r.msg);
    setText("");
  };
  return React.createElement(React.Fragment, null, React.createElement(Scene, {
    theme: s.theme
  }), React.createElement("h1", null, isToday ? hello : fmtLong(selected)), React.createElement("p", {
    className: "sub"
  }, isToday ? fmtLong(selected) : React.createElement(React.Fragment, null, "Planning ahead · ", React.createElement("button", {
    onClick: () => setSelected(today())
  }, "Back to today"))), React.createElement("p", {
    className: "muted",
    style: { marginTop: -4 }
  }, activeDays(s), " day streak of any habit · ", habitTotalKept(s), " habit ticks in all · ", s.habits.filter((x) => habitDone(s, x.id, today())).length, " of ", s.habits.length, " habits done today"), React.createElement(Strip, {
    selected,
    setSelected
  }), flash && React.createElement("div", {
    className: "flash"
  }, flash), React.createElement(NextFor, {
    s,
    update
  }), React.createElement("div", {
    className: "card"
  }, React.createElement("form", {
    className: "formline",
    onSubmit: add
  }, React.createElement("input", {
    value: text,
    onChange: (e) => setText(e.target.value),
    placeholder: "Type a task, an event or a spend, e.g. Dentist Friday 3pm or Coffee $4.50",
    autoComplete: "off"
  }), React.createElement("button", {
    className: "primary"
  }, "Add")), React.createElement("p", {
    className: "muted",
    style: { margin: "8px 0 0" }
  }, 'A time like 3pm makes an event. A dollar amount files a spend. A weekday or "tomorrow" picks the day.')), React.createElement("div", {
    className: "grid2"
  }, React.createElement("div", {
    className: "card"
  }, React.createElement("h2", null, "Agenda"), agenda.length ? agenda.map((e) => React.createElement(ItemRow, {
    key: (e.id || "") + e.title,
    e,
    update
  })) : React.createElement("p", {
    className: "empty"
  }, "Nothing on this day yet.")), React.createElement("div", {
    className: "card"
  }, React.createElement("h2", null, "Habits ", React.createElement("span", {
    className: "muted"
  }, done, " of ", s.habits.length, " done")), s.habits.length ? s.habits.map((x) => React.createElement("label", {
    className: "item",
    key: x.id
  }, React.createElement("input", {
    type: "checkbox",
    checked: habitDone(s, x.id, selected),
    onChange: () => update((n) => toggleHabit(n, x.id, selected))
  }), React.createElement("span", {
    style: { flex: 1 }
  }, x.name), React.createElement(Tree, {
    days: habitTotal(s, x.id),
    size: 26
  }))) : React.createElement("p", {
    className: "empty"
  }, "No habits yet. Add some on the Habits page."))), React.createElement("div", {
    className: "quick"
  }, React.createElement("a", {
    className: "qcard",
    href: "#journal"
  }, React.createElement("span", {
    className: "qicon"
  }, "✎"), React.createElement("b", null, "Write by hand"), React.createElement("span", {
    className: "muted"
  }, "Draw in your journal")), React.createElement("div", {
    className: "qcard"
  }, React.createElement("span", {
    className: "qicon"
  }, "\uD83D\uDCA7"), React.createElement("b", null, "Pour a glass"), React.createElement("span", {
    className: "muted"
  }, s.water[selected] || 0, " of 8 glasses"), React.createElement(Glasses, {
    s,
    update,
    d: selected
  })), React.createElement("div", {
    className: "qcard"
  }, React.createElement("span", {
    className: "qicon"
  }, "✿"), React.createElement("b", null, "Keep a habit"), React.createElement("span", {
    className: "muted"
  }, done, " of ", s.habits.length, " done today")), React.createElement("a", {
    className: "qcard",
    href: "#focus"
  }, React.createElement("span", {
    className: "qicon"
  }, "✈"), React.createElement("b", null, s.flight ? "In flight to " + s.flight.dest : "Take a focus flight"), React.createElement("span", {
    className: "muted"
  }, s.flight ? "Open to see the time left" : fmtMinutes(focusMinutesOn(s, today())) + " focused today"))), React.createElement("div", {
    className: "grid2"
  }, React.createElement("div", {
    className: "card"
  }, React.createElement("h2", null, "Day summary"), React.createElement("p", null, fmtMoney(spent), " spent"), React.createElement("p", {
    className: "muted"
  }, "Sleep last night: ", React.createElement(SleepInput, {
    s,
    update,
    d: selected
  }), " hours"))));
}
function DayView({ s, update, d }) {
  const all = eventsOn(s, d);
  const drop = (hour) => (ev) => {
    ev.preventDefault();
    const id = ev.dataTransfer.getData("text/plain");
    if (!id)
      return;
    update((n) => {
      const it = n.events.find((v) => v.id === id);
      if (it) {
        it.date = d;
        it.start = hour === null ? null : pad(hour) + ":00";
      }
    });
  };
  const wrap = (e) => e.id && !e.life ? { draggable: true, onDragStart: (ev) => ev.dataTransfer.setData("text/plain", e.id) } : {};
  const anytime = all.filter((e) => !e.start);
  const hours = Array.from({ length: 17 }, (_, i) => i + 6);
  return React.createElement("div", {
    className: "card"
  }, React.createElement("p", {
    className: "muted",
    style: { marginTop: 0 }
  }, "Drag a task or event onto an hour to book it. Drop it on Anytime to clear the time."), React.createElement("div", {
    className: "slot",
    onDragOver: (ev) => ev.preventDefault(),
    onDrop: drop(null)
  }, React.createElement("span", {
    className: "muted hour"
  }, "Anytime"), React.createElement("div", {
    style: { flex: 1 }
  }, anytime.map((e) => React.createElement("div", {
    key: (e.id || "") + e.title,
    ...wrap(e)
  }, React.createElement(ItemRow, {
    e,
    update
  }))))), hours.map((h) => React.createElement("div", {
    key: h,
    className: "slot",
    onDragOver: (ev) => ev.preventDefault(),
    onDrop: drop(h)
  }, React.createElement("span", {
    className: "muted hour"
  }, pad(h), ":00"), React.createElement("div", {
    style: { flex: 1 }
  }, all.filter((e) => e.start && Number(e.start.slice(0, 2)) === h).map((e) => React.createElement("div", {
    key: (e.id || "") + e.title,
    ...wrap(e)
  }, React.createElement(ItemRow, {
    e,
    update
  })))))));
}
function CalendarPage({ s, update, selected, setSelected }) {
  const days = weekDays(selected), t = today();
  const [view, setView] = useState("week");
  const monthStart = selected.slice(0, 8) + "01";
  const monthDays = Array.from({ length: new Date(parseYmd(monthStart).getFullYear(), parseYmd(monthStart).getMonth() + 1, 0).getDate() }, (_, i) => addDays(monthStart, i));
  const lead = (parseYmd(monthStart).getDay() + 6) % 7;
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [kind, setKind] = useState("event");
  const add = (e) => {
    e.preventDefault();
    if (!title.trim())
      return;
    update((n) => {
      n.events.push({ id: uid(), date: date || selected, start: start || null, end: end || null, title: title.trim(), kind, done: false });
    });
    setTitle("");
  };
  return React.createElement(React.Fragment, null, React.createElement("h1", null, "Calendar"), React.createElement("p", {
    className: "sub"
  }, view === "month" ? parseYmd(monthStart).toLocaleDateString(undefined, { month: "long", year: "numeric" }) : view === "day" ? fmtLong(selected) : "Week of " + fmtShort(days[0]) + " to " + fmtShort(days[6])), React.createElement("div", {
    className: "row",
    style: { marginBottom: 14 }
  }, React.createElement("button", {
    onClick: () => setSelected(addDays(selected, view === "month" ? -30 : view === "day" ? -1 : -7))
  }, "‹ Previous"), React.createElement("button", {
    onClick: () => setSelected(addDays(selected, view === "month" ? 30 : view === "day" ? 1 : 7))
  }, "Next ›"), React.createElement("button", {
    onClick: () => setSelected(today())
  }, "Today"), React.createElement("span", {
    style: { flex: 1 }
  }), ["day", "week", "month"].map((v) => React.createElement("button", {
    key: v,
    className: view === v ? "primary" : "",
    onClick: () => setView(v)
  }, v[0].toUpperCase() + v.slice(1)))), view === "month" ? React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "lp-grid"
  }, ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => React.createElement("div", {
    key: d,
    className: "muted",
    style: { textAlign: "center", fontSize: 12 }
  }, d)), Array.from({ length: lead }, (_, i) => React.createElement("span", {
    key: "p" + i
  })), monthDays.map((x) => React.createElement("button", {
    key: x,
    className: "lp-day" + (x === t ? " today" : "") + (x === selected ? " sel" : ""),
    onClick: () => setSelected(x)
  }, React.createElement("span", {
    className: "n"
  }, parseYmd(x).getDate()), React.createElement("span", {
    className: "muted",
    style: { fontSize: 11 }
  }, eventsOn(s, x).length ? eventsOn(s, x).length + " planned" : ""))))) : view === "day" ? React.createElement(DayView, {
    s,
    update,
    d: selected
  }) : React.createElement("div", {
    className: "week"
  }, days.map((x, i) => React.createElement("div", {
    key: x,
    className: "card daycol",
    onDragOver: (ev) => ev.preventDefault(),
    onDrop: (ev) => {
      ev.preventDefault();
      const id = ev.dataTransfer.getData("text/plain");
      if (id)
        update((n) => {
          const it = n.events.find((v) => v.id === id);
          if (it)
            it.date = x;
        });
    }
  }, React.createElement("h3", {
    className: x === t ? "accent" : ""
  }, DAYS[i], " ", parseYmd(x).getDate()), eventsOn(s, x).map((e) => React.createElement(ItemRow, {
    key: (e.id || "") + e.title,
    e,
    update
  })), eventsOn(s, x).length === 0 && React.createElement("p", {
    className: "empty"
  }, "Free"), React.createElement("button", {
    style: { marginTop: 8 },
    onClick: () => setSelected(x)
  }, "Open day")))), React.createElement("div", {
    className: "card"
  }, React.createElement("h2", null, "Add to calendar"), React.createElement("form", {
    className: "formev",
    onSubmit: add
  }, React.createElement("input", {
    value: title,
    onChange: (e) => setTitle(e.target.value),
    placeholder: "Title"
  }), React.createElement("input", {
    type: "date",
    value: date,
    onChange: (e) => setDate(e.target.value),
    title: "Date (defaults to the selected day)"
  }), React.createElement("input", {
    type: "time",
    value: start,
    onChange: (e) => setStart(e.target.value),
    title: "Start"
  }), React.createElement("input", {
    type: "time",
    value: end,
    onChange: (e) => setEnd(e.target.value),
    title: "End"
  }), React.createElement("select", {
    value: kind,
    onChange: (e) => setKind(e.target.value)
  }, React.createElement("option", {
    value: "event"
  }, "Event"), React.createElement("option", {
    value: "task"
  }, "Task")), React.createElement("button", {
    className: "primary"
  }, "Add"))));
}
function JournalPage({ s, update, selected }) {
  const j = s.journal[selected] || { grateful: ["", "", ""], text: "", goals: "" };
  return React.createElement(React.Fragment, null, React.createElement("h1", null, "Journal"), React.createElement("p", {
    className: "sub"
  }, fmtLong(selected), " · saves as you type"), React.createElement("div", {
    className: "card"
  }, React.createElement("h3", null, "How was the day?"), React.createElement(Moods, {
    s,
    update,
    d: selected
  })), React.createElement("div", {
    className: "card"
  }, React.createElement("h3", null, "Three things you are grateful for"), [0, 1, 2].map((i) => React.createElement("input", {
    key: i,
    style: { marginBottom: 8 },
    value: j.grateful[i] || "",
    placeholder: "Grateful for…",
    onChange: (e) => update((n) => {
      journalFor(n, selected).grateful[i] = e.target.value;
    })
  }))), React.createElement("div", {
    className: "card"
  }, React.createElement("h3", null, "Goals this day was about"), React.createElement("textarea", {
    value: j.goals,
    placeholder: "What were you working toward?",
    onChange: (e) => update((n) => {
      journalFor(n, selected).goals = e.target.value;
    })
  })), React.createElement("div", {
    className: "card"
  }, React.createElement("h3", null, "Draw by hand"), React.createElement(DrawPad, {
    key: selected,
    saved: j.drawing || "",
    onSave: (url) => update((n) => {
      if (url)
        journalFor(n, selected).drawing = url;
      else
        delete journalFor(n, selected).drawing;
    })
  })), React.createElement("div", {
    className: "card"
  }, React.createElement("h3", null, "Write"), React.createElement("textarea", {
    style: { minHeight: 220 },
    value: j.text,
    placeholder: "Write anything you like.",
    onChange: (e) => update((n) => {
      journalFor(n, selected).text = e.target.value;
    })
  })));
}
function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader;
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}
async function importPdf(e, update) {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f)
    return;
  try {
    const buf = await f.arrayBuffer();
    const pdf = await window.pdfjsLib.getDocument({ data: buf.slice(0) }).promise;
    let text = "";
    for (let i = 1;i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      text += "Page " + i + `
` + content.items.map((x) => x.str).join(" ") + `

`;
    }
    const keep = f.size <= 1500000;
    const pdfUrl = keep ? await readAsDataUrl(f) : "";
    const id = uid();
    update((n) => {
      n.notes.push({ id, title: f.name.replace(/\.pdf$/i, ""), body: text, pdf: pdfUrl, marks: {}, updated: Date.now() });
      n.openNote = id;
    });
    if (!keep)
      alert("This PDF is big, so only its words were saved, not the pages.");
  } catch (err) {
    alert("That PDF could not be opened.");
  }
}
function PdfPage({ doc, index, marks, onMark }) {
  const bg = React.useRef(null), ov = React.useRef(null);
  const drawing = React.useRef(false), last = React.useRef(null);
  const [pen, setPen] = useState(PENS[0]);
  useEffect(() => {
    let live = true;
    doc.getPage(index).then((pg) => {
      if (!live)
        return;
      const vp = pg.getViewport({ scale: 1.4 });
      const c = bg.current, o = ov.current;
      c.width = vp.width;
      c.height = vp.height;
      o.width = vp.width;
      o.height = vp.height;
      return pg.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise.then(() => {
        if (!live || !marks)
          return;
        const img = new Image;
        img.onload = () => o.getContext("2d").drawImage(img, 0, 0, o.width, o.height);
        img.src = marks;
      });
    });
    return () => {
      live = false;
    };
  }, [doc, index]);
  const pos = (e) => {
    const r = ov.current.getBoundingClientRect();
    return [(e.clientX - r.left) * ov.current.width / r.width, (e.clientY - r.top) * ov.current.height / r.height];
  };
  const down = (e) => {
    drawing.current = true;
    last.current = pos(e);
    ov.current.setPointerCapture(e.pointerId);
  };
  const move = (e) => {
    if (!drawing.current)
      return;
    const ctx = ov.current.getContext("2d"), p = pos(e);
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
    if (!drawing.current)
      return;
    drawing.current = false;
    onMark(index, ov.current.toDataURL());
  };
  return React.createElement("div", {
    className: "pdfwrap"
  }, React.createElement("canvas", {
    ref: bg,
    className: "bgc"
  }), React.createElement("canvas", {
    ref: ov,
    className: "ovc",
    onPointerDown: down,
    onPointerMove: move,
    onPointerUp: up,
    onPointerLeave: up
  }), React.createElement("div", {
    className: "pill-row",
    style: { position: "absolute", top: 8, right: 8 }
  }, PENS.map((c) => React.createElement("button", {
    key: c,
    "aria-label": "Pen colour " + c,
    onClick: () => setPen(c),
    style: { background: c, width: 22, height: 22, borderRadius: 11, border: pen === c ? "3px solid #fff" : "1px solid #888" }
  })), React.createElement("button", {
    onClick: () => {
      const o = ov.current;
      o.getContext("2d").clearRect(0, 0, o.width, o.height);
      onMark(index, "");
    }
  }, "Clear")));
}
function PdfView({ note, update }) {
  const [doc, setDoc] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const buf = await (await fetch(note.pdf)).arrayBuffer();
        const d = await window.pdfjsLib.getDocument({ data: buf }).promise;
        if (live)
          setDoc(d);
      } catch (e) {
        if (live)
          setErr("This PDF could not be shown.");
      }
    })();
    return () => {
      live = false;
    };
  }, [note.id]);
  if (err)
    return React.createElement("p", {
      className: "muted"
    }, err);
  if (!doc)
    return React.createElement("p", {
      className: "muted"
    }, "Opening PDF…");
  const onMark = (page, url) => update((n) => {
    const x = n.notes.find((v) => v.id === note.id);
    if (!x)
      return;
    x.marks = x.marks || {};
    if (url)
      x.marks[page] = url;
    else
      delete x.marks[page];
  });
  return React.createElement("div", null, Array.from({ length: doc.numPages }, (_, i) => React.createElement(PdfPage, {
    key: i + 1,
    doc,
    index: i + 1,
    marks: note.marks && note.marks[i + 1],
    onMark
  })));
}
function NotesPage({ s, update }) {
  const notes = [...s.notes].sort((a, b) => b.updated - a.updated);
  const open = s.notes.find((n) => n.id === s.openNote) || notes[0];
  const edit = (field, value) => update((n) => {
    const x = n.notes.find((v) => v.id === open.id);
    if (x) {
      x[field] = value;
      x.updated = Date.now();
    }
  });
  return React.createElement(React.Fragment, null, React.createElement("h1", null, "Notes"), React.createElement("p", {
    className: "sub"
  }, "Free-form pages that save as you type."), React.createElement("div", {
    className: "notes-layout"
  }, React.createElement("div", {
    className: "card"
  }, React.createElement("button", {
    className: "primary",
    style: { width: "100%", marginBottom: 10 },
    onClick: () => update((n) => {
      const note = { id: uid(), title: "", body: "", updated: Date.now() };
      n.notes.push(note);
      n.openNote = note.id;
    })
  }, "New note"), React.createElement("label", {
    className: "fileBtn",
    style: { display: "block", textAlign: "center", marginBottom: 10 }
  }, React.createElement("input", {
    type: "file",
    accept: "application/pdf",
    hidden: true,
    onChange: (e) => importPdf(e, update)
  }), "Import a PDF"), notes.map((n) => React.createElement("div", {
    className: "item",
    key: n.id
  }, React.createElement("button", {
    style: { flex: 1, textAlign: "left", background: open && open.id === n.id ? "var(--soft)" : undefined },
    onClick: () => update((x) => {
      x.openNote = n.id;
    })
  }, n.title || "Untitled", React.createElement("div", {
    className: "muted"
  }, new Date(n.updated).toLocaleDateString())))), !notes.length && React.createElement("p", {
    className: "empty"
  }, "No notes yet.")), React.createElement("div", {
    className: "card"
  }, open ? React.createElement(React.Fragment, null, React.createElement("input", {
    value: open.title,
    placeholder: "Title",
    style: { font: "22px var(--serif)", marginBottom: 10 },
    onChange: (e) => edit("title", e.target.value)
  }), open.pdf && React.createElement(PdfView, {
    note: open,
    update
  }), open.pdf && React.createElement("p", {
    className: "muted"
  }, "The words from this PDF are below, so you can search and copy them."), React.createElement("textarea", {
    style: { minHeight: 260 },
    value: open.body,
    onChange: (e) => edit("body", e.target.value)
  }), React.createElement("div", {
    style: { marginTop: 10 }
  }, React.createElement("button", {
    className: "danger",
    onClick: () => update((n) => {
      n.notes = n.notes.filter((v) => v.id !== open.id);
      n.openNote = null;
    })
  }, "Delete note"))) : React.createElement("p", {
    className: "empty"
  }, "Pick a note or create one."))));
}
function GoalsPage({ s, update }) {
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState("");
  const [step, setStep] = useState({});
  const add = (e) => {
    e.preventDefault();
    if (!title.trim())
      return;
    const t = Number(target) || null;
    update((n) => {
      n.goals.push({ id: uid(), title: title.trim(), target: t, current: 0, milestones: [] });
    });
    setTitle("");
    setTarget("");
  };
  return React.createElement(React.Fragment, null, React.createElement("h1", null, "Goals"), React.createElement("p", {
    className: "sub"
  }, "Tick off steps, or count up a number goal."), React.createElement("div", {
    className: "card"
  }, React.createElement("form", {
    className: "formgoal",
    onSubmit: add
  }, React.createElement("input", {
    value: title,
    onChange: (e) => setTitle(e.target.value),
    placeholder: "A goal for this year, e.g. Run a 10K"
  }), React.createElement("input", {
    type: "number",
    min: "1",
    value: target,
    onChange: (e) => setTarget(e.target.value),
    placeholder: "Number target (optional)"
  }), React.createElement("button", {
    className: "primary"
  }, "Add goal"))), s.goals.map((g) => {
    if (g.target) {
      const pct = Math.min(100, Math.round((g.current || 0) / g.target * 100));
      return React.createElement("div", {
        className: "card",
        key: g.id
      }, React.createElement("div", {
        className: "row",
        style: { justifyContent: "space-between" }
      }, React.createElement("h2", null, g.title), React.createElement("button", {
        className: "danger",
        onClick: () => update((n) => {
          n.goals = n.goals.filter((v) => v.id !== g.id);
        })
      }, "Delete goal")), React.createElement("p", {
        className: "muted"
      }, g.current || 0, " of ", g.target), React.createElement("div", {
        className: "bar"
      }, React.createElement("i", {
        style: { width: pct + "%" }
      })), React.createElement("button", {
        className: "primary",
        onClick: () => update((n) => {
          const x = n.goals.find((v) => v.id === g.id);
          x.current = Math.min(x.target, (x.current || 0) + 1);
        })
      }, "+1"));
    }
    const ms = g.milestones || [];
    const done = ms.filter((m) => m.done).length;
    const pct = ms.length ? Math.round(done / ms.length * 100) : 0;
    return React.createElement("div", {
      className: "card",
      key: g.id
    }, React.createElement("div", {
      className: "row",
      style: { justifyContent: "space-between" }
    }, React.createElement("h2", null, g.title), React.createElement("button", {
      className: "danger",
      onClick: () => update((n) => {
        n.goals = n.goals.filter((v) => v.id !== g.id);
      })
    }, "Delete goal")), React.createElement("p", {
      className: "muted"
    }, done, " of ", ms.length, " steps · ", pct, "%"), React.createElement("div", {
      className: "bar"
    }, React.createElement("i", {
      style: { width: pct + "%" }
    })), ms.map((m) => React.createElement("label", {
      className: "item",
      key: m.id
    }, React.createElement("input", {
      type: "checkbox",
      checked: m.done,
      onChange: () => update((n) => {
        const x = n.goals.find((v) => v.id === g.id).milestones.find((v) => v.id === m.id);
        x.done = !x.done;
      })
    }), React.createElement("span", {
      className: m.done ? "done" : "",
      style: { flex: 1 }
    }, m.text), React.createElement("button", {
      className: "danger",
      "aria-label": "Delete step",
      onClick: () => update((n) => {
        const x = n.goals.find((v) => v.id === g.id);
        x.milestones = x.milestones.filter((v) => v.id !== m.id);
      })
    }, "×"))), React.createElement("form", {
      className: "formline",
      style: { marginTop: 10 },
      onSubmit: (e) => {
        e.preventDefault();
        const text = (step[g.id] || "").trim();
        if (!text)
          return;
        update((n) => {
          const x = n.goals.find((v) => v.id === g.id);
          x.milestones = x.milestones || [];
          x.milestones.push({ id: uid(), text, done: false });
        });
        setStep({ ...step, [g.id]: "" });
      }
    }, React.createElement("input", {
      value: step[g.id] || "",
      onChange: (e) => setStep({ ...step, [g.id]: e.target.value }),
      placeholder: "Add a step"
    }), React.createElement("button", null, "Add step")));
  }), !s.goals.length && React.createElement("p", {
    className: "empty"
  }, "No goals yet."));
}
function HabitsPage({ s, update }) {
  const [name, setName] = useState("");
  const days = Array.from({ length: 14 }, (_, i) => addDays(today(), i - 13));
  return React.createElement(React.Fragment, null, React.createElement("h1", null, "Habits"), React.createElement("p", {
    className: "sub"
  }, "Tap a day to mark it. The number is your current streak."), React.createElement("div", {
    className: "card"
  }, React.createElement("form", {
    className: "formline",
    onSubmit: (e) => {
      e.preventDefault();
      if (!name.trim())
        return;
      update((n) => {
        n.habits.push({ id: uid(), name: name.trim() });
      });
      setName("");
    }
  }, React.createElement("input", {
    value: name,
    onChange: (e) => setName(e.target.value),
    placeholder: "New habit, e.g. Move 30 minutes"
  }), React.createElement("button", {
    className: "primary"
  }, "Add habit"))), React.createElement("div", {
    className: "card",
    style: { overflowX: "auto" }
  }, s.habits.length ? React.createElement("div", {
    className: "heat"
  }, React.createElement("div", null), days.map((x) => React.createElement("div", {
    key: x,
    className: "muted",
    style: { textAlign: "center", fontSize: 11 }
  }, parseYmd(x).getDate())), s.habits.map((h) => React.createElement(React.Fragment, {
    key: h.id
  }, React.createElement("div", {
    className: "name"
  }, React.createElement(Tree, {
    days: habitTotal(s, h.id),
    size: 28
  }), React.createElement("span", null, h.name), React.createElement("span", {
    className: "muted"
  }, streak(s, h.id), "d"), React.createElement("button", {
    className: "danger",
    style: { padding: "2px 7px" },
    "aria-label": "Delete habit",
    onClick: () => update((n) => {
      n.habits = n.habits.filter((v) => v.id !== h.id);
    })
  }, "×")), days.map((x) => React.createElement("button", {
    key: x,
    className: "cell" + (habitDone(s, h.id, x) ? " on" : ""),
    "aria-label": x,
    onClick: () => update((n) => toggleHabit(n, h.id, x))
  }))))) : React.createElement("p", {
    className: "empty"
  }, "Add a habit to start tracking.")));
}
function MoneyPage({ s, update, selected }) {
  const [form, setForm] = useState({ type: "spend", amount: "", category: "", note: "", date: "" });
  const month = selected.slice(0, 7);
  const entries = s.money.filter((m) => m.date.startsWith(month)).sort((a, b) => b.date.localeCompare(a.date));
  const spent = entries.filter((m) => m.type === "spend").reduce((a, m) => a + m.amount, 0);
  const income = entries.filter((m) => m.type === "income").reduce((a, m) => a + m.amount, 0);
  const f = s.fund, pct = Math.min(100, Math.round((f.saved || 0) / Math.max(1, f.goal) * 100));
  const submit = (e) => {
    e.preventDefault();
    const amount = parseFloat(form.amount);
    if (!(amount > 0))
      return;
    update((n) => {
      n.money.push({ id: uid(), type: form.type, amount, category: form.category || "Other", note: form.note, date: form.date || selected });
    });
    setForm({ ...form, amount: "", category: "", note: "" });
  };
  return React.createElement(React.Fragment, null, React.createElement("h1", null, "Money"), React.createElement("p", {
    className: "sub"
  }, parseYmd(selected).toLocaleDateString(undefined, { month: "long", year: "numeric" })), React.createElement("div", {
    className: "grid3"
  }, React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "stat-label"
  }, "Spent this month"), React.createElement("div", {
    className: "big"
  }, fmtMoney(spent))), React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "stat-label"
  }, "Income this month"), React.createElement("div", {
    className: "big"
  }, fmtMoney(income))), React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "stat-label"
  }, "Emergency fund"), React.createElement("div", {
    className: "big"
  }, fmtMoney(f.saved), " of ", fmtMoney(f.goal)), React.createElement("div", {
    className: "bar"
  }, React.createElement("i", {
    style: { width: pct + "%" }
  })), React.createElement("div", {
    className: "pill-row"
  }, React.createElement("button", {
    onClick: () => update((n) => {
      n.fund.saved = Math.max(0, (n.fund.saved || 0) + 25);
    })
  }, "+$25"), React.createElement("button", {
    onClick: () => update((n) => {
      n.fund.saved = Math.max(0, (n.fund.saved || 0) + 100);
    })
  }, "+$100"), React.createElement("button", {
    onClick: () => update((n) => {
      n.fund.saved = Math.max(0, (n.fund.saved || 0) - 25);
    })
  }, "−$25")), React.createElement("div", {
    className: "formline",
    style: { marginTop: 10 }
  }, React.createElement("input", {
    type: "number",
    min: "1",
    defaultValue: f.goal,
    onBlur: (e) => {
      const g = Number(e.target.value);
      if (g > 0)
        update((n) => {
          n.fund.goal = g;
        });
    }
  }), React.createElement("span", {
    className: "muted"
  }, "goal")))), React.createElement("div", {
    className: "card"
  }, React.createElement("form", {
    className: "formmoney",
    onSubmit: submit
  }, React.createElement("select", {
    value: form.type,
    onChange: (e) => setForm({ ...form, type: e.target.value })
  }, React.createElement("option", {
    value: "spend"
  }, "Spend"), React.createElement("option", {
    value: "income"
  }, "Income")), React.createElement("input", {
    type: "number",
    step: "0.01",
    min: "0.01",
    placeholder: "Amount",
    value: form.amount,
    onChange: (e) => setForm({ ...form, amount: e.target.value })
  }), React.createElement("input", {
    placeholder: "Category, e.g. Groceries",
    value: form.category,
    onChange: (e) => setForm({ ...form, category: e.target.value })
  }), React.createElement("input", {
    placeholder: "Note",
    value: form.note,
    onChange: (e) => setForm({ ...form, note: e.target.value })
  }), React.createElement("input", {
    type: "date",
    value: form.date,
    onChange: (e) => setForm({ ...form, date: e.target.value })
  }), React.createElement("button", {
    className: "primary"
  }, "Add"))), React.createElement("div", {
    className: "card"
  }, entries.map((m) => React.createElement("div", {
    className: "item",
    key: m.id
  }, React.createElement("div", {
    style: { flex: 1 }
  }, React.createElement("b", null, m.category || "Other"), " ", React.createElement("span", {
    className: "muted"
  }, m.note || "", " · ", m.date)), React.createElement("span", null, m.type === "income" ? "+" : "−", fmtMoney(m.amount)), React.createElement("button", {
    className: "danger",
    "aria-label": "Delete entry",
    onClick: () => update((n) => {
      n.money = n.money.filter((v) => v.id !== m.id);
    })
  }, "×"))), !entries.length && React.createElement("p", {
    className: "empty"
  }, "Nothing logged this month.")));
}
function HealthPage({ s, update, selected }) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(selected, i - 6));
  return React.createElement(React.Fragment, null, React.createElement("h1", null, "Health"), React.createElement("p", {
    className: "sub"
  }, "Water, sleep and mood for ", fmtLong(selected)), React.createElement("div", {
    className: "grid2"
  }, React.createElement("div", {
    className: "card"
  }, React.createElement("h2", null, "Water"), React.createElement("p", {
    className: "muted"
  }, s.water[selected] || 0, " of 8 glasses"), React.createElement(Glasses, {
    s,
    update,
    d: selected
  })), React.createElement("div", {
    className: "card"
  }, React.createElement("h2", null, "Sleep and mood"), React.createElement("p", null, React.createElement(SleepInput, {
    s,
    update,
    d: selected
  }), " hours last night"), React.createElement("h3", {
    style: { marginTop: 14 }
  }, "Mood"), React.createElement(Moods, {
    s,
    update,
    d: selected
  }))), React.createElement("div", {
    className: "card"
  }, React.createElement("h2", null, "Last seven days"), React.createElement("table", {
    className: "tbl"
  }, React.createElement("tbody", null, React.createElement("tr", null, React.createElement("th", null, "Day"), React.createElement("th", null, "Water"), React.createElement("th", null, "Sleep"), React.createElement("th", null, "Mood")), days.map((x) => React.createElement("tr", {
    key: x
  }, React.createElement("td", null, fmtShort(x)), React.createElement("td", null, s.water[x] || 0, " / 8"), React.createElement("td", null, s.sleep[x] ?? "–"), React.createElement("td", null, s.mood[x] ? MOODS[s.mood[x]] : "–")))))));
}
function ReviewPage({ s, update, selected }) {
  const mon = mondayOf(selected), days = weekDays(mon), r = s.reviews[mon] || {};
  const kept = days.reduce((a, x) => a + s.habits.filter((h) => habitDone(s, h.id, x)).length, 0);
  const possible = s.habits.length * 7;
  const keptPct = possible ? Math.round(kept / possible * 100) : 0;
  const tasks = s.events.filter((e) => e.kind === "task" && days.includes(e.date));
  const tasksDone = tasks.filter((e) => e.done).length;
  const glasses = days.reduce((a, x) => a + (s.water[x] || 0), 0);
  const spent = s.money.filter((m) => m.type === "spend" && days.includes(m.date)).reduce((a, m) => a + m.amount, 0);
  const moods = days.map((x) => s.mood[x]).filter(Boolean);
  const avgMood = moods.length ? (moods.reduce((a, b) => a + b, 0) / moods.length).toFixed(1) : "–";
  const prompts = [["wins", "What were the wins?"], ["drained", "What drained you?"], ["learned", "What did you learn?"], ["next", "What will you stop, start and continue?"]];
  return React.createElement(React.Fragment, null, React.createElement("h1", null, "Review"), React.createElement("p", {
    className: "sub"
  }, "Week of ", fmtShort(mon), " to ", fmtShort(days[6]), ". Look back, then plan."), React.createElement("div", {
    className: "grid5"
  }, React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "stat-label"
  }, "Habits kept"), React.createElement("div", {
    className: "big"
  }, keptPct, "%")), React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "stat-label"
  }, "Tasks done"), React.createElement("div", {
    className: "big"
  }, tasksDone, " of ", tasks.length)), React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "stat-label"
  }, "Water"), React.createElement("div", {
    className: "big"
  }, glasses, " of 56")), React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "stat-label"
  }, "Spent"), React.createElement("div", {
    className: "big"
  }, fmtMoney(spent))), React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "stat-label"
  }, "Average mood"), React.createElement("div", {
    className: "big"
  }, avgMood))), React.createElement(WeeklyStats, {
    s,
    days
  }), React.createElement("div", {
    className: "card"
  }, prompts.map(([k, l]) => React.createElement("div", {
    key: k
  }, React.createElement("h3", {
    style: { marginTop: 14 }
  }, l), React.createElement("textarea", {
    value: r[k] || "",
    onChange: (e) => update((n) => {
      n.reviews[mon] = n.reviews[mon] || {};
      n.reviews[mon][k] = e.target.value;
    })
  })))));
}
const focusMinutesOn = (s, d) => (s.flights || []).filter((f) => f.date === d).reduce((a, f) => a + f.minutes, 0);
const flightsOn = (s, d) => (s.flights || []).filter((f) => f.date === d).length;
const tasksDoneOn = (s, d) => s.events.filter((e) => e.kind === "task" && e.done && (e.doneAt || e.date) === d).length;
function activityStreak(s) {
  let d = today(), c = 0;
  if (!flightsOn(s, d) && !tasksDoneOn(s, d))
    d = addDays(d, -1);
  while (flightsOn(s, d) || tasksDoneOn(s, d)) {
    c++;
    d = addDays(d, -1);
  }
  return c;
}
const flightLeft = (f, now) => f.paused ? f.left : f.endsAt - now;
function landFlight(n) {
  const f = n.flight, id = "fl-" + f.startedAt;
  n.flights = n.flights || [];
  if (!n.flights.some((x) => x.id === id))
    n.flights.push({
      id,
      date: today(),
      dest: f.dest,
      country: f.country,
      taskId: f.taskId,
      title: f.title,
      minutes: f.minutes,
      startedAt: f.startedAt,
      landedAt: Date.now()
    });
  n.lastLanded = id;
  n.flight = null;
}
function FlightPath({ progress }) {
  const p0 = [30, 70], p1 = [300, -10], p2 = [570, 70], t = Math.min(1, Math.max(0, progress));
  const at = (a, b, c) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * c;
  const x = at(p0[0], p1[0], p2[0]), y = at(p0[1], p1[1], p2[1]);
  const dx = 2 * (1 - t) * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]), dy = 2 * (1 - t) * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
  const angle = Math.atan2(dy, dx) * 180 / Math.PI;
  const d = `M${p0[0]} ${p0[1]} Q${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
  return React.createElement("svg", {
    className: "flightpath",
    viewBox: "0 0 600 90",
    role: "img",
    "aria-label": Math.round(t * 100) + " percent of the way there"
  }, React.createElement("path", {
    d,
    fill: "none",
    style: { stroke: "var(--line)" },
    strokeWidth: "3",
    strokeDasharray: "8 6",
    strokeLinecap: "round"
  }), React.createElement("path", {
    d,
    fill: "none",
    style: { stroke: "var(--accent)" },
    strokeWidth: "3",
    strokeLinecap: "round",
    pathLength: "100",
    strokeDasharray: `${t * 100} 100`
  }), React.createElement("circle", {
    cx: p0[0],
    cy: p0[1],
    r: "7",
    style: { fill: "var(--accent)" }
  }), React.createElement("circle", {
    cx: p2[0],
    cy: p2[1],
    r: "7",
    style: { fill: "var(--line)" }
  }), React.createElement("g", {
    transform: `translate(${x} ${y}) rotate(${angle})`
  }, React.createElement("circle", {
    r: "15",
    style: { fill: "var(--accent)" }
  }), React.createElement("path", {
    d: "M-8 0 L8 0 M2 -7 L-1 0 L2 7 M-6 -3 L-8 0 L-6 3",
    style: { stroke: "var(--accent-ink)" },
    strokeWidth: "2.4",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    fill: "none"
  })));
}
function Barcode({ seed }) {
  let h = 0;
  for (const c of seed)
    h = h * 31 + c.charCodeAt(0) >>> 0;
  const bars = Array.from({ length: 34 }, (_, i) => {
    h = h * 1103515245 + 12345 >>> 0;
    return { w: h % 2 ? 3 : 2, tall: 26 + (h >> 8) % 14, i };
  });
  return React.createElement("div", {
    className: "barcode",
    "aria-hidden": "true"
  }, bars.map((b) => React.createElement("i", {
    key: b.i,
    style: { width: b.w, height: b.tall }
  })));
}
function BoardingPass({ dest, mission, minutes, boardsAt, seed }) {
  return React.createElement("div", {
    className: "pass"
  }, React.createElement("div", {
    className: "pass-head"
  }, React.createElement("span", {
    className: "muted"
  }, "Boarding pass"), React.createElement("b", null, "Focus flight")), React.createElement("div", {
    className: "pass-route"
  }, React.createElement("div", null, React.createElement("div", {
    className: "pass-city"
  }, "Home"), React.createElement("span", {
    className: "muted"
  }, "Your desk")), React.createElement("div", {
    className: "pass-line",
    "aria-hidden": "true"
  }, React.createElement("i", null), React.createElement("span", null, "✈"), React.createElement("i", null)), React.createElement("div", {
    style: { textAlign: "right" }
  }, React.createElement("div", {
    className: "pass-city"
  }, dest[0]), React.createElement("span", {
    className: "muted"
  }, dest[1]))), React.createElement("div", {
    className: "pass-details"
  }, React.createElement("div", null, React.createElement("span", {
    className: "muted"
  }, "Mission"), React.createElement("div", null, mission)), React.createElement("div", null, React.createElement("span", {
    className: "muted"
  }, "Flight time"), React.createElement("div", null, fmtMinutes(minutes))), React.createElement("div", null, React.createElement("span", {
    className: "muted"
  }, "Lands at"), React.createElement("div", null, fmtTimeOfDay(boardsAt + minutes * 60000), " if you leave now"))), React.createElement(Barcode, {
    seed
  }));
}
function FocusPage({ s, update }) {
  const [destIdx, setDestIdx] = useState(0);
  const [taskId, setTaskId] = useState("");
  const [minutes, setMinutes] = useState(25);
  const [phase, setPhase] = useState("book");
  const [now, setNow] = useState(Date.now());
  const f = s.flight;
  useEffect(() => {
    if (!f || f.paused)
      return;
    const tick = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(tick);
  }, [f && f.paused, f && f.endsAt]);
  useEffect(() => {
    if (!f)
      setPhase("book");
  }, [!f]);
  const openTasks = s.events.filter((e) => e.kind === "task" && !e.done).sort((a, b) => a.date.localeCompare(b.date));
  const task = openTasks.find((e) => e.id === taskId);
  const dest = DESTINATIONS[destIdx];
  const landed = s.lastLanded && (s.flights || []).find((x) => x.id === s.lastLanded);
  const clearLanded = () => {
    update((n) => {
      n.lastLanded = null;
    });
    setTaskId("");
  };
  if (f) {
    const left = flightLeft(f, now), total = f.minutes * 60000;
    return React.createElement(React.Fragment, null, React.createElement("h1", null, "In flight to ", f.dest), React.createElement("p", {
      className: "sub"
    }, f.title || "Free focus", " · lands at ", f.paused ? "a later time, since you paused" : fmtTimeOfDay(f.endsAt)), React.createElement("div", {
      className: "card flying"
    }, React.createElement(FlightPath, {
      progress: (total - left) / total
    }), React.createElement("div", {
      className: "timer",
      role: "timer",
      "aria-live": "off"
    }, fmtClock(left)), React.createElement("p", {
      className: "muted",
      style: { textAlign: "center", margin: "0 0 12px" }
    }, f.paused ? "Paused" : "Stay focused", " · ", Math.round((total - left) / total * 100), " percent of the way there"), React.createElement("div", {
      className: "row",
      style: { justifyContent: "center" }
    }, React.createElement("button", {
      className: "primary",
      onClick: () => update((n) => {
        const x = n.flight;
        if (!x)
          return;
        if (x.paused) {
          x.endsAt = Date.now() + x.left;
          x.paused = false;
          delete x.left;
        } else {
          x.left = x.endsAt - Date.now();
          x.paused = true;
        }
      })
    }, f.paused ? "Resume" : "Pause"), React.createElement("button", {
      className: "danger",
      onClick: () => {
        if (confirm("Turn back? This flight will not be counted."))
          update((n) => {
            n.flight = null;
          });
      }
    }, "Turn back"))));
  }
  if (landed) {
    const t = s.events.find((e) => e.id === landed.taskId);
    return React.createElement(React.Fragment, null, React.createElement("h1", null, "Flight complete"), React.createElement("p", {
      className: "sub"
    }, "You arrived in ", landed.dest, "."), React.createElement("div", {
      className: "grid3"
    }, React.createElement("div", {
      className: "card"
    }, React.createElement("div", {
      className: "stat-label"
    }, "This flight"), React.createElement("div", {
      className: "big"
    }, fmtMinutes(landed.minutes))), React.createElement("div", {
      className: "card"
    }, React.createElement("div", {
      className: "stat-label"
    }, "Focused today"), React.createElement("div", {
      className: "big"
    }, fmtMinutes(focusMinutesOn(s, today())))), React.createElement("div", {
      className: "card"
    }, React.createElement("div", {
      className: "stat-label"
    }, "Flights today"), React.createElement("div", {
      className: "big"
    }, flightsOn(s, today())))), React.createElement("div", {
      className: "row"
    }, t && !t.done && React.createElement("button", {
      className: "primary",
      onClick: () => {
        update((n) => {
          const x = n.events.find((v) => v.id === t.id);
          if (x)
            setTaskDone(x, true);
        });
        clearLanded();
      }
    }, 'Mark "', t.title, '" done'), React.createElement("button", {
      onClick: clearLanded
    }, "Book another flight")));
  }
  if (phase === "boarding") {
    return React.createElement(React.Fragment, null, React.createElement("h1", null, "Ready to board"), React.createElement("p", {
      className: "sub"
    }, "Check your boarding pass, then take off when you are ready to focus."), React.createElement(BoardingPass, {
      dest,
      mission: task ? task.title : "Free focus",
      minutes,
      boardsAt: now,
      seed: dest[0] + (task ? task.id : "") + minutes
    }), React.createElement("div", {
      className: "row"
    }, React.createElement("button", {
      className: "primary",
      onClick: () => {
        const t0 = Date.now();
        update((n) => {
          n.flight = { dest: dest[0], country: dest[1], taskId: task ? task.id : null, title: task ? task.title : "", minutes, startedAt: t0, endsAt: t0 + minutes * 60000, paused: false };
        });
        setNow(t0);
      }
    }, "Take off"), React.createElement("button", {
      onClick: () => setPhase("book")
    }, "Change flight")));
  }
  return React.createElement(React.Fragment, null, React.createElement("h1", null, "Focus flight"), React.createElement("p", {
    className: "sub"
  }, "Pick a place to fly to and a task to work on. The flight lasts as long as your focus time."), React.createElement("div", {
    className: "card"
  }, React.createElement("h2", null, "Destination"), React.createElement("div", {
    className: "pill-row"
  }, DESTINATIONS.map((d, i) => React.createElement("button", {
    key: d[0],
    className: i === destIdx ? "primary" : "",
    onClick: () => setDestIdx(i)
  }, d[0])))), React.createElement("div", {
    className: "card"
  }, React.createElement("h2", null, "Mission"), React.createElement("label", {
    className: "item"
  }, React.createElement("input", {
    type: "radio",
    name: "mission",
    checked: !task,
    onChange: () => setTaskId("")
  }), React.createElement("span", {
    style: { flex: 1 }
  }, React.createElement("b", null, "Free focus"), React.createElement("div", {
    className: "muted"
  }, "No task, just focus time"))), openTasks.slice(0, 8).map((e) => React.createElement("label", {
    className: "item",
    key: e.id
  }, React.createElement("input", {
    type: "radio",
    name: "mission",
    checked: taskId === e.id,
    onChange: () => setTaskId(e.id)
  }), React.createElement("span", {
    style: { flex: 1 }
  }, React.createElement("b", null, e.title), React.createElement("div", {
    className: "muted"
  }, "Task for ", fmtLong(e.date))))), !openTasks.length && React.createElement("p", {
    className: "muted"
  }, "Add tasks on the Today or Calendar page to fly with one.")), React.createElement("div", {
    className: "card"
  }, React.createElement("h2", null, "Flight time"), React.createElement("div", {
    className: "row"
  }, FLIGHT_LENGTHS.map((m) => React.createElement("button", {
    key: m,
    className: minutes === m ? "primary" : "",
    onClick: () => setMinutes(m)
  }, fmtMinutes(m))), React.createElement("label", {
    className: "row muted"
  }, "Or ", React.createElement("input", {
    type: "number",
    min: "1",
    max: "240",
    style: { width: 90 },
    value: minutes,
    onChange: (e) => {
      const v = Math.round(Number(e.target.value));
      if (v >= 1 && v <= 240)
        setMinutes(v);
    }
  }), " minutes"))), React.createElement("button", {
    className: "primary",
    onClick: () => {
      setNow(Date.now());
      setPhase("boarding");
    }
  }, "Get my boarding pass"));
}
function WeekBars({ title, total, days, values, color }) {
  const max = Math.max(1, ...values), t = today();
  return React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "row",
    style: { justifyContent: "space-between" }
  }, React.createElement("h2", {
    style: { margin: 0 }
  }, title), React.createElement("b", {
    className: "accent"
  }, total)), React.createElement("div", {
    className: "bars"
  }, days.map((d, i) => React.createElement("div", {
    className: "bar-col",
    key: d,
    title: fmtLong(d) + ": " + values[i]
  }, React.createElement("div", {
    className: "bar-track"
  }, React.createElement("i", {
    style: { height: Math.max(4, values[i] / max * 100) + "%", background: values[i] ? color : "var(--line)" }
  })), React.createElement("span", {
    className: "muted" + (d === t ? " accent" : "")
  }, DAYS[i])))));
}
function WeeklyStats({ s, days }) {
  const focus = days.map((d) => focusMinutesOn(s, d));
  const done = days.map((d) => tasksDoneOn(s, d));
  const flights = days.reduce((a, d) => a + flightsOn(s, d), 0);
  const focusTotal = focus.reduce((a, b) => a + b, 0), doneTotal = done.reduce((a, b) => a + b, 0);
  return React.createElement(React.Fragment, null, React.createElement("h2", {
    style: { marginTop: 8 }
  }, "Focus and finished tasks"), React.createElement("div", {
    className: "grid3"
  }, React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "stat-label"
  }, "Day streak, up to today"), React.createElement("div", {
    className: "big"
  }, plural(activityStreak(s), "day")), React.createElement("div", {
    className: "muted"
  }, "Days in a row with a focus flight or a finished task")), React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "stat-label"
  }, "Focus flights this week"), React.createElement("div", {
    className: "big"
  }, flights)), React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "stat-label"
  }, "Tasks finished this week"), React.createElement("div", {
    className: "big"
  }, doneTotal), React.createElement("div", {
    className: "muted"
  }, "Counted on the day you ticked them"))), React.createElement("div", {
    className: "grid2"
  }, React.createElement(WeekBars, {
    title: "Focus time",
    total: fmtMinutes(focusTotal),
    days,
    values: focus,
    color: "var(--accent)"
  }), React.createElement(WeekBars, {
    title: "Tasks finished",
    total: doneTotal + " in all",
    days,
    values: done,
    color: "#5b9a52"
  })));
}
function LifePage({ s, update }) {
  const L = s.life, t = today();
  const view = L.view || t.slice(0, 7);
  const [y, m] = view.split("-").map(Number);
  const day = L.day || t;
  const first = new Date(y, m - 1, 1).getDay(), last = new Date(y, m, 0).getDate();
  const cells = [];
  for (let i = 0;i < first; i++)
    cells.push(React.createElement("span", {
      key: "p" + i
    }));
  for (let i = 1;i <= last; i++) {
    const k = ymd(new Date(y, m - 1, i));
    const its = lifeDayItems(L, k);
    const cls = ["lp-day", its.some((x) => x.exam) ? "exam" : "", k === t ? "today" : "", k === day ? "sel" : ""].join(" ");
    cells.push(React.createElement("button", {
      key: k,
      className: cls,
      onClick: () => update((n) => {
        n.life.day = k;
      })
    }, React.createElement("span", {
      className: "n"
    }, i), its.slice(0, 2).map((x, j) => React.createElement("span", {
      key: j,
      className: "lp-tag"
    }, x.short || x.title))));
  }
  const shiftMonth = (d) => update((n) => {
    const [yy, mm] = (n.life.view || t.slice(0, 7)).split("-").map(Number);
    n.life.view = ymd(new Date(yy, mm - 1 + d, 1)).slice(0, 7);
  });
  const up = lifeCountdown(L);
  const n = up ? Math.round((parseYmd(up.date) - parseYmd(t)) / 86400000) : null;
  const dayList = lifeDayItems(L, day);
  const opps = lifeOpps(L).filter((o) => !o.removed);
  const removeItem = (id) => update((n) => {
    n.life.over[id] = { ...n.life.over[id] || {}, removed: true, removedAt: today() };
  });
  const restoreItem = (id, base) => {
    const at = lifeRemovedAt(s.life, id, base);
    const isGoal = [...LIFE.goals, ...s.life.goals].some((g) => g.id === id);
    if (!isGoal && today() < lockDate(at))
      return;
    update((n) => {
      n.life.over[id] = { ...n.life.over[id] || {}, removed: false, removedAt: null };
    });
  };
  const setStatus = (id, status) => update((n) => {
    n.life.over[id] = { ...n.life.over[id] || {}, status };
  });
  const removed = [];
  lifeOpps(L).filter((o) => o.removed).forEach((o) => removed.push({ id: o.id, title: o.title, type: "Opportunity", base: o }));
  [...LIFE.planned, ...LIFE.events, ...L.events].forEach((e) => {
    if (lifeRemoved(L, e.id, e))
      removed.push({ id: e.id, title: e.title, type: "Calendar", base: e });
  });
  [...LIFE.goals, ...L.goals].forEach((g) => {
    if (lifeRemoved(L, g.id, g))
      removed.push({ id: g.id, title: g.title, type: "Goal", base: g });
  });
  const [ev, setEv] = useState({ title: "", date: "" });
  const [opp, setOpp] = useState({ title: "", url: "", date: "", note: "" });
  const [goal, setGoal] = useState("");
  return React.createElement(React.Fragment, null, React.createElement("h1", null, "Life plan"), React.createElement("p", {
    className: "sub"
  }, "Your exams, applications, goals and calendar. Saved in this browser."), React.createElement("div", {
    className: "card",
    style: { display: "flex", gap: 18, alignItems: "center", flexWrap: "wrap" }
  }, React.createElement("div", {
    style: { minWidth: 110, textAlign: "center" }
  }, React.createElement("div", {
    className: "big",
    style: { fontSize: 52, color: "var(--accent)" }
  }, up ? n === 0 ? "Today" : n : "–"), n ? React.createElement("div", {
    className: "muted"
  }, n === 1 ? "day to go" : "days to go") : null), React.createElement("div", null, up ? React.createElement(React.Fragment, null, React.createElement("b", {
    style: { fontSize: 18 }
  }, up.title), React.createElement("div", {
    className: "muted"
  }, fmtLong(up.date), up.note ? " · " + up.note : "")) : "Nothing coming up. Add your next date below.")), React.createElement("div", {
    className: "grid2"
  }, React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "row",
    style: { justifyContent: "space-between" }
  }, React.createElement("h2", {
    style: { margin: 0 }
  }, parseYmd(view + "-01").toLocaleDateString(undefined, { month: "long", year: "numeric" })), React.createElement("div", {
    className: "row"
  }, React.createElement("button", {
    onClick: () => shiftMonth(-1)
  }, "‹"), React.createElement("button", {
    onClick: () => update((n) => {
      n.life.view = t.slice(0, 7);
      n.life.day = t;
    })
  }, "Today"), React.createElement("button", {
    onClick: () => shiftMonth(1)
  }, "›"))), React.createElement("div", {
    className: "lp-grid",
    style: { marginTop: 12 }
  }, ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => React.createElement("div", {
    key: d,
    className: "muted",
    style: { textAlign: "center", fontSize: 12 }
  }, d)), cells), React.createElement("p", {
    className: "muted",
    style: { marginTop: 8 }
  }, "Exams are shaded. Applications you are not sure about show as tags."), React.createElement("h3", {
    style: { marginTop: 14 }
  }, fmtLong(day)), dayList.map((x, i) => React.createElement("div", {
    className: "item",
    key: i
  }, React.createElement("span", {
    style: { flex: 1 }
  }, React.createElement("b", null, x.title), x.note ? React.createElement("div", {
    className: "muted"
  }, x.note) : null), x.removable && React.createElement("button", {
    className: "danger",
    "aria-label": "Remove",
    onClick: () => removeItem(x.id)
  }, "×"))), React.createElement("form", {
    className: "formline",
    style: { marginTop: 10 },
    onSubmit: (e) => {
      e.preventDefault();
      if (!ev.title.trim())
        return;
      update((n) => {
        n.life.events.push({ id: uid(), title: ev.title.trim(), date: ev.date || day });
      });
      setEv({ title: "", date: "" });
    }
  }, React.createElement("input", {
    value: ev.title,
    onChange: (e) => setEv({ ...ev, title: e.target.value }),
    placeholder: "Add something to a day"
  }), React.createElement("input", {
    type: "date",
    value: ev.date,
    onChange: (e) => setEv({ ...ev, date: e.target.value })
  }), React.createElement("button", {
    className: "primary"
  }, "Add"))), React.createElement("div", {
    className: "card"
  }, React.createElement("h2", null, "Things to join and applications"), React.createElement("p", {
    className: "muted"
  }, "Open a section. Pick a status from the menu."), LIFE_GROUPS.map(([g, label]) => {
    const list = opps.filter((o) => lifeGroup(o) === g).sort((a, b) => lifeWhen(a).localeCompare(lifeWhen(b)));
    if (!list.length)
      return null;
    return React.createElement("details", {
      className: "lp-sec",
      key: g,
      open: g === 1
    }, React.createElement("summary", null, label, " (", list.length, ")"), list.map((o) => React.createElement("div", {
      className: "item",
      key: o.id
    }, React.createElement("span", {
      style: { flex: 1, minWidth: 0 }
    }, React.createElement("b", null, o.url ? React.createElement("a", {
      href: o.url,
      target: "_blank",
      rel: "noopener"
    }, o.title) : o.title), React.createElement("div", {
      className: "muted"
    }, o.note || "", o.from ? " · " + lifeRange(o.from, o.to || o.from) : "")), React.createElement("select", {
      style: { width: "auto" },
      value: o.status,
      "aria-label": "Status of " + o.title,
      onChange: (e) => setStatus(o.id, Number(e.target.value))
    }, LIFE_STATUS.map((x, i) => React.createElement("option", {
      key: i,
      value: i
    }, x))), React.createElement("button", {
      className: "danger",
      "aria-label": "Remove",
      onClick: () => removeItem(o.id)
    }, "×"))));
  }), React.createElement("form", {
    className: "formline",
    style: { marginTop: 10, flexWrap: "wrap" },
    onSubmit: (e) => {
      e.preventDefault();
      if (!opp.title.trim())
        return;
      const d = opp.date || null;
      update((n) => {
        n.life.extra.push({ id: uid(), title: opp.title.trim(), url: opp.url || undefined, note: opp.note, from: d, to: d, status: 4, pri: 2, kind: "found" });
      });
      setOpp({ title: "", url: "", date: "", note: "" });
    }
  }, React.createElement("input", {
    value: opp.title,
    onChange: (e) => setOpp({ ...opp, title: e.target.value }),
    placeholder: "Add an opportunity"
  }), React.createElement("input", {
    value: opp.url,
    onChange: (e) => setOpp({ ...opp, url: e.target.value }),
    placeholder: "Link (optional)"
  }), React.createElement("input", {
    type: "date",
    value: opp.date,
    onChange: (e) => setOpp({ ...opp, date: e.target.value })
  }), React.createElement("input", {
    value: opp.note,
    onChange: (e) => setOpp({ ...opp, note: e.target.value }),
    placeholder: "Note (optional)"
  }), React.createElement("button", {
    className: "primary"
  }, "Add")))), React.createElement("div", {
    className: "grid2"
  }, React.createElement("div", {
    className: "card"
  }, React.createElement("h2", null, "Stuff I want to do"), [...LIFE.goals, ...L.goals].filter((g) => !lifeRemoved(L, g.id, g)).map((g) => {
    const done = !!(L.over[g.id] && L.over[g.id].done);
    return React.createElement("div", {
      className: "item",
      key: g.id
    }, React.createElement("input", {
      type: "checkbox",
      checked: done,
      onChange: () => update((n) => {
        const v = n.life.over[g.id] || {};
        n.life.over[g.id] = { ...v, done: !v.done };
      })
    }), React.createElement("span", {
      style: { flex: 1 },
      className: done ? "done" : ""
    }, React.createElement("b", null, g.title), g.note ? React.createElement("div", {
      className: "muted"
    }, g.note) : null), React.createElement("button", {
      className: "danger",
      "aria-label": "Remove",
      onClick: () => removeItem(g.id)
    }, "×"));
  }), React.createElement("form", {
    className: "formline",
    style: { marginTop: 10 },
    onSubmit: (e) => {
      e.preventDefault();
      if (!goal.trim())
        return;
      update((n) => {
        n.life.goals.push({ id: uid(), title: goal.trim(), note: "" });
      });
      setGoal("");
    }
  }, React.createElement("input", {
    value: goal,
    onChange: (e) => setGoal(e.target.value),
    placeholder: "Something new you want to do"
  }), React.createElement("button", {
    className: "primary"
  }, "Add goal"))), React.createElement("div", {
    className: "card"
  }, React.createElement("h2", null, "Removed"), React.createElement("p", {
    className: "muted"
  }, "Removed items stay here for two months, then you can put them back."), removed.map((r) => {
    const at = lifeRemovedAt(L, r.id, r.base);
    const lock = lockDate(at);
    return React.createElement("div", {
      className: "item",
      key: r.id + r.type
    }, React.createElement("span", {
      style: { flex: 1 }
    }, React.createElement("b", null, r.title), React.createElement("div", {
      className: "muted"
    }, r.type)), t >= lock || r.type === "Goal" ? React.createElement("button", {
      onClick: () => restoreItem(r.id, r.base)
    }, "Put back") : React.createElement("span", {
      className: "muted"
    }, "Can be put back on ", fmtLong(lock)));
  }), !removed.length && React.createElement("p", {
    className: "empty"
  }, "Nothing removed."))));
}
function DrawPad({ saved, onSave }) {
  const ref = React.useRef(null);
  const drawing = React.useRef(false), last = React.useRef(null);
  const [pen, setPen] = useState(PENS[0]);
  useEffect(() => {
    if (!saved)
      return;
    const c = ref.current, img = new Image;
    img.onload = () => c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    img.src = saved;
  }, []);
  const pos = (e) => {
    const r = ref.current.getBoundingClientRect();
    return [(e.clientX - r.left) * ref.current.width / r.width, (e.clientY - r.top) * ref.current.height / r.height];
  };
  const down = (e) => {
    drawing.current = true;
    last.current = pos(e);
    ref.current.setPointerCapture(e.pointerId);
  };
  const move = (e) => {
    if (!drawing.current)
      return;
    const ctx = ref.current.getContext("2d"), p = pos(e);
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
    if (!drawing.current)
      return;
    drawing.current = false;
    onSave(ref.current.toDataURL());
  };
  const clear = () => {
    const c = ref.current;
    c.getContext("2d").clearRect(0, 0, c.width, c.height);
    onSave("");
  };
  return React.createElement("div", null, React.createElement("div", {
    className: "pill-row",
    style: { marginBottom: 8 }
  }, PENS.map((c) => React.createElement("button", {
    key: c,
    "aria-label": "Pen colour " + c,
    onClick: () => setPen(c),
    style: { background: c, width: 28, height: 28, borderRadius: 14, border: pen === c ? "3px solid var(--accent)" : "1px solid var(--line)" }
  })), React.createElement("button", {
    onClick: clear
  }, "Clear")), React.createElement("canvas", {
    ref,
    width: 800,
    height: 300,
    className: "pad",
    onPointerDown: down,
    onPointerMove: move,
    onPointerUp: up,
    onPointerLeave: up
  }));
}
function VisionPage({ s, update }) {
  const [title, setTitle] = useState("");
  const [img, setImg] = useState("");
  const addPic = (e) => {
    const f = e.target.files[0];
    if (!f)
      return;
    if (f.size > 400000) {
      alert("Please pick a picture under 400 KB so it saves in this browser.");
      return;
    }
    const r = new FileReader;
    r.onload = () => setImg(r.result);
    r.readAsDataURL(f);
  };
  return React.createElement(React.Fragment, null, React.createElement("h1", null, "Vision board"), React.createElement("p", {
    className: "sub"
  }, "Goals, places and things you want. Tick them off as they happen."), React.createElement("div", {
    className: "card"
  }, React.createElement("form", {
    className: "formline",
    onSubmit: (e) => {
      e.preventDefault();
      if (!title.trim())
        return;
      update((n) => {
        n.vision.push({ id: uid(), title: title.trim(), img, done: false });
      });
      setTitle("");
      setImg("");
    }
  }, React.createElement("input", {
    value: title,
    onChange: (e) => setTitle(e.target.value),
    placeholder: "A dream, place or goal"
  }), React.createElement("input", {
    type: "file",
    accept: "image/*",
    onChange: addPic
  }), React.createElement("button", {
    className: "primary"
  }, "Add to board"))), React.createElement("div", {
    className: "vgrid"
  }, s.vision.map((v) => React.createElement("div", {
    className: "card vcard",
    key: v.id
  }, v.img ? React.createElement("img", {
    src: v.img,
    alt: ""
  }) : React.createElement("div", {
    className: "vblank"
  }), React.createElement("div", {
    className: "row",
    style: { justifyContent: "space-between", marginTop: 8 }
  }, React.createElement("label", {
    className: "row"
  }, React.createElement("input", {
    type: "checkbox",
    checked: v.done,
    onChange: () => update((n) => {
      const x = n.vision.find((q) => q.id === v.id);
      x.done = !x.done;
    })
  }), React.createElement("span", {
    className: v.done ? "done" : ""
  }, React.createElement("b", null, v.title))), React.createElement("button", {
    className: "danger",
    "aria-label": "Remove",
    onClick: () => update((n) => {
      n.vision = n.vision.filter((q) => q.id !== v.id);
    })
  }, "×"))))), !s.vision.length && React.createElement("p", {
    className: "empty"
  }, "Nothing on the board yet."));
}
function LibraryPage({ s, update }) {
  const [title, setTitle] = useState("");
  const [total, setTotal] = useState("");
  const open = s.books.filter((b) => b.status !== "done");
  const closed = s.books.filter((b) => b.status === "done");
  const bar = (b) => Math.min(100, Math.round((b.read || 0) / Math.max(1, b.total) * 100));
  const card = (b) => React.createElement("div", {
    className: "card",
    key: b.id
  }, React.createElement("div", {
    className: "row",
    style: { justifyContent: "space-between" }
  }, React.createElement("b", null, b.title), React.createElement("button", {
    className: "danger",
    "aria-label": "Remove book",
    onClick: () => update((n) => {
      n.books = n.books.filter((x) => x.id !== b.id);
    })
  }, "×")), React.createElement("p", {
    className: "muted"
  }, b.read || 0, " of ", b.total, " pages · ", bar(b), "%"), React.createElement("div", {
    className: "bar"
  }, React.createElement("i", {
    style: { width: bar(b) + "%" }
  })), b.status === "done" ? React.createElement("p", {
    style: { margin: "8px 0 0" }
  }, "Finished. Well done.") : React.createElement("div", {
    className: "pill-row",
    style: { marginTop: 8 }
  }, React.createElement("button", {
    onClick: () => update((n) => {
      const x = n.books.find((q) => q.id === b.id);
      x.read = Math.min(x.total, (x.read || 0) + 10);
    })
  }, "Read 10 pages"), React.createElement("button", {
    className: "primary",
    onClick: () => update((n) => {
      const x = n.books.find((q) => q.id === b.id);
      x.read = x.total;
      x.status = "done";
    })
  }, "Close the book")));
  return React.createElement(React.Fragment, null, React.createElement("h1", null, "Library"), React.createElement("p", {
    className: "sub"
  }, "What you are reading, how far you have got, and what you have finished."), React.createElement("div", {
    className: "card"
  }, React.createElement("form", {
    className: "formline",
    onSubmit: (e) => {
      e.preventDefault();
      const t = Number(total);
      if (!title.trim() || !(t > 0))
        return;
      update((n) => {
        n.books.push({ id: uid(), title: title.trim(), total: t, read: 0, status: "reading" });
      });
      setTitle("");
      setTotal("");
    }
  }, React.createElement("input", {
    value: title,
    onChange: (e) => setTitle(e.target.value),
    placeholder: "Book title"
  }), React.createElement("input", {
    type: "number",
    min: "1",
    value: total,
    onChange: (e) => setTotal(e.target.value),
    placeholder: "Pages"
  }), React.createElement("button", {
    className: "primary"
  }, "Add book"))), React.createElement("div", {
    className: "grid2"
  }, open.map(card)), closed.length > 0 && React.createElement(React.Fragment, null, React.createElement("h2", null, "Finished"), React.createElement("div", {
    className: "grid2"
  }, closed.map(card))), !s.books.length && React.createElement("p", {
    className: "empty"
  }, "No books yet."));
}
function TemplatesPage({ update }) {
  return React.createElement(React.Fragment, null, React.createElement("h1", null, "Templates"), React.createElement("p", {
    className: "sub"
  }, "Start a page from a template. It opens as a note you can change."), React.createElement("div", {
    className: "grid3"
  }, TEMPLATES.map(([name, body]) => React.createElement("div", {
    className: "card",
    key: name
  }, React.createElement("h3", {
    style: { margin: "0 0 8px" }
  }, name), React.createElement("button", {
    className: "primary",
    onClick: () => {
      const id = uid();
      update((n) => {
        n.notes.push({ id, title: name, body, updated: Date.now() });
        n.openNote = id;
      });
      location.hash = "#notes";
    }
  }, "Start this page")))));
}
function SettingsPage({ s, update, setS }) {
  const exportData = () => {
    const blob = new Blob([JSON.stringify(s, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "dayfold-backup-" + today() + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const importData = (e) => {
    const file = e.target.files[0];
    if (!file)
      return;
    file.text().then((text) => {
      try {
        const data = JSON.parse(text);
        if (typeof data !== "object" || data === null)
          throw new Error("bad");
        setS({ ...defaults(), ...data, life: data.life || lifeDefaults() });
      } catch (err) {
        alert("That file is not a Dayfold backup.");
      }
      e.target.value = "";
    });
  };
  return React.createElement(React.Fragment, null, React.createElement("h1", null, "Settings"), React.createElement("p", {
    className: "sub"
  }, "Look and your data."), React.createElement("div", {
    className: "card"
  }, React.createElement("h2", null, "Look"), React.createElement("div", {
    className: "pill-row"
  }, THEMES.map(([k, l]) => React.createElement("button", {
    key: k,
    className: s.theme === k ? "primary" : "",
    onClick: () => update((n) => {
      n.theme = k;
    })
  }, l)))), React.createElement("div", {
    className: "card"
  }, React.createElement("h2", null, "Starter examples"), React.createElement("p", {
    className: "muted"
  }, "Adds a few sample habits, tasks, a note and a book so you can see how each page works. You can delete them any time."), React.createElement("button", {
    className: "primary",
    onClick: () => update((n) => {
      const h1 = uid(), h2 = uid(), t = today();
      n.habits.push({ id: h1, name: "Drink water" }, { id: h2, name: "Take a walk" });
      n.habitLog[addDays(t, -1)] = { [h1]: true, [h2]: true };
      n.habitLog[addDays(t, -2)] = { [h1]: true };
      n.events.push({ id: uid(), date: t, start: "15:00", end: null, title: "Coffee with a friend", kind: "event", done: false }, { id: uid(), date: t, start: null, end: null, title: "Reply to an email", kind: "task", done: false });
      n.notes.push({ id: uid(), title: "My first note", body: "Write anything here. This note saves as you type.", updated: Date.now() });
      n.books.push({ id: uid(), title: "A book I want to read", total: 200, read: 40, status: "reading" });
    })
  }, "Add starter examples")), React.createElement("div", {
    className: "card"
  }, React.createElement("h2", null, "Your data"), React.createElement("p", {
    className: "muted"
  }, "Everything is stored in this browser only. Export a backup to keep a copy or move to another device."), React.createElement("div", {
    className: "pill-row"
  }, React.createElement("button", {
    className: "primary",
    onClick: exportData
  }, "Export backup"), React.createElement("label", {
    className: "fileBtn"
  }, React.createElement("input", {
    type: "file",
    accept: "application/json",
    onChange: importData,
    hidden: true
  }), "Import backup"), React.createElement("button", {
    className: "danger",
    onClick: () => {
      if (confirm("Erase everything saved in this browser? This cannot be undone."))
        setS(defaults());
    }
  }, "Erase everything"))));
}
const PAGES = [
  ["today", "Today", TodayPage],
  ["calendar", "Calendar", CalendarPage],
  ["focus", "Focus flight", FocusPage],
  ["life", "Life plan", LifePage],
  ["journal", "Journal", JournalPage],
  ["notes", "Notes", NotesPage],
  ["templates", "Templates", TemplatesPage],
  ["vision", "Vision board", VisionPage],
  ["library", "Library", LibraryPage],
  ["goals", "Goals", GoalsPage],
  ["habits", "Habits", HabitsPage],
  ["money", "Money", MoneyPage],
  ["health", "Health", HealthPage],
  ["review", "Review", ReviewPage],
  ["settings", "Settings", SettingsPage]
];
function App() {
  const [s, setS] = useState(loadState);
  const [hash, setHash] = useState(location.hash || "#today");
  const [selected, setSelected] = useState(today());
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(s));
    document.body.className = "theme-" + s.theme;
  }, [s]);
  useEffect(() => {
    const BASE = new Set([
      ...LIFE.apps.map((a) => a[0]),
      ...LIFE.wishes.map((w) => w[0]),
      ...LIFE.found.map((f) => f.id),
      ...LIFE.planned.map((p) => p.id),
      ...LIFE.events.map((e) => e.id),
      ...LIFE.goals.map((g) => g.id)
    ]);
    fetch("life-docs.json", { cache: "no-store" }).then((r) => r.ok ? r.json() : null).then((docs) => {
      if (!docs || !Array.isArray(docs.items))
        return;
      update((n) => {
        n.life.syncedAt = docs.syncedAt || null;
        docs.items.forEach((d) => {
          const data = d.data || {};
          const over = { ...n.life.over[d.id] || {}, ...data };
          if (data.removed && !data.removedAt)
            over.removedAt = (d.updatedAt || "").slice(0, 10) || today();
          n.life.over[d.id] = over;
          if (data.kind === "found" && !BASE.has(d.id) && !n.life.extra.some((x) => x.id === d.id)) {
            n.life.extra.push({ id: d.id, title: data.title || "Untitled", url: data.url, note: data.note || "", pri: data.pri ?? 2, from: data.from, to: data.to || data.from, due: data.due, status: 4 });
          }
        });
      });
    }).catch(() => {});
  }, []);
  useEffect(() => {
    const f = () => setHash(location.hash || "#today");
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);
  const update = (fn) => setS((prev) => {
    const next = JSON.parse(JSON.stringify(prev));
    fn(next);
    return next;
  });
  useEffect(() => {
    const tick = setInterval(() => setS((prev) => {
      const f = prev.flight;
      if (!f || f.paused || f.endsAt > Date.now())
        return prev;
      const next = JSON.parse(JSON.stringify(prev));
      landFlight(next);
      return next;
    }), 1000);
    return () => clearInterval(tick);
  }, []);
  const page = PAGES.find((p) => p[0] === hash.slice(1)) || PAGES[0];
  const Page = page[2];
  return React.createElement("div", {
    className: "app"
  }, React.createElement("aside", null, React.createElement("div", {
    className: "brand"
  }, "Dayfold"), React.createElement("nav", null, PAGES.map(([k, l]) => React.createElement("a", {
    key: k,
    href: "#" + k,
    className: k === page[0] ? "on" : ""
  }, l))), React.createElement("div", {
    className: "side-foot"
  }, "Today is ", fmtLong(today()))), React.createElement("main", null, page[0] !== "today" && React.createElement(Scene, {
    theme: s.theme,
    small: true
  }), React.createElement(Page, {
    s,
    update,
    selected,
    setSelected,
    setS
  })));
}
if (window.pdfjsLib) {
  const workerText = document.getElementById("pdfworker").textContent;
  window.pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([workerText], { type: "text/javascript" }));
}
ReactDOM.createRoot(document.getElementById("root")).render(React.createElement(App, null));
