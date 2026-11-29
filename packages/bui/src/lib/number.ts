/**
 * Rounds to a number of decimals and writes it without trailing zeros or floating point noise, so `0.30000000000000004`
 * becomes `0.3` and `1.50` becomes `1.5`.
 *
 * @param number - Number to write.
 * @param decimals - Decimals to keep.
 */
export const numberFormat = (number: number, decimals: number) => String(Number(number.toFixed(decimals)))
