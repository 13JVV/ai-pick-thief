// 저장소 파일과 빌드 결과(.next/static)에 GenRank API 키가 섞였는지 검사한다.
// - 로컬: .env.local·.env.deploy.local 의 실제 키 값을 찾아본다(값은 출력하지 않음).
// - CI: 실제 키가 없으므로 키처럼 생긴 패턴과 위험한 이름의 환경 변수 노출을 찾는다.
import { execSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const problems = [];

function envValues(name) {
  const found = [process.env[name] ?? ""];
  for (const file of [".env.local", ".env.deploy.local"]) {
    const p = join(root, file);
    if (!existsSync(p)) continue;
    const line = readFileSync(p, "utf8").split("\n").find((l) => l.startsWith(`${name}=`));
    if (line) found.push(line.slice(name.length + 1).trim());
  }
  return [...new Set(found)];
}

const secrets = ["GENRANK_API_KEY", "SESSION_SECRET", "CRON_SECRET", "SUPABASE_SERVICE_ROLE_KEY"]
  .flatMap((n) => envValues(n).map((v) => [n, v]))
  .filter(([, v]) => v && v.length >= 12);

// 1) git 이 추적하는(또는 추가될) 파일 목록
const tracked = execSync("git ls-files -co --exclude-standard", { cwd: root, encoding: "utf8" })
  .split("\n")
  .filter(Boolean);

// 2) 빌드 결과 중 브라우저로 나가는 파일
function walk(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, acc);
    else acc.push(p);
  }
  return acc;
}
const clientFiles = walk(join(root, ".next", "static"));

const files = [...tracked.map((f) => join(root, f)), ...clientFiles];
for (const file of files) {
  if (!existsSync(file) || !statSync(file).isFile() || statSync(file).size > 5_000_000) continue;
  const text = readFileSync(file, "utf8");
  const rel = file.replace(root, "");
  for (const [name, value] of secrets) {
    if (text.includes(value)) problems.push(`${rel}: ${name} 값이 들어 있음`);
  }
  if (/NEXT_PUBLIC_[A-Z_]*(KEY|SECRET|TOKEN)/.test(text) && !rel.startsWith("tools/check-secrets")) {
    problems.push(`${rel}: NEXT_PUBLIC_ 로 비밀값을 브라우저에 노출하는 이름이 있음`);
  }
  if (/Bearer\s+gr_[A-Za-z0-9_-]{16,}/.test(text)) problems.push(`${rel}: 키처럼 보이는 Bearer 토큰`);
}

if (problems.length) {
  console.error("비밀값 검사 실패:\n- " + problems.join("\n- "));
  process.exit(1);
}
console.log(`비밀값 검사 통과: 파일 ${files.length}개 확인 (실제 값 비교 ${secrets.length}종)`);
