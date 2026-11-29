import type { PasskeyLabels, PasskeyLabelsInput } from '@/lib/passkey-labels'
import { passkeyLabelsEn } from '@/translations/labels-en'

/**
 * The texts a component shows: those its `labels` give, over the English ones, so a caller replaces only what it
 * words differently, and texts a newer version adds show in English until the caller words them.
 *
 * @param labels - The texts given, any groups and any of their texts.
 */
export function passkeyLabelsResolve(labels: PasskeyLabelsInput = {}): PasskeyLabels {
  return {
    create: { ...passkeyLabelsEn.create, ...labels.create },
    continue: { ...passkeyLabelsEn.continue, ...labels.continue },
    profile: { ...passkeyLabelsEn.profile, ...labels.profile },
    list: { ...passkeyLabelsEn.list, ...labels.list },
    signOut: { ...passkeyLabelsEn.signOut, ...labels.signOut },
    admin: { ...passkeyLabelsEn.admin, ...labels.admin },
    errors: { ...passkeyLabelsEn.errors, ...labels.errors },
  }
}
