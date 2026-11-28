const SECRETARIAT_WHATSAPP = '22943570784'

export function prepareWhatsAppTab() {
  const tab = window.open('about:blank', '_blank')
  if (tab) tab.opener = null
  return tab
}

export function finishWhatsAppTab(tab: Window | null, message: string) {
  const url = `https://wa.me/${SECRETARIAT_WHATSAPP}?text=${encodeURIComponent(message)}`
  if (!tab || tab.closed) return url
  tab.location.href = url
  return ''
}

export function closeWhatsAppTab(tab: Window | null) {
  if (tab && !tab.closed) tab.close()
}
