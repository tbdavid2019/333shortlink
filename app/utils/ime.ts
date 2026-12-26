const DEFAULT_SAFARI_GRACE_MS = 120

export function useImeFormGuard(graceMs = DEFAULT_SAFARI_GRACE_MS) {
  let composing = false
  let lastCompositionEndAt = -Infinity

  function onCompositionStart() {
    composing = true
  }

  function onCompositionEnd() {
    composing = false
    lastCompositionEndAt = Date.now()
  }

  function onFocusOut() {
    composing = false
  }

  function isBlocking(event?: KeyboardEvent | Event | null): boolean {
    const keyEvent = event as KeyboardEvent | undefined
    return Boolean(
      composing
      || keyEvent?.isComposing
      || keyEvent?.keyCode === 229
      || Date.now() - lastCompositionEndAt < graceMs,
    )
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Enter' && isBlocking(event)) {
      const target = event.target as HTMLElement | null
      if (!target || target.tagName !== 'TEXTAREA') {
        event.preventDefault()
      }
    }
  }

  return {
    isBlocking,
    formEvents: {
      compositionstart: onCompositionStart,
      compositionend: onCompositionEnd,
      focusout: onFocusOut,
      keydown: onKeyDown,
    },
  }
}
