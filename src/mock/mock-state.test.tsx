import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MockStatePicker } from "./MockStatePicker.tsx";
import { type MockData, useMockState } from "./useMockState.ts";

type Values = { message: string; todos: { todoTitle: string }[] };

const data = {
  screen: "SCR-0",
  sources: [],
  states: {
    通常: { message: "1 件ある", todos: [{ todoTitle: "牛乳を買う" }] },
    空: { message: "0 件", todos: [] },
  },
} satisfies MockData<{ 通常: Values; 空: Values }>;

function Sample() {
  const mock = useMockState(data);
  return (
    <>
      <MockStatePicker names={mock.names} value={mock.state} onChange={mock.setState} />
      <p>{mock.values.message}</p>
      <ul>
        {mock.values.todos.map((todo) => (
          <li key={todo.todoTitle}>{todo.todoTitle}</li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() =>
          mock.setValues((prev) => ({ ...prev, todos: [...prev.todos, { todoTitle: "本を返す" }] }))
        }
      >
        追加する
      </button>
      <button type="button" onClick={() => mock.setValues({ ...mock.values, todos: [] })}>
        すべて消す
      </button>
    </>
  );
}

function picker() {
  return screen.getByLabelText("モックの状態") as HTMLSelectElement;
}

describe("モックの状態", () => {
  it("最初は先頭の状態の表示データを表示する", () => {
    render(<Sample />);
    expect(screen.getByText("1 件ある")).toBeDefined();
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual(["牛乳を買う"]);
  });

  it("評価者が選んだ状態の表示データに切り替わる", () => {
    render(<Sample />);
    fireEvent.change(picker(), { target: { value: "空" } });
    expect(screen.getByText("0 件")).toBeDefined();
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  });

  it("画面の操作は表示している値を変え、状態の選択とモックデータは変えない", () => {
    render(<Sample />);
    fireEvent.click(screen.getByRole("button", { name: "追加する" }));
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "牛乳を買う",
      "本を返す",
    ]);
    expect(picker().value).toBe("通常");
    expect(data.states.通常.todos).toEqual([{ todoTitle: "牛乳を買う" }]);

    fireEvent.click(screen.getByRole("button", { name: "すべて消す" }));
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
    expect(picker().value).toBe("通常");
  });

  it("状態を選び直すと、画面の操作で変えた値はその状態の表示データに戻る", () => {
    render(<Sample />);
    fireEvent.click(screen.getByRole("button", { name: "追加する" }));
    fireEvent.change(picker(), { target: { value: "空" } });
    fireEvent.change(picker(), { target: { value: "通常" } });
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual(["牛乳を買う"]);
  });

  it("「初期の表示に戻す」で、選んでいる状態の表示データに戻る（状態は変えない）", () => {
    render(<Sample />);
    fireEvent.change(picker(), { target: { value: "空" } });
    fireEvent.click(screen.getByRole("button", { name: "追加する" }));
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual(["本を返す"]);
    fireEvent.click(screen.getByRole("button", { name: "初期の表示に戻す" }));
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
    expect(picker().value).toBe("空");
    fireEvent.click(screen.getByRole("button", { name: "追加する" }));
    fireEvent.click(screen.getByRole("button", { name: "初期の表示に戻す" }));
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  });

  it("状態の無いモックデータは読めない", () => {
    function Empty() {
      useMockState({ screen: "SCR-0", sources: [], states: {} });
      return null;
    }
    expect(() => render(<Empty />)).toThrow("SCR-0 のモックデータに状態が無い");
  });
});
