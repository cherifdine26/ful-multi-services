import { describe, expect, it } from 'vitest'
import { finishWhatsAppTab } from './whatsapp'

describe('messages WhatsApp du secrétariat', () => {
  it('encode le message et utilise le numéro du secrétariat', () => {
    expect(finishWhatsAppTab(null, 'Nouvelle demande - Nom : Aïcha & B')).toBe(
      'https://wa.me/22943570784?text=Nouvelle%20demande%20-%20Nom%20%3A%20A%C3%AFcha%20%26%20B'
    )
  })
})
