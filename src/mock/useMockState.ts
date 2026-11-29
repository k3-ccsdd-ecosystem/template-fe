import { useState } from "react";

/** 画面の状態ごとの表示データ（キーは画面仕様の状態、値は表示データの識別名と値） */
export type MockStates = Record<string, Record<string, unknown>>;

/** モックデータ（docs/03-ui/mock-data/SCR-<n>.json）の形 */
export type MockData<States extends MockStates> = {
  screen: string;
  sources: string[];
  states: States;
};

/**
 * 画面のモックデータから、選んでいる状態とその表示データを返す。
 * 最初は先頭の状態を選ぶ。setState で状態を変える（評価者の選択と画面の操作の両方に使う）
 */
export function useMockState<States extends MockStates>(data: MockData<States>) {
  const names = Object.keys(data.states) as Array<keyof States & string>;
  const [state, setState] = useState<keyof States & string>(names[0] ?? "");
  if (!(state in data.states)) {
    throw new Error(`${data.screen} のモックデータに状態が無い`);
  }
  return { names, state, setState, values: data.states[state] as States[keyof States & string] };
}
