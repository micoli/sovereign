interface ChoiceProps<T> {
  label: string
  options: readonly { value: T; text: string }[]
  value: T
  disabled?: boolean
  onChange: (value: T) => void
}

export const Choice = <T extends string | number | null>({ label, options, value, disabled, onChange }: ChoiceProps<T>) => (
  <label className="choice">
    <span>{label}</span>
    <select
      value={options.findIndex((option) => option.value === value)}
      disabled={disabled}
      onChange={(event) => onChange(options[Number(event.target.value)].value)}
    >
      {options.map((option, i) => (
        <option key={option.text} value={i}>
          {option.text}
        </option>
      ))}
    </select>
  </label>
)
