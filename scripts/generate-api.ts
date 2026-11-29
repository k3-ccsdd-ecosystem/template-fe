// npm run generate:api: 固定した be の openapi.yaml から API クライアントの型（src/api/schema.d.ts）を生成する
import { mkdirSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import openapiTS, { astToString } from "openapi-typescript";
import { planGenerateApi } from "./inputs.ts";

const OUTPUT = "src/api/schema.d.ts";

const plan = planGenerateApi(process.cwd());
if (plan.kind === "skip") {
  console.log(plan.message);
  process.exit(0);
}
if (plan.kind === "error") {
  console.error(plan.message);
  process.exit(1);
}
const ast = await openapiTS(pathToFileURL(plan.input));
const banner = `/**\n * openapi-typescript で ${plan.input} から生成した。直接編集せず、npm run generate:api で作り直す\n */\n\n`;
mkdirSync("src/api", { recursive: true });
writeFileSync(OUTPUT, banner + astToString(ast));
console.log(`${plan.input} → ${OUTPUT}`);
