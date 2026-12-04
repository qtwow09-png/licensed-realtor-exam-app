import assert from "node:assert/strict";
import {
  fresh,
  begin,
  submit,
  question,
  TYPES,
  koreaDay,
} from "../../public/math/engine.mjs";
const vals = (q) =>
  Object.fromEntries(q.fields.map((f) => [f.key, String(f.value)]));
const finish = (s, wrong = [], day = "2026-12-01") => {
  for (const q of s.sessions.at(-1).questions) {
    const v = vals(q);
    if (wrong.includes(q.type)) v[q.fields.at(-1).key] = "999";
    submit(s, q.id, v, day);
  }
};
const count = (s, t) => s.questions.filter((q) => q.type === t).length;
let s = fresh(),
  a = begin(s, "2026-12-01");
assert.equal(a.questions.length, 10);
assert.equal(a.questions.filter((q) => q.format === "written").length, 2);
const t = a.questions[0].type;
finish(s, [t]);
const b = begin(s, "2026-12-02");
assert(count(b, t));
assert.notDeepEqual(
  a.questions[0],
  b.questions.find((q) => q.type === t),
);
finish(s, [], "2026-12-02");
assert.equal(s.stats[t].pending, false);
const c = begin(s, "2026-12-03");
assert(!c.required.includes(t));
s = fresh();
begin(s, "2026-12-01");
finish(s, [t]);
begin(s, "2026-12-02");
finish(s, [t], "2026-12-02");
a = begin(s, "2026-12-03");
assert.equal(count(a, t), 3);
assert.equal(a.questions.length, 10);
assert.equal(a.questions.filter((q) => q.format === "written").length, 2);
// Mixed results on focus retain pending; successful review clears without resetting misses.
for (let i = 0; i < a.questions.length; i++) {
  const q = a.questions[i],
    v = vals(q);
  if (q.type === t && !Object.values(a.results).some((r) => !r.ok))
    v[q.fields.at(-1).key] = "999";
  submit(s, q.id, v, "2026-12-03");
}
assert(s.stats[t].pending);
assert.equal(s.stats[t].misses, 3);
s = fresh();
begin(s, "2026-12-01");
finish(s, TYPES);
a = begin(s, "2026-12-02");
assert.equal(new Set(a.questions.map((q) => q.type)).size, 10);
assert.equal(a.required.length, 10);
for (const n of [9, 10, 11]) {
  s = fresh();
  s.sessions = [{ completed: "2026-11-01" }, { completed: "2026-11-02" }];
  TYPES.slice(0, n).forEach(
    (t, i) => (s.stats[t] = { pending: true, misses: 2 + (i % 3), since: i }),
  );
  a = begin(s, "2026-12-01");
  assert.equal(a.questions.length, 10);
  assert.equal(a.special, n >= 10);
  assert.equal(
    a.questions.filter((q) => q.format === "written").length,
    n >= 10 ? 0 : 2,
  );
  assert.equal(new Set(a.questions.map((q) => q.type)).size, 10);
  if (n >= 10) {
    const order = TYPES.slice(0, n)
      .sort(
        (x, y) =>
          s.stats[y].misses - s.stats[x].misses ||
          s.stats[x].since - s.stats[y].since,
      )
      .slice(0, 10);
    assert.deepEqual(
      a.questions.map((q) => q.type),
      order,
    );
    finish(s);
    for (const t of TYPES.slice(0, n).filter((t) => !order.includes(t)))
      assert(s.stats[t].pending);
  }
}
// One focus + nine other required = 10 unique, no 11th.
s = fresh();
s.sessions = [{ completed: "a" }, { completed: "b" }];
TYPES.slice(0, 10).forEach(
  (t, i) => (s.stats[t] = { pending: true, misses: i === 0 ? 2 : 1, since: i }),
);
a = begin(s, "2026-12-01");
assert.equal(count(a, TYPES[0]), 1);
assert.equal(a.questions.length, 10);
// Four distinct focus types outrank target three.
s = fresh();
s.sessions = [{ completed: "a" }, { completed: "b" }];
TYPES.slice(0, 4).forEach(
  (t) => (s.stats[t] = { pending: true, misses: 2, since: 1 }),
);
a = begin(s, "2026-12-01");
for (const t of TYPES.slice(0, 4)) assert(count(a, t));
s = fresh();
a = begin(s, "2026-12-01");
assert.equal(begin(s, "2026-12-10"), a);
let q = a.questions[0];
assert(submit(s, q.id, {}).missing);
assert.equal(Object.keys(a.results).length, 0);
let v = vals(q);
v.num = String(q.params.d);
v.den = String(q.params.n);
const r = submit(s, q.id, v);
assert(!r.ok);
submit(s, q.id, vals(q));
assert.equal(s.stats[q.type].misses, 1);
assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
finish(s, [], "2026-12-10");
assert.equal(begin(s, "2026-12-10"), a);
assert.equal(begin(s, "2026-12-12").round, 2);
assert.equal(koreaDay(new Date("2026-12-01T15:00:00Z")), "2026-12-02");
// Every generated field integer, all correct accepted; one method error counts once.
for (const type of TYPES)
  for (let serial = 0; serial < 180; serial++)
    for (const format of ["answer", "written"]) {
      q = question(type, serial, format);
      assert(q.fields.length >= 1);
      if (format === "written") assert(q.fields.length >= 2);
      assert(q.fields.every((f) => Number.isInteger(f.value) && f.value >= 0));
      if (q.params) {
        assert.equal(q.params.total / q.params.d, q.params.u);
        assert.equal(q.params.u * q.params.n, q.params.part);
      }
      if (q.model?.kind === "bars") assert(q.model.n < q.model.d);
      s = fresh();
      s.sessions = [{ round: 1, questions: [q], drafts: {}, results: {} }];
      assert(submit(s, q.id, vals(q)).ok);
    }
s = fresh();
a = begin(s, "2026-12-01");
q = a.questions[0];
v = vals(q);
v.group = "99";
assert(!submit(s, q.id, v).ok);
assert.equal(s.stats[q.type].misses, 1);
console.log(
  "PASS: scheduling boundaries, Korea dates, persistence, idempotence and 5,040 generated questions",
);
