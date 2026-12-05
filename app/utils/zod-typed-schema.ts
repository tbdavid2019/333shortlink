import type { TypedSchema } from 'vee-validate'
import type { z } from 'zod'

interface ZodDefLike {
  type?: string
  typeName?: string
  defaultValue?: unknown
  innerType?: z.ZodTypeAny
  schema?: z.ZodTypeAny
  in?: z.ZodTypeAny
  element?: z.ZodTypeAny
  typeSchema?: z.ZodTypeAny
}

interface ZodIssueLike {
  code?: string
  message: string
  path: PropertyKey[]
  errors?: ZodIssueLike[][]
  unionErrors?: Array<{ issues: ZodIssueLike[] }>
}

function getZodDef(schema: unknown): ZodDefLike | undefined {
  if (!schema || typeof schema !== 'object')
    return undefined
  const record = schema as Record<string, any>
  return (record.def ?? record._def ?? record._zod?.def) as ZodDefLike | undefined
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    return false
  const proto = Object.getPrototypeOf(value)
  return proto === null || proto === Object.prototype
}

function mergeDefaults(target: Record<string, unknown>, source: Record<string, unknown>): Record<string, unknown> {
  for (const key of Object.keys(source)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype')
      continue
    const srcVal = source[key]
    const tgtVal = target[key]
    if (isPlainObject(srcVal) && isPlainObject(tgtVal)) {
      target[key] = mergeDefaults({ ...tgtVal }, srcVal)
    }
    else {
      target[key] = srcVal
    }
  }
  return target
}

function isIndex(value: string): boolean {
  return /^\d+$/.test(value)
}

function normalizeFormPath(path: string): string {
  const pathArr = path.split('.')
  if (!pathArr.length)
    return ''

  let fullPath = String(pathArr[0])
  for (let i = 1; i < pathArr.length; i++) {
    const segment = pathArr[i]!
    if (isIndex(segment)) {
      fullPath += `[${segment}]`
      continue
    }
    fullPath += `.${segment}`
  }

  return fullPath
}

function isNotNestedPath(path: string): boolean {
  return /^\[.+\]$/.test(path)
}

function cleanupNonNestedPath(path: string): string {
  return isNotNestedPath(path) ? path.slice(1, -1) : path
}

function unwrapSchema(schema: z.ZodTypeAny): z.ZodTypeAny {
  let current: z.ZodTypeAny | undefined = schema
  const seen = new Set<unknown>()
  while (current && !seen.has(current)) {
    seen.add(current)
    const def = getZodDef(current)
    if (!def)
      break
    if (def.innerType) {
      current = def.innerType
      continue
    }
    if (def.schema) {
      current = def.schema
      continue
    }
    if (def.type === 'pipe' && def.in) {
      current = def.in
      continue
    }
    break
  }
  return current || schema
}

function getDefaults(schema: z.ZodTypeAny): unknown {
  const def = getZodDef(schema)
  if (!def)
    return undefined

  if (def.type === 'default' || def.typeName === 'ZodDefault') {
    return typeof def.defaultValue === 'function'
      ? (def.defaultValue as () => unknown)()
      : def.defaultValue
  }

  if (def.type === 'object' || def.typeName === 'ZodObject') {
    const shape = (schema as z.ZodObject<any>).shape
    return Object.fromEntries(
      Object.entries(shape).map(([key, value]) => [key, getDefaults(value as z.ZodTypeAny)]),
    )
  }

  return undefined
}

function getSchemaForPath(path: string, schema: z.ZodTypeAny): z.ZodTypeAny | null {
  const baseRoot = unwrapSchema(schema)
  const rootDef = getZodDef(baseRoot)
  if (rootDef?.type !== 'object' && rootDef?.typeName !== 'ZodObject')
    return null

  if (isNotNestedPath(path)) {
    const shape = (baseRoot as z.ZodObject<any>).shape
    return (shape[cleanupNonNestedPath(path)] as z.ZodTypeAny) || null
  }

  const segments = (path || '').split(/\.|\[(\d+)\]/).filter(Boolean)
  let current: z.ZodTypeAny | null = schema
  for (const segment of segments) {
    if (!current)
      return null

    const unwrapped = unwrapSchema(current)
    const def = getZodDef(unwrapped)
    if (def?.type === 'object' || def?.typeName === 'ZodObject') {
      const shape = (unwrapped as z.ZodObject<any>).shape
      current = (shape[segment] as z.ZodTypeAny) || null
      continue
    }
    if (isIndex(segment) && (def?.type === 'array' || def?.typeName === 'ZodArray')) {
      const elementSchema = def.element || (typeof def.type !== 'string' ? def.type : undefined)
      current = (elementSchema as z.ZodTypeAny) || null
      continue
    }
    return null
  }

  return current
}

function processIssues(
  issues: ZodIssueLike[],
  errors: Record<string, { errors: string[], path: string }>,
) {
  for (const issue of issues) {
    const path = normalizeFormPath(issue.path.map(String).join('.'))
    if (issue.code === 'invalid_union') {
      if (Array.isArray(issue.errors)) {
        processIssues(issue.errors.flat(), errors)
      }
      else if (Array.isArray(issue.unionErrors)) {
        processIssues(issue.unionErrors.flatMap(ue => ue.issues), errors)
      }
      if (!path)
        continue
    }

    if (!errors[path]) {
      errors[path] = { errors: [], path }
    }
    errors[path].errors.push(issue.message)
  }
}

/**
 * Creates a vee-validate TypedSchema adapter compatible with Zod v4 (and v3).
 */
export function toTypedSchema<TSchema extends z.ZodTypeAny>(
  zodSchema: TSchema,
  opts?: Parameters<TSchema['safeParseAsync']>[1],
): TypedSchema<z.input<TSchema>, z.output<TSchema>> {
  return {
    __type: 'VVTypedSchema',
    async parse(values) {
      const result = await zodSchema.safeParseAsync(values, opts)
      if (result.success) {
        return {
          value: result.data,
          errors: [],
        }
      }
      const errors: Record<string, { errors: string[], path: string }> = {}
      processIssues(result.error.issues as ZodIssueLike[], errors)
      return {
        errors: Object.values(errors),
      }
    },
    cast(values) {
      try {
        return zodSchema.parse(values) as z.input<TSchema>
      }
      catch {
        const defaults = getDefaults(zodSchema)
        if (isPlainObject(defaults) && isPlainObject(values)) {
          return mergeDefaults({ ...defaults }, values) as z.input<TSchema>
        }
        return values as z.input<TSchema>
      }
    },
    describe(path) {
      try {
        if (!path) {
          return {
            required: !zodSchema.isOptional(),
            exists: true,
          }
        }
        const fieldSchema = getSchemaForPath(String(path), zodSchema)
        if (!fieldSchema) {
          return {
            required: false,
            exists: false,
          }
        }
        return {
          required: !fieldSchema.isOptional(),
          exists: true,
        }
      }
      catch {
        return {
          required: false,
          exists: false,
        }
      }
    },
  }
}
