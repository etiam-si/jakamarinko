import { labTests, sessions } from "@jakamarinko/types";
import { expect, test } from "vitest";
import { complete, goals, levels, recommend, sports, termsFor, type Answers } from "./guide";

const all = [...labTests, ...sessions].map((s) => s.id as string);

test("nothing is suggested until every question that matters is answered", () => {
  expect(recommend({}, all)).toBeUndefined();
  expect(recommend({ sport: "running", goal: "zones" }, all)).toBeUndefined();
  // One-to-one training doesn't ask about lab test experience.
  expect(complete({ sport: "cycling", goal: "coach" })).toBe(true);
  expect(recommend({ sport: "cycling", goal: "coach" }, all)).toBe("personal-training");
});

test.each<[Answers, string]>([
  [{ sport: "running", goal: "zones", level: "new" }, "lactate-profile"],
  [{ sport: "cycling", goal: "faster", level: "new" }, "lactate-profile"],
  [{ sport: "cycling", goal: "zones", level: "tested" }, "vo2max-lactate"],
  [{ sport: "cycling", goal: "faster", level: "tested" }, "vo2max-lactate"],
  [{ sport: "running", goal: "faster", level: "tested" }, "runner"],
  [{ sport: "triathlon", goal: "long", level: "new" }, "long-distance"],
  [{ sport: "other", goal: "baseline", level: "new" }, "vo2max"],
  [{ sport: "running", goal: "baseline", level: "tested" }, "performance"],
  [{ sport: "running", goal: "zones", level: "retest" }, "lactate-retest"],
  [{ sport: "running", goal: "baseline", level: "retest" }, "performance"],
])("%o → %s", (answers, id) => {
  expect(recommend(answers, all)).toBe(id);
});

test("every combination suggests a service the catalog offers", () => {
  for (const sport of sports)
    for (const goal of goals)
      for (const level of levels) expect(all).toContain(recommend({ sport, goal, level }, all));
});

test("a suggestion the catalog doesn't offer falls back to the best first test, then to anything offered", () => {
  const answers: Answers = { sport: "running", goal: "faster", level: "tested" };
  expect(recommend(answers, ["vo2max-lactate", "lactate-profile"])).toBe("vo2max-lactate");
  expect(recommend(answers, ["vo2max", "lactate-profile"])).toBe("lactate-profile");
  expect(recommend(answers, ["anthropometry"])).toBe("anthropometry");
  expect(recommend(answers, [])).toBeUndefined();
});

test("terms are explained for the tests that use them", () => {
  expect(termsFor("lactate-profile")).toEqual(["lactate", "zones"]);
  expect(termsFor("personal-training")).toEqual([]);
  for (const t of labTests) expect(termsFor(t.id).length).toBeGreaterThan(0);
});
