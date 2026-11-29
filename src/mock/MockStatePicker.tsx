type Props<Name extends string> = {
  names: readonly Name[];
  value: Name;
  onChange: (name: Name) => void;
};

/** 評価者がモックデータの状態を選ぶ欄。モックの画面に置く */
export function MockStatePicker<Name extends string>({ names, value, onChange }: Props<Name>) {
  return (
    <label>
      モックの状態
      <select value={value} onChange={(event) => onChange(event.target.value as Name)}>
        {names.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
