/**
 * Words a wait in seconds as minutes or seconds.
 *
 * @param seconds - The wait.
 */
export const wait = (seconds: number) => (seconds > 90 ? `${Math.ceil(seconds / 60)} minutes` : `${seconds} seconds`)
