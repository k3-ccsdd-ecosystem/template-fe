// npm run generate:api: 段階 6 の入力記録で固定した be の openapi.yaml から、API の型（src/api/schema.d.ts）を生成する
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import openapiTS, { astToString } from "openapi-typescript";
import { openapiInput, STAGE6_INPUTS } from "./inputs.ts";
import { exportInputs } from "./run-bin.ts";

const OUTPUT = "src/api/schema.d.ts";

if (!existsSync(STAGE6_INPUTS)) {
  console.log(`${STAGE6_INPUTS} が無いため、API クライアントを生成しない`);
  process.exit(0);
}
if (exportInputs(6) !== 0) {
  console.error("入力記録の固定先を取り出せない");
  process.exit(1);
}
const input = openapiInput(process.cwd());
if (!input.ok) {
  console.error(input.message);
  process.exit(1);
}
const { file, pin } = input.value;
const ast = await openapiTS(pathToFileURL(file));
const banner = [
  "/**",
  " * openapi-typescript で生成した。直接編集せず、npm run generate:api で作り直す",
  ` * 生成元: ${pin.repo} ${pin.commit} ${pin.path}`,
  " */",
  "",
  "",
].join("\n");
mkdirSync("src/api", { recursive: true });
writeFileSync(OUTPUT, banner + astToString(ast));
console.log(`${pin.repo}@${pin.commit.slice(0, 7)} ${pin.path} → ${OUTPUT}`);
