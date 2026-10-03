import { useEffect, useMemo, useRef, useState } from 'react'

type CategoryInputProps = {
  value: string
  onChange: (value: string) => void
  /** Categories already used, for suggestions. */
  suggestions: string[]
}

/**
 * A text input that suggests categories you have used before.
 *
 * Matching is case-insensitive, so typing "sho" finds "Shoes". Suggestions are
 * capped and the list scrolls, so it stays usable with dozens of categories.
 * Tap or click an option to accept it; you can also just type something new.
 */
export function CategoryInput({ value, onChange, suggestions }: CategoryInputProps) {
  const [open, setOpen] = useState(false)
  const container = useRef<HTMLDivElement>(null)

  const matches = useMemo(() => {
    const needle = value.trim().toLowerCase()
    return suggestions
      .filter((suggestion) => needle === '' || suggestion.toLowerCase().includes(needle))
      .slice(0, 20)
  }, [suggestions, value])

  // Close when the user taps anywhere outside.
  useEffect(() => {
    if (!open) return

    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node | null
      if (target && !container.current?.contains(target)) setOpen(false)
    }

    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [open])

  const showList = open && matches.length > 0 && !(matches.length === 1 && matches[0] === value)

  return (
    <div className="combo" ref={container}>
      <input
        className="field__input"
        type="text"
        name="category"
        placeholder="e.g. Shoes"
        autoComplete="off"
        autoCapitalize="words"
        value={value}
        onChange={(event) => {
          onChange(event.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setOpen(false)
        }}
      />

      {showList && (
        <ul className="combo__list">
          {matches.map((suggestion) => (
            <li key={suggestion}>
              <button
                type="button"
                className="combo__option"
                // pointerdown rather than click: it fires before the input
                // loses focus, which avoids a race where the list closes
                // before the tap registers.
                onPointerDown={(event) => {
                  event.preventDefault()
                  onChange(suggestion)
                  setOpen(false)
                }}
              >
                {suggestion}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
