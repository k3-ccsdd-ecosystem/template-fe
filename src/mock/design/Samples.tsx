import { type ReactNode, useEffect, useId, useState } from "react";
import { fixedBox, fixedControl, fixedLabel } from "../fixed-style.ts";
import type { DesignOption } from "./catalog.ts";
import { designVar, PART_TYPES, type PartType, part } from "./parts.ts";
import { scopedStyle } from "./vars.ts";

type Scheme = "light" | "dark";

/** 見本の見た目の並び（列） */
const COLUMNS = ["通常", "フォーカス", "無効", "違反時"] as const;
type Column = (typeof COLUMNS)[number];

/** 部品の型ごとに、見本を並べる列（無い列は「—」） */
const SAMPLE_COLUMNS: Record<PartType, readonly Column[]> = {
  見出し: ["通常"],
  本文: ["通常"],
  主な操作: ["通常", "フォーカス", "無効"],
  ほかの操作: ["通常", "フォーカス", "無効"],
  注意を要する操作: ["通常", "フォーカス", "無効"],
  文字の入力: ["通常", "フォーカス", "無効", "違反時"],
  選ぶ入力: ["通常", "フォーカス", "無効", "違反時"],
  一覧の行: ["通常", "フォーカス"],
  違反時の表示: ["通常"],
};

/** URL の option と scheme（再読み込みしても、選んだ案とカラーモードを保つ） */
function readQuery(options: DesignOption[]): { optionId: string; scheme: Scheme } {
  const params = new URLSearchParams(globalThis.location?.search ?? "");
  const id = params.get("option");
  const optionId = options.some((o) => o.id === id) ? (id as string) : (options[0]?.id ?? "");
  return { optionId, scheme: params.get("scheme") === "dark" ? "dark" : "light" };
}

/**
 * 見本: 部品の型ごとに、通常・フォーカス・無効と入力の違反時の見た目を並べる画面。
 * 「見本の案」で案（採用したもの、案 1〜n）を、「見本のカラーモード」でライトモードとダークモードを切り替える。
 * 切り替えの欄は、製品のデザイントークンを使わない決まった見た目にする
 */
export function Samples({ options }: { options: DesignOption[] }) {
  const [query, setQuery] = useState(() => readQuery(options));
  const option = options.find((o) => o.id === query.optionId) ?? options[0];

  useEffect(() => {
    if (typeof history === "undefined") return;
    const params = new URLSearchParams(location.search);
    params.set("option", query.optionId);
    params.set("scheme", query.scheme);
    history.replaceState(null, "", `${location.pathname}?${params}`);
  }, [query]);

  if (!option) return null;
  const scheme: Scheme = option.dark && query.scheme === "dark" ? "dark" : "light";
  const vars = scheme === "dark" && option.dark ? option.dark : option.light;

  return (
    <div>
      <div style={fixedBox}>
        <label style={fixedLabel}>
          見本の案
          <select
            style={fixedControl}
            value={option.id}
            onChange={(event) => setQuery({ ...query, optionId: event.target.value })}
          >
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        {option.dark ? (
          <label style={fixedLabel}>
            見本のカラーモード
            <select
              style={fixedControl}
              value={scheme}
              onChange={(event) => setQuery({ ...query, scheme: event.target.value as Scheme })}
            >
              <option value="light">ライトモード</option>
              <option value="dark">ダークモード</option>
            </select>
          </label>
        ) : null}
        <span>ファイル: {option.file ?? "雛形の既定（src/mock/design/default.dtcg.json）"}</span>
      </div>
      {option.problems.length > 0 ? (
        <div style={fixedBox} role="status">
          <span>読めなかった値（雛形の既定の値で表示している）:</span>
          <ul style={{ margin: 0, paddingLeft: "20px" }}>
            {option.problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <main
        style={{
          ...scopedStyle(vars, scheme),
          boxSizing: "border-box",
          width: "max-content",
          minWidth: "100%",
          minHeight: "100vh",
          padding: designVar("space.lg"),
          background: designVar("color.background"),
          color: designVar("color.text"),
          fontFamily: designVar("font.family"),
          fontSize: designVar("font.size.body"),
        }}
      >
        <table style={{ borderCollapse: "collapse" }}>
          <thead>
            <tr>
              {["部品の型", ...COLUMNS].map((name) => (
                <th key={name} scope="col" style={{ ...cellStyle, whiteSpace: "nowrap" }}>
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PART_TYPES.map((type) => (
              <tr key={type}>
                <th scope="row" style={{ ...cellStyle, whiteSpace: "nowrap" }}>
                  {type}
                </th>
                {COLUMNS.map((column) => (
                  <td key={column} style={cellStyle}>
                    {SAMPLE_COLUMNS[type].includes(column) ? (
                      <Sample type={type} column={column} />
                    ) : (
                      "—"
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </main>
    </div>
  );
}

const cellStyle = {
  padding: designVar("space.sm"),
  borderBottom: `1px solid ${designVar("color.border")}`,
  textAlign: "left",
  verticalAlign: "top",
} as const;

const labelStyle = {
  display: "inline-flex",
  alignItems: "center",
  gap: designVar("space.xs"),
  marginRight: designVar("space.sm"),
  whiteSpace: "nowrap",
} as const;

/** 部品の型と見た目の列の、1 つの見本 */
function Sample({ type, column }: { type: PartType; column: Column }): ReactNode {
  const id = useId();
  const state = {
    disabled: column === "無効",
    "data-sample-focus": column === "フォーカス" ? "" : undefined,
    "aria-invalid": column === "違反時" ? true : undefined,
    "aria-describedby": column === "違反時" ? `${id}-error` : undefined,
  };
  const error =
    column === "違反時" ? (
      <p id={`${id}-error`} className={part("違反時の表示")}>
        {type === "文字の入力" ? "タイトルを入力してください" : "期限を選んでください"}
      </p>
    ) : null;
  switch (type) {
    case "見出し":
      return <h2 className={part(type)}>今日のやること</h2>;
    case "本文":
      return <p className={part(type)}>本文の例。やることを追加し、終わったら完了にします。</p>;
    case "主な操作":
      return (
        <button type="button" className={part(type)} {...state}>
          追加する
        </button>
      );
    case "ほかの操作":
      return (
        <button type="button" className={part(type)} {...state}>
          キャンセル
        </button>
      );
    case "注意を要する操作":
      return (
        <button type="button" className={part(type)} {...state}>
          削除する
        </button>
      );
    case "文字の入力":
      return (
        <>
          <label style={labelStyle}>
            タイトル
            <input
              type="text"
              className={part(type)}
              placeholder="例: 牛乳を買う"
              defaultValue={column === "違反時" ? "" : "牛乳を買う"}
              {...state}
            />
          </label>
          {error}
        </>
      );
    case "選ぶ入力":
      return (
        <>
          <label style={labelStyle}>
            期限
            <select
              className={part(type)}
              defaultValue={column === "違反時" ? "" : "today"}
              {...state}
            >
              <option value="">選んでください</option>
              <option value="today">今日</option>
              <option value="tomorrow">明日</option>
            </select>
          </label>
          <label style={labelStyle}>
            <input type="checkbox" className={part(type)} defaultChecked {...state} />
            完了
          </label>
          {error}
        </>
      );
    case "一覧の行":
      return (
        <ul style={{ margin: 0, padding: 0 }}>
          <li className={part(type)} data-sample-focus={state["data-sample-focus"]}>
            牛乳を買う
          </li>
          <li className={part(type)}>本を返す</li>
        </ul>
      );
    case "違反時の表示":
      return <p className={part(type)}>タイトルを入力してください</p>;
  }
}
