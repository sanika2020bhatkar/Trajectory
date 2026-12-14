import Select from '../../components/Select'
import { currentMonthIso } from '../../utils/labels'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

type MonthFieldProps = {
    label: string
    value: string // "2026-03", or '' when not chosen
    onChange: (value: string) => void
    error?: string
    disabled?: boolean
}

// A month and a year dropdown side by side. (The browser's own month picker doesn't work in
// every browser, for example Firefox, so we build it from two plain dropdowns.)
// The value is "yyyy-MM", like the API; it is complete only when both parts are chosen.
function MonthField({ label, value, onChange, error, disabled = false }: MonthFieldProps) {
    const [year = '', month = ''] = value ? value.split('-') : []
    const thisYear = Number(currentMonthIso().slice(0, 4))
    const years = Array.from({ length: 51 }, (_, index) => String(thisYear - index))

    // Keep a half-chosen value like "2026-" or "-03" until the other part is picked.
    const update = (nextYear: string, nextMonth: string) =>
        onChange(nextYear || nextMonth ? `${nextYear}-${nextMonth}` : '')

    return (
        <fieldset disabled={disabled} className="flex min-w-0 flex-col gap-1.5 disabled:opacity-60">
            <legend className="mb-1.5 text-[0.8125rem] font-semibold">{label}</legend>
            <div className="grid grid-cols-2 gap-2">
                <Select
                    aria-label={`${label}: month`}
                    value={month}
                    onChange={(event) => update(year, event.target.value)}
                    aria-invalid={error ? true : undefined}
                >
                    <option value="">Month</option>
                    {MONTHS.map((name, index) => (
                        <option key={name} value={String(index + 1).padStart(2, '0')}>
                            {name}
                        </option>
                    ))}
                </Select>
                <Select
                    aria-label={`${label}: year`}
                    value={year}
                    onChange={(event) => update(event.target.value, month)}
                    aria-invalid={error ? true : undefined}
                >
                    <option value="">Year</option>
                    {years.map((item) => (
                        <option key={item} value={item}>
                            {item}
                        </option>
                    ))}
                </Select>
            </div>
            {error && <span className="text-[0.8125rem] font-medium text-accent-text">{error}</span>}
        </fieldset>
    )
}

export default MonthField
