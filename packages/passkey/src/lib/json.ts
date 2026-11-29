import { z } from 'zod'

/**
 * A value JSON holds. Only raw input is typed this way, such as a request body before its schema checks it, or a record
 * as a storage engine keeps it; everything past a schema has its domain type.
 */
export type Json = null | boolean | number | string | Json[] | { [field: string]: Json }

/** Checks that parsed input is JSON, such as a request body read with `Request.json()`, which is typed `any`. */
export const schemaJson: z.ZodType<Json, Json> = z.json()
