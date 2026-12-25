import { parseNumberInput } from '../NumberInput'

describe('parseNumberInput', () => {
  it('parses a value inside the range', () => {
    expect(parseNumberInput('42', 0, 100)).toBe(42)
  })

  it('clamps a value above the maximum', () => {
    expect(parseNumberInput('150', 0, 100)).toBe(100)
  })

  it('clamps a negative value to the minimum', () => {
    expect(parseNumberInput('-5', 0, 100)).toBe(0)
  })

  it('rounds fractional values', () => {
    expect(parseNumberInput('42.6', 0, 100)).toBe(43)
  })

  it('returns undefined for empty text', () => {
    expect(parseNumberInput('   ', 0, 100)).toBeUndefined()
  })

  it('returns undefined for non-numeric text', () => {
    expect(parseNumberInput('abc', 0, 100)).toBeUndefined()
  })
})
