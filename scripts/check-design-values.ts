// npm run check:design（npm run lint からも動く）: 製品の画面のコードに、デザイントークン以外の色・寸法・書体の値が無いことを確かめる（core の L140）
import { checkDesignValues } from "./design-values.ts";

const { files, findings } = checkDesignValues(process.cwd());
for (const f of findings) {
  console.error(`${f.file}:${f.line}:${f.column} ${f.reason}「${f.value}」`);
}
if (findings.length > 0) {
  console.error(
    `トークン以外の色・寸法・書体の値が ${findings.length} 件ある（対象 ${files.length} ファイル）。部品の型のクラス（part）とトークンの参照（designVar）で書く。決まりは CLAUDE.md の「見た目」`,
  );
  process.exit(1);
}
console.log(`トークン以外の色・寸法・書体の値: 0 件（対象 ${files.length} ファイル）`);
