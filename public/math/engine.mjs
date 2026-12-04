export const TYPES = [
  "quantity",
  "group-part",
  "infer-groups",
  "unit-quantity",
  "remaining",
  "whole-from-part",
  "classify",
  "mixed-picture",
  "mixed-improper",
  "improper-mixed",
  "natural-improper",
  "compare",
  "number-line",
  "inequality",
];
export const LABELS = [
  "분수만큼 구하기",
  "묶음 그림을 분수로",
  "묶음 수 알아내기",
  "한 묶음의 양",
  "남은 양 구하기",
  "전체 양 구하기",
  "분수 구별",
  "그림을 대분수로",
  "대분수를 가분수로",
  "가분수를 대분수로",
  "자연수를 가분수로",
  "같은 분모 크기 비교",
  "수직선 읽기",
  "조건에 맞는 분자",
];
export const fresh = () => ({ version: 1, sessions: [], stats: {}, seen: {} });
export const koreaDay = (now = new Date()) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
const fraction = (n, d) => ({ fraction: [n, d] });
const mixed = (w, n, d) => ({ mixed: [w, n, d] });
const field = (key, label, value) => ({ key, label, value });
export function question(type, serial, format = "answer") {
  const d = 3 + (serial % 6),
    n = 1 + ((Math.floor(serial / 6) + 1) % (d - 1)),
    u = 4 + ((serial + 2) % 6),
    w = 1 + (Math.floor(serial / 3) % 3),
    total = d * u,
    im = w * d + n;
  const contexts = [
    ["구슬", "개"],
    ["색연필", "자루"],
    ["리본", "cm"],
    ["독서 시간", "분"],
  ];
  const [item, unit] = contexts[serial % 4];
  const q = {
    type,
    serial,
    id: `${type}:${serial}`,
    format,
    fields: [],
    prompt: [],
    steps: [],
    explain: "",
    model: null,
  };
  const f = (k, l, v) => {
    q.fields.push(field(k, l, v));
    return { input: k };
  };
  const answer = (values) => {
    q.answer = values;
  };
  switch (type) {
    case "quantity":
    case "unit-quantity":
    case "remaining": {
      const a = type === "unit-quantity" ? 1 : n;
      const part = u * a,
        result = type === "remaining" ? total - part : part;
      q.params = { total, n: a, d, u, part, result, unit };
      q.prompt =
        format === "written" && type === "quantity"
          ? [
              `${item} ${total}${unit}, 똑같이 ${d}묶음으로 나누었어요. 이 중 ${a}묶음은 몇 ${unit}일까요?`,
            ]
          : [
              `${item} ${total}${unit}의 `,
              fraction(a, d),
              type === "remaining"
                ? `만큼 사용했어요. 남은 양은 몇 ${unit}일까요?`
                : `만큼은 몇 ${unit}일까요?`,
            ];
      q.explain =
        `${total}을 똑같이 ${d}묶음으로 나누면 한 묶음은 ${u}${unit}예요. ${a}묶음은 ${u} × ${a} = ${part}${unit}예요.` +
        (type === "remaining"
          ? ` 전체에서 사용한 양을 빼면 ${total} − ${part} = ${result}${unit}예요.`
          : "");
      if (format === "written") {
        q.steps = [
          [
            f("whole", "전체 양", total),
            "의 ",
            {
              fraction: [
                f("num", "고른 묶음 수", a),
                f("den", "전체 묶음 수", d),
              ],
            },
            "만큼을 구해요.",
          ],
          [
            "한 묶음은 ",
            f("group", "한 묶음의 양", u),
            `${unit}, ${a}묶음은 `,
            f("part", "고른 묶음의 양", part),
            `${unit}예요.`,
          ],
        ];
        if (type === "remaining")
          q.steps.push([
            "남은 양은 ",
            f("result", "남은 양", result),
            `${unit}예요.`,
          ]);
      } else q.steps = [[f("result", "답", result), unit]];
      answer([result]);
      break;
    }
    case "group-part":
    case "infer-groups": {
      q.prompt =
        type === "group-part"
          ? [
              "같은 수씩 묶은 그림이에요. 색칠한 묶음은 전체의 몇 분의 몇인가요?",
            ]
          : [
              `구슬 ${total}개를 ${u}개씩 묶었어요. ${n * u}개는 전체의 몇 분의 몇인가요? 묶음 수로 나타내세요.`,
            ];
      if (type === "group-part") q.model = { kind: "groups", d, n, u };
      q.explain = `전체는 ${total} ÷ ${u} = ${d}묶음, 고른 부분은 ${n * u} ÷ ${u} = ${n}묶음이에요. 분모는 ${d}, 분자는 ${n}이에요.`;
      if (format === "written")
        q.steps.push([
          "전체 ",
          f("groups", "전체 묶음 수", d),
          "묶음 중 ",
          f("chosen", "고른 묶음 수", n),
          "묶음이에요.",
        ]);
      q.steps.push([{ fraction: [f("num", "분자", n), f("den", "분모", d)] }]);
      answer([n, d]);
      break;
    }
    case "whole-from-part":
      q.prompt = [
        "어떤 수의 ",
        fraction(n, d),
        `이 ${u * n}이에요. 어떤 수는 얼마인가요?`,
      ];
      q.explain = `${n}묶음이 ${u * n}이므로 한 묶음은 ${u * n} ÷ ${n} = ${u}예요. 전체 ${d}묶음은 ${u} × ${d} = ${total}이에요.`;
      if (format === "written")
        q.steps.push(["한 묶음은 ", f("group", "한 묶음의 양", u), "이에요."]);
      q.steps.push(["전체는 ", f("result", "전체 양", total), "이에요."]);
      answer([total]);
      break;
    case "classify": {
      const num = serial % 3 === 0 ? n : serial % 3 === 1 ? d : im;
      const proper = num < d;
      q.prompt = [fraction(num, d), "는 어떤 분수인가요?"];
      q.explain = `분자 ${num}이 분모 ${d}보다 ${proper ? "작으므로 진분수" : "크거나 같으므로 가분수"}예요. 분자와 분모가 같아도 가분수예요.`;
      if (format === "written") {
        q.prompt.push(" 진분수이면 1, 가분수이면 2를 써요.");
        q.steps = [
          [f("num", "분자", num), "와 ", f("den", "분모", d), "를 비교해요."],
          [
            "분수의 종류 번호는 ",
            f("result", "종류 번호", proper ? 1 : 2),
            "예요.",
          ],
        ];
      } else {
        q.options = ["진분수", "가분수", "대분수"];
        q.steps = [[f("choice", "분수 종류", proper ? 0 : 1)]];
      }
      answer([proper ? "진분수" : "가분수"]);
      break;
    }
    case "mixed-picture":
    case "improper-mixed": {
      q.prompt =
        type === "mixed-picture"
          ? [
              "색칠한 양을 대분수로 나타내세요. 막대 하나가 1이에요. 막대의 등분 수를 분모로 써요.",
            ]
          : [fraction(im, d), "를 분모를 그대로 두고 대분수로 나타내세요."];
      if (type === "mixed-picture") q.model = { kind: "bars", d, n, w };
      q.explain = `${d}조각이 모이면 1이에요. ${im} ÷ ${d} = ${w}, 나머지 ${n}이므로 자연수 부분은 ${w}, 분자는 ${n}, 분모는 ${d}예요.`;
      if (format === "written")
        q.steps.push([
          "1을 만드는 조각은 ",
          f("unit", "1의 조각 수", d),
          "개예요.",
        ]);
      q.steps.push([
        {
          mixed: [
            f("whole", "자연수 부분", w),
            f("num", "분자", n),
            f("den", "분모", d),
          ],
        },
      ]);
      answer([w, n, d]);
      break;
    }
    case "mixed-improper":
    case "natural-improper": {
      const a = type === "natural-improper" ? 0 : n;
      const value = w * d + a;
      q.prompt = [
        type === "natural-improper" ? String(w) : mixed(w, a, d),
        `를 분모가 ${d}인 가분수로 나타내세요.`,
      ];
      q.explain =
        `1에는 ${d}분의 1이 ${d}개 있어요. ${w}에는 ${w * d}개` +
        (a ? `, 여기에 ${a}개를 더하면 ${value}개` : "") +
        `예요. 분자는 ${value}, 분모는 ${d}예요.`;
      if (format === "written")
        q.steps.push([
          "자연수 부분에 있는 조각은 ",
          f("pieces", "자연수 부분의 조각 수", w * d),
          "개예요.",
        ]);
      q.steps.push([
        { fraction: [f("num", "분자", value), f("den", "분모", d)] },
      ]);
      answer([value, d]);
      break;
    }
    case "compare": {
      const a = im,
        b = im + (serial % 2 ? 1 : -1);
      q.prompt = [
        serial % 3 ? fraction(a, d) : mixed(w, n, d),
        "와 ",
        fraction(b, d),
        "를 비교하세요.",
      ];
      q.options = ["<", "=", ">"];
      q.explain = `분모가 같으므로 분자를 비교해요. 왼쪽을 가분수로 쓰면 분자는 ${a}, 오른쪽 분자는 ${b}예요. 따라서 ${a} ${a < b ? "<" : ">"} ${b}예요.`;
      if (format === "written") {
        delete q.options;
        q.steps.push(
          [
            "가분수로 쓴 왼쪽 분자는 ",
            f("left", "왼쪽 분자", a),
            ", 오른쪽 분자는 ",
            f("right", "오른쪽 분자", b),
            "예요.",
          ],
          [
            "왼쪽이 작으면 1, 같으면 2, 크면 3: ",
            f("relation", "비교 결과 번호", a < b ? 1 : 3),
          ],
        );
      } else q.steps.push([f("choice", "비교 기호", a < b ? 0 : 2)]);
      answer([a < b ? "<" : ">"]);
      break;
    }
    case "number-line":
      q.prompt = [
        "0과 1 사이를 똑같이 나누었어요. ●가 나타내는 수를 한 칸을 단위분수로 삼아 가분수로 쓰세요.",
      ];
      q.model = { kind: "line", d, im, w };
      q.explain = `0에서 1까지 ${d}칸이므로 한 칸은 ${d}분의 1이에요. 0에서 ●까지 ${im}칸이므로 분자는 ${im}, 분모는 ${d}예요.`;
      if (format === "written")
        q.steps.push([
          "0과 1 사이는 ",
          f("interval", "한 단위의 칸 수", d),
          "칸이에요.",
        ]);
      q.steps.push([{ fraction: [f("num", "분자", im), f("den", "분모", d)] }]);
      answer([im, d]);
      break;
    case "inequality": {
      const limit = n + 1;
      q.prompt = [
        "분모가 ",
        String(d),
        "인 진분수가 ",
        fraction(limit, d),
        "보다 작아요. 가능한 분자 중 가장 큰 자연수는 무엇인가요?",
      ];
      q.explain = `분모가 같으므로 분자는 ${limit}보다 작아야 해요. ${limit}보다 작은 자연수 중 가장 큰 수는 ${limit - 1}이에요.`;
      if (format === "written")
        q.steps.push([
          "비교하는 분수의 분자는 ",
          f("bound", "비교 기준 분자", limit),
          "예요.",
        ]);
      q.steps.push([
        "가장 큰 분자는 ",
        f("result", "가장 큰 분자", limit - 1),
        "예요.",
      ]);
      answer([limit - 1]);
      break;
    }
    default:
      throw Error("unknown type");
  }
  return q;
}
export function begin(state, day = koreaDay()) {
  const active = state.sessions.at(-1);
  if (
    active &&
    (!active.completed || active.completed === day || active.day === day)
  )
    return active;
  const round = state.sessions.length + 1;
  const stat = (t) => state.stats[t] || { misses: 0, pending: false, since: 0 };
  const pending = TYPES.filter((t) => stat(t).pending).sort(
    (a, b) =>
      stat(a).since - stat(b).since || TYPES.indexOf(a) - TYPES.indexOf(b),
  );
  const focus = round >= 3 ? pending.filter((t) => stat(t).misses >= 2) : [];
  const special = focus.length >= 10;
  let selected = special
    ? [...focus]
        .sort(
          (a, b) =>
            stat(b).misses - stat(a).misses ||
            stat(a).since - stat(b).since ||
            TYPES.indexOf(a) - TYPES.indexOf(b),
        )
        .slice(0, 10)
    : pending.slice(0, 10);
  if (!special && focus.length) {
    let i = 0;
    while (
      selected.filter((t) => focus.includes(t)).length < 3 &&
      selected.length < 10
    )
      selected.push(focus[i++ % focus.length]);
  }
  const lastRound = new Map();
  for (const previous of state.sessions) {
    for (const q of previous.questions || [])
      lastRound.set(q.type, previous.round);
  }
  const coverage = (t) => lastRound.get(t) || 0;
  while (selected.length < 10) {
    const candidates = [...TYPES].sort(
      (a, b) =>
        selected.filter((x) => x === a).length -
          selected.filter((x) => x === b).length ||
        coverage(a) - coverage(b) ||
        TYPES.indexOf(a) - TYPES.indexOf(b),
    );
    selected.push(candidates[0]);
  }
  const written = special ? [] : [0, 5];
  const session = {
    round,
    day,
    completed: null,
    special,
    index: 0,
    required: [...pending],
    focus: [...focus],
    questions: [],
    drafts: {},
    results: {},
  };
  for (let i = 0; i < 10; i++) {
    const type = selected[i];
    const serial = state.seen[type] || 0;
    session.questions.push(
      question(type, serial, written.includes(i) ? "written" : "answer"),
    );
    state.seen[type] = serial + 1;
  }
  state.sessions.push(session);
  return session;
}
export function submit(state, id, values, day = koreaDay()) {
  const s = state.sessions.at(-1);
  if (s.results[id]) return s.results[id];
  const q = s.questions.find((q) => q.id === id);
  if (!q) throw Error("unknown question");
  const empty = q.fields.find(
    (f) => values[f.key] === undefined || String(values[f.key]).trim() === "",
  );
  if (empty) return { missing: empty.key };
  const valid = q.fields.every((f) => /^\d+$/.test(String(values[f.key])));
  if (!valid) return { invalid: true };
  const checks = Object.fromEntries(
    q.fields.map((f) => [f.key, Number(values[f.key]) === f.value]),
  );
  const ok = Object.values(checks).every(Boolean);
  const result = { ok, checks, values: { ...values } };
  s.results[id] = result;
  const st =
    state.stats[q.type] ||
    (state.stats[q.type] = { misses: 0, pending: false, since: s.round });
  if (!ok) {
    st.misses++;
    if (!st.pending) st.since = s.round;
    st.pending = true;
  }
  if (Object.keys(s.results).length === 10) {
    s.completed = day;
    for (const type of new Set(s.questions.map((q) => q.type))) {
      const all = s.questions
        .filter((q) => q.type === type)
        .every((q) => s.results[q.id].ok);
      if (all) state.stats[type].pending = false;
      else state.stats[type].since = s.round;
    }
  }
  return result;
}
export function feedback(q, result) {
  if (result.ok) return "잘했어요! 풀이도 함께 확인해 봐요.";
  if (q.params) {
    const p = q.params,
      v = result.values;
    if (Number(v.num) === p.d && Number(v.den) === p.n)
      return `똑같이 나눈 묶음 수 ${p.d}은 아래에, 고른 묶음 수 ${p.n}은 위에 써요.`;
    if (Number(v.part ?? v.result) === p.u && p.n > 1 && q.type !== "remaining")
      return `${p.u}${p.unit}은 한 묶음의 양이에요. 여기서는 ${p.n}묶음을 구해야 해요.`;
  }
  const { num, den } = result.values;
  const keys = Object.fromEntries(q.fields.map((f) => [f.key, f.value]));
  if (
    keys.num !== keys.den &&
    Number(num) === keys.den &&
    Number(den) === keys.num
  )
    return `분모 ${keys.den}은 분수선 아래에, 분자 ${keys.num}은 위에 써요.`;
  if (q.options && result.values.choice !== undefined)
    return `고른 보기는 ‘${q.options[Number(result.values.choice)]}’예요. ${q.type === "classify" ? "분자와 분모 중 어느 쪽이 큰지 살펴봐요." : "분모를 확인하고 양쪽의 분자를 비교해 봐요."}`;
  return "다시 볼 칸을 표시했어요. 첫 단계부터 함께 확인해 봐요.";
}
