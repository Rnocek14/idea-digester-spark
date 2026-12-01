import { describe, it, expect } from "vitest";
import { LAKE_QUESTIONS, questionForDate, questionStorageKey, savedAnswer } from "./lakeQuestions";
describe("Know the Lake", () => {
  it("has unique, complete, guide-backed questions with valid answers", () => {
    expect(new Set(LAKE_QUESTIONS.map(q=>q.id)).size).toBe(LAKE_QUESTIONS.length);
    for(const q of LAKE_QUESTIONS) { expect(q.options[q.answer]).toBeTruthy(); expect(q.explanation).toBeTruthy(); expect(q.guide.startsWith("/guides/")).toBe(true); }
  });
  it("rotates consistently by local calendar date", () => {
    expect(questionForDate("2026-12-01")).toEqual(questionForDate("2026-12-01"));
    expect(questionForDate("2026-12-01").id).not.toBe(questionForDate("2026-12-02").id);
    expect(questionForDate("2026-12-09")).toEqual(questionForDate("2026-12-01"));
  });
  it("keeps answers isolated to the question and day", () => {
    expect(questionStorageKey("2026-12-01","a")).not.toBe(questionStorageKey("2026-12-02","a"));
    const q=LAKE_QUESTIONS[0]!;
    expect(savedAnswer("0",q)).toBe(0); expect(savedAnswer(null,q)).toBeNull(); expect(savedAnswer("9",q)).toBeNull(); expect(savedAnswer("wrong",q)).toBeNull();
  });
});
