import { canSwitchScheme, type Scheme, useScheme } from "./design/scheme.ts";
import { fixedBox, fixedControl, fixedLabel } from "./fixed-style.ts";

type Props<Name extends string> = {
  names: readonly Name[];
  value: Name;
  onChange: (name: Name) => void;
};

/**
 * 評価者がモックデータの状態を選ぶ欄と、選んでいる状態の初期の表示に戻す操作、動くモックのカラーモードの切り替え。モックの画面に置く。
 * - 「初期の表示に戻す」は、選んでいる状態を選び直す（onChange(value)）。画面の操作で変えた表示が、その状態の表示データに戻る
 * - 「モックのカラーモード」は、製品の画面がダークモードを持つとき（app.ts の appDesign.dark）だけ出る
 * - 製品のデザイントークンを使わない決まった見た目にする（fixed-style.ts）
 */
export function MockStatePicker<Name extends string>({ names, value, onChange }: Props<Name>) {
  return (
    <div style={fixedBox}>
      <label style={fixedLabel}>
        モックの状態
        <select
          style={fixedControl}
          value={value}
          onChange={(event) => onChange(event.target.value as Name)}
        >
          {names.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <button type="button" style={fixedControl} onClick={() => onChange(value)}>
        初期の表示に戻す
      </button>
      <SchemePicker available={canSwitchScheme()} />
    </div>
  );
}

/** 動くモックのカラーモードを切り替える欄（「モックのカラーモード」）。available が偽なら出さない */
export function SchemePicker({ available }: { available: boolean }) {
  const [scheme, setScheme] = useScheme();
  if (!available) return null;
  return (
    <label style={fixedLabel}>
      モックのカラーモード
      <select
        style={fixedControl}
        value={scheme}
        onChange={(event) => setScheme(event.target.value as Scheme)}
      >
        <option value="light">ライトモード</option>
        <option value="dark">ダークモード</option>
      </select>
    </label>
  );
}
