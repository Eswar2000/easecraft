export function Switch({
  checked,
  disabled = false,
  label,
  onChange,
}: {
  readonly checked: boolean;
  readonly disabled?: boolean;
  readonly label: string;
  readonly onChange: (checked: boolean) => void;
}) {
  return (
    <label className="doc-switch">
      <input
        checked={checked}
        disabled={disabled}
        type="checkbox"
        onChange={(event) => {
          onChange(event.currentTarget.checked);
        }}
      />
      <span aria-hidden="true" />
      {label}
    </label>
  );
}
