import { useEffect, useState } from 'react'
import { format, formatDistanceToNow, subDays, subWeeks, subHours, addDays, set } from 'date-fns'
import type { Locale } from 'date-fns'
import { enUS, fr, es, de, ja } from 'date-fns/locale'

const LOCALES: { code: string; label: string; locale: Locale }[] = [
  { code: 'en', label: 'English', locale: enUS },
  { code: 'fr', label: 'Français', locale: fr },
  { code: 'es', label: 'Español', locale: es },
  { code: 'de', label: 'Deutsch', locale: de },
  { code: 'ja', label: '日本語', locale: ja },
]

interface TodoItem {
  id: number
  text: string
  done: boolean
  date: Date
}

function buildInitialItems(): TodoItem[] {
  const now = new Date()
  return [
    { id: 1, text: 'Learn JavaScript', done: false, date: subDays(now, 2) },
    { id: 2, text: 'Learn React', done: false, date: set(addDays(now, 1), { hours: 14, minutes: 30 }) },
    { id: 3, text: 'Play around in JSFiddle', done: true, date: subWeeks(now, 1) },
    { id: 4, text: 'Build something awesome', done: true, date: subHours(now, 3) },
  ]
}

export default function DateFns() {
  const [localeCode, setLocaleCode] = useState('en')
  const [items, setItems] = useState<TodoItem[] | null>(null)

  useEffect(() => {
    setItems(buildInitialItems())
  }, [])

  const activeLocale = LOCALES.find((l) => l.code === localeCode)?.locale ?? enUS

  return (
    <div className="panel" style={{ margin: '1rem' }}>
      <div style={{ marginBottom: '1.25rem', display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
        {LOCALES.map((l) => (
          <button
            key={l.code}
            onClick={() => setLocaleCode(l.code)}
            style={{
              padding: '0.4rem 0.9rem',
              cursor: 'pointer',
              borderRadius: '4px',
              border: '1px solid rgba(160,174,192,0.4)',
              background: localeCode === l.code ? '#3182CE' : 'transparent',
              color: localeCode === l.code ? 'white' : 'inherit',
            }}
          >
            {l.label}
          </button>
        ))}
      </div>

      <h2 style={{ marginBottom: '0.75rem' }}>Todos:</h2>
      <ol style={{ paddingLeft: '1.25rem' }}>
        {items?.map((item) => (
          <li key={item.id} style={{ marginBottom: '0.5rem' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'default' }}>
              <input type="checkbox" disabled readOnly checked={item.done} />
              <span style={{ textDecoration: item.done ? 'line-through' : 'none', color: item.done ? '#888' : 'inherit' }}>
                {item.text}
              </span>
              <span style={{ fontSize: '0.85em', color: '#a0aec0', marginLeft: '0.25rem' }}>
                {format(item.date, 'PPPp', { locale: activeLocale })} ·{' '}
                {formatDistanceToNow(item.date, { locale: activeLocale, addSuffix: true })}
              </span>
            </label>
          </li>
        ))}
      </ol>
    </div>
  )
}
