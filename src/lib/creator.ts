const CREATOR_USERNAME_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function normalizeCreatorUsername(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function isValidCreatorUsername(value: string) {
  return CREATOR_USERNAME_PATTERN.test(value) && value.length >= 3 && value.length <= 30
}
