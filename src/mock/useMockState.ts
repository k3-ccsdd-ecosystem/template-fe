import { type SetStateAction, useState } from "react";

/** 画面の状態ごとの表示データ（キーは画面仕様の状態、値は表示データの識別名と値。行の並びの値は行の配列） */
export type MockStates = Record<string, Record<string, unknown>>;

/** モックデータ（docs/03-ui/mock-data/SCR-<n>.json）の形 */
export type MockData<States extends MockStates> = {
  screen: string;
  sources: string[];
  states: States;
};

/**
 * 画面のモックデータから、選んでいる状態と、画面に表示する値を返す。
 * - 最初は先頭の状態を選ぶ。setState は評価者の状態の選択に使う
 * - values は、選んだ状態の表示データの写し（表示の初期値）。画面の操作は setValues で values を変える
 * - setValues は状態の選択とモックデータを変えない。状態を選ぶと、values はその状態の表示データに戻る
 */
export function useMockState<States extends MockStates>(data: MockData<States>) {
  type Name = keyof States & string;
  type Values = States[Name];
  const names = Object.keys(data.states) as Name[];

  function initialValues(state: Name): Values {
    if (!(state in data.states)) {
      throw new Error(`${data.screen} のモックデータに状態が無い`);
    }
    return structuredClone(data.states[state]);
  }

  const [current, setCurrent] = useState(() => {
    const state = (names[0] ?? "") as Name;
    return { state, values: initialValues(state) };
  });

  function setState(state: Name) {
    setCurrent({ state, values: initialValues(state) });
  }

  function setValues(next: SetStateAction<Values>) {
    setCurrent((prev) => ({
      state: prev.state,
      values: typeof next === "function" ? next(prev.values) : next,
    }));
  }

  return { names, state: current.state, setState, values: current.values, setValues };
}
