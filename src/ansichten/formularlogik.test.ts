import { describe, expect, it } from 'vitest'
import { leererEntwurf, pruefe, type Entwurf } from './formularlogik'

const voll: Entwurf = { ...leererEntwurf(['rasur']), ziel: { name: ' Kreta ' }, start: '2027-08-01', ende: '2027-08-10', transport: 'flugzeug', gepaeck: 'handgepaeck', unterkunft: 'hotel' }

describe('Formular', () => {
  it('meldet alle fehlenden Pflichtfelder', () => {
    expect(Object.keys((pruefe(leererEntwurf([])) as { fehler: object }).fehler)).toEqual(['ziel', 'start', 'ende', 'transport', 'unterkunft'])
    expect(pruefe({ ...voll, gepaeck: null })).toHaveProperty('fehler.gepaeck')
  })
  it('meldet vertauschte Daten', () => expect(pruefe({ ...voll, ende: '2027-07-01' })).toHaveProperty('fehler.ende'))
  it('liefert geprüfte Reisedaten', () => {
    expect(pruefe(voll)).toMatchObject({ daten: { ziel: { name: 'Kreta' }, gepaeck: 'handgepaeck', extras: ['rasur'] } })
  })
  it('verwirft die Gepäckart, wenn doch das Auto gewählt ist', () => {
    expect(pruefe({ ...voll, transport: 'auto' })).toMatchObject({ daten: { gepaeck: null } })
  })
})
