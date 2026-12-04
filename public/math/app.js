import { fresh, koreaDay, begin, submit, feedback } from "./engine.mjs";
const KEY = "math4sooa.fractions.v1";
const app = document.querySelector("#app");
let state,
  entered = false;
const escape = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
function read() {
  const raw = localStorage.getItem(KEY);
  const parsed = raw ? JSON.parse(raw) : fresh();
  if (parsed.version !== 1 || !Array.isArray(parsed.sessions))
    throw Error(
      "기록 형식을 확인할 수 없어요. 기록을 지우지 말고 아빠에게 알려 주세요.",
    );
  return parsed;
}
function save() {
  localStorage.setItem(KEY, JSON.stringify(state));
}
function failure(e) {
  app.innerHTML = `<section class="card"><h2>학습 기록을 저장할 수 없어요.</h2><p>브라우저의 저장 공간 설정을 확인한 뒤 다시 열어 주세요. 기존 기록은 지우지 않았어요.</p><p>${escape(e.message)}</p></section>`;
}
function token(t, q, values = {}, result = null, plain = false) {
  if (typeof t !== "object") return escape(t);
  if (t.fraction)
    return `<span class="frac"><span class="top">${token(t.fraction[0], q, values, result, plain)}</span><span class="bottom">${token(t.fraction[1], q, values, result, plain)}</span></span>`;
  if (t.mixed)
    return `<span class="mixed"><span class="whole">${token(t.mixed[0], q, values, result, plain)}</span>${token({ fraction: t.mixed.slice(1) }, q, values, result, plain)}</span>`;
  if (t.input) {
    const f = q.fields.find((f) => f.key === t.input);
    if (plain)
      return escape(
        q.options && f.key === "choice" ? q.options[f.value] : f.value,
      );
    if (t.input === "choice" && q.options)
      return `<span class="choices" role="group" aria-label="${f.label}">${q.options.map((s, i) => `<button type="button" class="choice ${String(values.choice) === String(i) ? "selected" : ""}" data-choice="${i}" aria-pressed="${String(values.choice) === String(i)}" ${result ? "disabled" : ""}>${escape(s)}</button>`).join("")}</span>`;
    return `<input type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="4" data-key="${f.key}" aria-label="${f.label}" value="${escape(values[f.key] ?? "")}" class="${result ? (result.checks[f.key] ? "correct" : "incorrect") : ""}" ${result ? "readonly" : ""}>`;
  }
  return "";
}
function model(m) {
  if (!m) return "";
  if (m.kind === "groups")
    return `<div class="groups">${Array.from({ length: m.d }, (_, i) => `<div class="group ${i < m.n ? "chosen" : ""}">${'<i class="dot"></i>'.repeat(m.u)}</div>`).join("")}</div>`;
  if (m.kind === "bars")
    return Array.from(
      { length: m.w + 1 },
      (_, i) =>
        `<div class="bar">${Array.from({ length: m.d }, (_, j) => `<i class="${i < m.w || j < m.n ? "filled" : ""}"></i>`).join("")}</div>`,
    ).join("");
  if (m.kind === "line") {
    const count = (m.w + 1) * m.d;
    return `<svg viewBox="0 0 600 95" role="img" aria-label="0부터 ${m.w + 1}까지 각 단위를 ${m.d}등분한 수직선"><line x1="20" y1="40" x2="580" y2="40" stroke="#315e4b" stroke-width="2"/>${Array.from(
      { length: count + 1 },
      (_, i) => {
        const x = 20 + (560 * i) / count;
        return `<line x1="${x}" x2="${x}" y1="${i % m.d ? 33 : 25}" y2="48" stroke="#315e4b"/>${i % m.d ? "" : `<text x="${x}" y="74" text-anchor="middle" font-size="20">${i / m.d}</text>`}`;
      },
    ).join(
      "",
    )}<circle cx="${20 + (560 * m.im) / count}" cy="40" r="6" fill="#c77c49"/></svg>`;
  }
  return "";
}
function render() {
  const s = state.sessions.at(-1);
  if (!entered) {
    const pending = s && !s.completed;
    const done =
      s?.completed === koreaDay() || (s?.completed && s.day === koreaDay());
    app.innerHTML = `<section class="hero"><p class="eyebrow">초등 수학 · 3학년 2학기</p><h1>하루 10문제<br>분수 단원평가</h1><div class="hero-art" aria-hidden="true"><i></i><i></i><i></i></div><p class="muted">한 문제씩 차근차근 풀어요.<br>답을 확인하면 풀이를 함께 볼 수 있어요.</p><div class="card">${done ? `<h2>오늘은 10문제를 다 풀었어요.</h2><p>${Object.values(s.results).filter((r) => r.ok).length} / 10문제를 맞혔어요. 다음 학습일에 만나요!</p>` : `<p class="muted">${pending ? `${s.round}회차 · 풀던 문제부터 이어가요.` : "오늘도 분수와 조금 더 친해져 볼까요?"}</p><button class="primary" id="start">${pending ? "이어서 풀기" : "오늘의 10문제 시작"}</button>`}</div></section>`;
    document.querySelector("#start")?.addEventListener("click", () =>
      mutate(() => {
        begin(state);
        entered = true;
      }),
    );
    return;
  }
  const q = s.questions[s.index];
  if (s.index >= 10) {
    app.innerHTML = `<section class="card finish"><p class="eyebrow">${s.round}회차 완료</p><h1>오늘은 10문제를<br>다 풀었어요.</h1><div class="score">${Object.values(s.results).filter((r) => r.ok).length} / 10</div><p class="muted">차근차근 생각한 오늘, 수고했어요.<br>다음 학습일에 만나요!</p></section>`;
    return;
  }
  const r = s.results[q.id],
    v = r?.values || s.drafts[q.id] || {};
  app.innerHTML = `<div class="progress"><span>${s.round}회차 · ${q.format === "written" ? "숫자 빈칸 서술형" : "분수 생각하기"}</span><strong>${s.index + 1} / 10</strong></div><div class="track"><i style="width:${(s.index + 1) * 10}%"></i></div><section class="card"><h2>${q.prompt.map((t) => token(t, q)).join("")}</h2>${q.model ? `<div class="model">${model(q.model)}</div>` : ""}<div class="steps">${q.format === "written" ? '<p class="eyebrow">숫자를 넣어 풀이를 완성해요</p>' : ""}${q.steps.map((step) => `<div class="step">${step.map((t) => token(t, q, v, r)).join("")}</div>`).join("")}</div>${r ? `<section class="feedback ${r.ok ? "" : "wrong"}" role="status"><h3>${r.ok ? "정답이에요!" : "풀이를 함께 살펴봐요."}</h3><p>${escape(feedback(q, r))}</p><div class="answer-row"><b>내 답</b> ${q.fields.map((f) => `${escape(f.label)}: ${escape(q.options && f.key === "choice" ? q.options[Number(v[f.key])] : v[f.key])} ${r.checks[f.key] ? "✓" : "↺"}`).join(" · ")}</div><div class="answer-row"><b>정답</b> ${q.steps.map((st) => st.map((t) => token(t, q, {}, null, true)).join("")).join(" / ")}</div><p>${escape(q.explain)}</p>${!r.ok ? '<p class="legend">초록 테두리 ✓: 맞은 값 · 주황 테두리 ↺: 다시 볼 값</p>' : ""}</section><button class="primary" id="next">${s.index === 9 ? "오늘의 결과 보기" : "다음 문제"}</button>` : '<div class="error" id="error" role="alert"></div><button class="primary" id="check">정답 확인</button>'}</section>`;
  app.querySelectorAll("input").forEach((el) =>
    el.addEventListener("input", () => {
      el.value = el.value.replace(/[^0-9]/g, "");
      mutate(() => {
        const a = state.sessions.at(-1);
        if (!a.results[q.id])
          (a.drafts[q.id] ??= {})[el.dataset.key] = el.value;
      }, false);
    }),
  );
  app.querySelectorAll("[data-choice]").forEach((el) =>
    el.addEventListener("click", () =>
      mutate(() => {
        const a = state.sessions.at(-1);
        if (!a.results[q.id])
          (a.drafts[q.id] ??= {}).choice = el.dataset.choice;
      }),
    ),
  );
  document.querySelector("#check")?.addEventListener("click", () =>
    mutate(() => {
      const a = state.sessions.at(-1);
      const res = submit(state, q.id, a.drafts[q.id] || {});
      if (res.missing) {
        queueMicrotask(() => {
          const e = app.querySelector(`[data-key="${res.missing}"]`);
          e?.focus();
          const error = document.querySelector("#error");
          if (!error) return;
          error.textContent =
            res.missing === "choice"
              ? "보기를 골라 주세요."
              : `${q.fields.find((f) => f.key === res.missing).label} 칸을 채워 주세요.`;
        });
      }
    }),
  );
  document.querySelector("#next")?.addEventListener("click", () =>
    mutate(() => {
      const a = state.sessions.at(-1);
      if (a.questions[a.index]?.id === q.id && a.results[q.id]) a.index++;
      window.scrollTo(0, 0);
    }),
  );
}
async function mutate(fn, redraw = true) {
  const task = () => {
    try {
      state = read();
      fn();
      save();
      if (redraw) render();
    } catch (e) {
      failure(e);
    }
  };
  if (navigator.locks) await navigator.locks.request(KEY, task);
  else task();
}
window.addEventListener("storage", (e) => {
  if (e.key === KEY) {
    try {
      state = read();
      render();
    } catch (err) {
      failure(err);
    }
  }
});
try {
  state = read();
  save();
  render();
} catch (e) {
  failure(e);
}
