interface OptionGroupProps<T extends string> {
  label: string
  /** 在选项前面显示 label。不显示时只给读屏软件用。 */
  showLabel?: boolean
  options: readonly { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}

/** 一排文字按钮，选一个 */
export function OptionGroup<T extends string>({ label, showLabel, options, value, onChange }: OptionGroupProps<T>) {
  return (
    <fieldset className="flex items-baseline gap-5">
      <legend className="sr-only">{label}</legend>
      {showLabel && (
        <span aria-hidden="true" className="text-muted">
          {label}
        </span>
      )}
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          // 不抢走输入框的焦点，点完可以接着打字
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => onChange(option.value)}
          className={`border-b py-1 transition-colors ${
            option.value === value
              ? 'border-ink text-ink'
              : 'border-transparent text-muted hover:border-rule hover:text-ink'
          }`}
        >
          {option.label}
        </button>
      ))}
    </fieldset>
  )
}
