import { format } from 'date-fns'
import { enUS, ptBR } from 'date-fns/locale'
import { Calendar as CalendarIcon } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Calendar } from './calendar'
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from './popover'
import { cn } from '../../utils/cn'

import type { ChangeEvent } from 'react'

export interface DatePickerProps {
  id?: string
  value: string
  onChange: (dateStr: string) => void
  placeholder?: string
  disabled?: boolean
  invalid?: boolean
  className?: string
  'data-testid'?: string
  'aria-label'?: string
}

const ISO_DATE_FORMAT = 'yyyy-MM-dd'

function parseIsoDateLocal(value: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined
  const [yearStr, monthStr, dayStr] = value.split('-')
  const year = Number(yearStr)
  const month = Number(monthStr)
  const day = Number(dayStr)
  if (!year || !month || !day) return undefined
  const parsed = new Date(year, month - 1, day, 12, 0, 0)
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return undefined
  }
  return parsed
}

const TYPED_DATE_LENGTH = 10

function onlyDigits(text: string): string {
  return text.replace(/\D/g, '').slice(0, 8)
}

/** Turns typed digits into `dd/mm/yyyy` or `mm/dd/yyyy`: the slashes sit in the same places. */
function maskTypedDate(digits: string): string {
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)]
    .filter(Boolean)
    .join('/')
}

function getCaretAfterDigits(count: number): number {
  return count + (count > 2 ? 1 : 0) + (count > 4 ? 1 : 0)
}

/** date-fns abbreviates Saturday as "sab", without the accent */
function formatPortugueseWeekday(date: Date): string {
  return date.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')
}

function parseTypedDate(text: string, isEnglish: boolean): Date | undefined {
  const [first, second, year] = text.split('/')
  const [month, day] = isEnglish ? [first, second] : [second, first]
  return parseIsoDateLocal(`${year}-${month}-${day}`)
}

/**
 * The app's only date field: the date can be typed or picked from the shadcn calendar
 * (Popover + Calendar). Typing reports a date only once it is complete and valid, and leaving the
 * field goes back to the last valid one, so the field never shows a date that won't be saved.
 * The screen-reader input keeps `<label htmlFor>` and form semantics working.
 */
export function DatePicker({
  id,
  value,
  onChange,
  placeholder,
  disabled = false,
  invalid = false,
  className = '',
  'data-testid': testId,
  'aria-label': ariaLabel,
}: DatePickerProps) {
  const { i18n, t } = useTranslation('common')
  const isEnglish = i18n.language.startsWith('en')
  const locale = isEnglish ? enUS : ptBR

  const selectedDate = parseIsoDateLocal(value)
  const displayValue = selectedDate
    ? format(selectedDate, isEnglish ? 'MM/dd/yyyy' : 'dd/MM/yyyy', { locale })
    : ''

  const [isOpen, setIsOpen] = useState(false)
  const [viewMonth, setViewMonth] = useState<Date>(
    () => selectedDate ?? new Date(),
  )
  const [typedText, setTypedText] = useState<string | null>(null)

  const textInputRef = useRef<HTMLInputElement>(null)
  const pendingCaretRef = useRef<number | null>(null)

  const hasImpossibleDate =
    typedText?.length === TYPED_DATE_LENGTH && !parseTypedDate(typedText, isEnglish)

  useLayoutEffect(() => {
    if (pendingCaretRef.current === null) return
    textInputRef.current?.setSelectionRange(pendingCaretRef.current, pendingCaretRef.current)
    pendingCaretRef.current = null
  })

  const handleOpenChange = (open: boolean) => {
    if (open) {
      setViewMonth(selectedDate ?? new Date())
    }
    setIsOpen(open)
  }

  const handleSelectDay = (day: Date | undefined) => {
    if (day) {
      onChange(format(day, ISO_DATE_FORMAT))
    }
    setTypedText(null)
    setIsOpen(false)
  }

  const handleTextChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { selectionStart, value: rawText } = e.target
    const digitsBeforeCaret = onlyDigits(rawText.slice(0, selectionStart ?? rawText.length))
    const text = maskTypedDate(onlyDigits(rawText))

    pendingCaretRef.current = getCaretAfterDigits(digitsBeforeCaret.length)
    setTypedText(text)

    const typedDate = parseTypedDate(text, isEnglish)
    if (!text && value) {
      onChange('')
    } else if (typedDate) {
      onChange(format(typedDate, ISO_DATE_FORMAT))
    }
  }

  return (
    <div className="relative w-full">
      <input
        id={id}
        data-testid={testId}
        aria-label={ariaLabel}
        type="date"
        tabIndex={-1}
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => textInputRef.current?.focus()}
        className="sr-only"
      />

      <Popover open={isOpen} onOpenChange={handleOpenChange}>
        <PopoverAnchor asChild>
          <div className="relative w-full">
            <input
              ref={textInputRef}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              disabled={disabled}
              data-testid={testId ? `${testId}-text` : 'date-picker-text'}
              aria-label={ariaLabel ?? t('datePicker.typeDate')}
              aria-invalid={invalid || hasImpossibleDate}
              placeholder={placeholder ?? t('datePicker.placeholder')}
              value={typedText ?? displayValue}
              onChange={handleTextChange}
              onBlur={() => setTypedText(null)}
              className={cn(
                'w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 py-2 pl-3 pr-10 text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 placeholder:font-normal placeholder:text-slate-500 dark:placeholder:text-slate-400 shadow-2xs transition-colors focus:outline-hidden focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 disabled:cursor-not-allowed disabled:opacity-50',
                className,
              )}
            />
            <PopoverTrigger asChild>
              <button
                type="button"
                disabled={disabled}
                data-testid={testId ? `${testId}-trigger` : 'date-picker-trigger'}
                aria-label={t('datePicker.openCalendar')}
                className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-xl text-slate-500 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-400 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500/30 disabled:cursor-not-allowed disabled:opacity-50 transition-colors cursor-pointer"
              >
                <CalendarIcon className="h-4 w-4" />
              </button>
            </PopoverTrigger>
          </div>
        </PopoverAnchor>

        <PopoverContent
          align="start"
          sideOffset={6}
          collisionPadding={8}
          onEscapeKeyDown={(e) => e.stopPropagation()}
          data-testid={testId ? `${testId}-popover` : 'date-picker-popover'}
          className="z-150 w-auto rounded-2xl p-0 shadow-2xl"
        >
          <Calendar
            mode="single"
            locale={locale}
            formatters={isEnglish ? undefined : { formatWeekdayName: formatPortugueseWeekday }}
            selected={selectedDate}
            onSelect={handleSelectDay}
            month={viewMonth}
            onMonthChange={setViewMonth}
            labels={{
              labelPrevious: () => t('datePicker.previousMonth'),
              labelNext: () => t('datePicker.nextMonth'),
            }}
          />
          <div className="flex justify-end border-t border-border p-2">
            <button
              type="button"
              data-testid={testId ? `${testId}-today` : 'date-picker-today'}
              onClick={() => handleSelectDay(new Date())}
              className="px-2.5 py-1 rounded-lg text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition cursor-pointer"
            >
              {t('datePicker.today')}
            </button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  )
}
