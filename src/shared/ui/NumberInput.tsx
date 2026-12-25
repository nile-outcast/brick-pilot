import React, { useEffect, useState } from 'react'
import { StyleSheet, Text, TextInput, View } from 'react-native'
import type { Optional } from 'typescript-extended-types'
import { isDefined, isNumber } from 'typescript-extended-types'

/**
 * Parse user input into a number clamped to the given range.
 * Returns undefined for empty or non-numeric text, so the caller can
 * keep the previous value until the field is committed.
 */
export function parseNumberInput(
  text: string,
  min: number,
  max: number,
): Optional<number> {
  const trimmed = text.trim()

  if (trimmed.length === 0) {
    return undefined
  }

  const parsed = Number(trimmed)

  if (!isNumber(parsed) || !Number.isFinite(parsed)) {
    return undefined
  }

  return Math.max(min, Math.min(max, Math.round(parsed)))
}

interface NumberInputProps {
  label: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
}

/**
 * Numeric text field with a local draft.
 *
 * While typing only in-range values are committed, so the draft is never
 * rewritten underneath the user. On blur the draft is normalized: clamped,
 * rounded, or reverted to the current value when the text is not a number.
 */
export function NumberInput({
  label,
  value,
  min,
  max,
  onChange,
}: NumberInputProps) {
  const [draft, setDraft] = useState(String(value))

  useEffect(() => {
    setDraft(String(value))
  }, [value])

  const handleChangeText = (text: string): void => {
    setDraft(text)

    const parsed = parseNumberInput(text, min, max)

    if (isDefined(parsed) && parsed === Number(text.trim())) {
      onChange(parsed)
    }
  }

  const handleBlur = (): void => {
    const parsed = parseNumberInput(draft, min, max)
    const next = isDefined(parsed) ? parsed : value

    setDraft(String(next))

    if (next !== value) {
      onChange(next)
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>

      <TextInput
        style={styles.input}
        value={draft}
        onChangeText={handleChangeText}
        onBlur={handleBlur}
        keyboardType="number-pad"
        selectionColor="#3b82f6"
      />

      <Text style={styles.range}>
        {min}–{max}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {},
  label: {
    marginBottom: 6,
    color: '#cbd5e1',
    fontSize: 14,
  },
  input: {
    height: 40,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 10,
    backgroundColor: '#1e293b',
    color: '#e2e8f0',
    fontSize: 16,
  },
  range: {
    marginTop: 4,
    color: '#64748b',
    fontSize: 12,
  },
})
