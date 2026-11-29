import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MockStatePicker } from "./MockStatePicker.tsx";
import { type MockData, useMockState } from "./useMockState.ts";

const data = {
  screen: "SCR-0",
  sources: [],
  states: {
    通常: { message: "1 件ある" },
    空: { message: "0 件" },
  },
} satisfies MockData<{ 通常: { message: string }; 空: { message: string } }>;

function Sample() {
  const mock = useMockState(data);
  return (
    <>
      <MockStatePicker names={mock.names} value={mock.state} onChange={mock.setState} />
      <p>{mock.values.message}</p>
      <button type="button" onClick={() => mock.setState("空")}>
        空にする
      </button>
    </>
  );
}

describe("モックの状態", () => {
  it("最初は先頭の状態の表示データを表示する", () => {
    render(<Sample />);
    expect(screen.getByText("1 件ある")).toBeDefined();
  });

  it("評価者が選んだ状態の表示データに切り替わる", () => {
    render(<Sample />);
    fireEvent.change(screen.getByLabelText("モックの状態"), { target: { value: "空" } });
    expect(screen.getByText("0 件")).toBeDefined();
  });

  it("画面の操作で状態が変わる", () => {
    render(<Sample />);
    fireEvent.click(screen.getByRole("button", { name: "空にする" }));
    expect(screen.getByText("0 件")).toBeDefined();
    expect((screen.getByLabelText("モックの状態") as HTMLSelectElement).value).toBe("空");
  });

  it("状態の無いモックデータは読めない", () => {
    function Empty() {
      useMockState({ screen: "SCR-0", sources: [], states: {} });
      return null;
    }
    expect(() => render(<Empty />)).toThrow("SCR-0 のモックデータに状態が無い");
  });
});
