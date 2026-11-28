import { describe, it, expect } from 'vitest'
import { isEmail, isPhone, safeFileName, fcfa } from './types'
describe('validation', () => {
  it('e-mail', () => { expect(isEmail('a@b.bj')).toBe(true); expect(isEmail('abc')).toBe(false) })
  it('téléphone', () => { expect(isPhone('+229 01 23 45 67')).toBe(true); expect(isPhone('12')).toBe(false) })
  it('nom de fichier sûr', () => { expect(safeFileName('../Passeport é.pdf')).not.toMatch(/[\/\\]/) })
  it('FCFA', () => { expect(fcfa(1500)).toContain('FCFA') })
})
