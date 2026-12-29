// 질문별 AI 답변 집계 실행: npm run sync:answers (강제로 다시 받기: -- --force)
import { runAnswerSync } from "../lib/server/snapshot-service.ts";

const started = Date.now();
const r = await runAnswerSync({ force: process.argv.includes("--force"), log: (s) => console.log(s) });
console.log(
  JSON.stringify(
    {
      status: r.status,
      week: r.week,
      calls: r.calls,
      questions: r.answers?.questions.length,
      facts: r.answers?.facts.map((f) => `${f.id} ${f.said}/${f.total}`),
      errors: r.errors,
      seconds: Math.round((Date.now() - started) / 1000),
    },
    null,
    2,
  ),
);
