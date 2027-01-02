// Who the work kept on this device belongs to.
//
// One browser can hold a personal and a work account (the SDK's account
// switch), or be used by several people. What an account saves here (signatures,
// lib/localSignatures.ts) is that account's and shown to it alone; it is kept,
// never deleted, and is there again when they come back. What was saved signed
// out has no owner and is everybody's, and so is anything saved before this.
//
// `undefined` = not known yet: a page asks who is signed in after it has
// started. Until then only what is everybody's is shown.

export type DeviceOwner = string | null | undefined

let owner: DeviceOwner
const listeners = new Set<() => void>()

export const deviceOwner = (): DeviceOwner => owner

export function setDeviceOwner(next: string | null): void {
  if (next === owner) return
  owner = next
  for (const l of [...listeners]) l()
}

export function onDeviceOwner(fn: () => void): () => void {
  listeners.add(fn)
  return () => { listeners.delete(fn) }
}
