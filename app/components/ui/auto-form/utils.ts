import type { z } from 'zod'
import type { Shape } from './interface'

// TODO: This should support recursive ZodEffects but TypeScript doesn't allow circular type definitions.
export type ZodObjectOrWrapped =
  | z.ZodObject<any, any>
  | z.ZodEffects<z.ZodObject<any, any>>

interface ZodDefLike {
  type?: string
  typeName?: string
  defaultValue?: unknown
  innerType?: z.ZodAny
  schema?: z.ZodAny
  in?: z.ZodAny
  values?: unknown
  entries?: Record<string, unknown>
  element?: z.ZodAny
}

const ZOD_V4_TYPE_MAP: Record<string, string> = {
  string: 'ZodString',
  boolean: 'ZodBoolean',
  date: 'ZodDate',
  enum: 'ZodEnum',
  number: 'ZodNumber',
  int: 'ZodNumber',
  float: 'ZodNumber',
  array: 'ZodArray',
  object: 'ZodObject',
}

export function getZodDef(schema: unknown): ZodDefLike | undefined {
  if (!schema || typeof schema !== 'object')
    return undefined
  const record = schema as Record<string, any>
  return (record.def ?? record._def ?? record._zod?.def) as ZodDefLike | undefined
}

/**
 * Beautify a camelCase string.
 * e.g. "myString" -> "My String"
 */
export function beautifyObjectName(string: string) {
  // Remove bracketed indices
  // if numbers only return the string
  let output = string.replace(/\[\d+\]/g, '').replace(/([A-Z])/g, ' $1')
  output = output.charAt(0).toUpperCase() + output.slice(1)
  return output
}

/**
 * Parse string and extract the index
 * @param string
 * @returns index or undefined
 */
export function getIndexIfArray(string: string) {
  const indexRegex = /\[(\d+)\]/
  // Match the index
  const match = string.match(indexRegex)
  // Extract the index (number)
  const index = match ? Number.parseInt(match[1]) : undefined
  return index
}

/**
 * Get the lowest level Zod type.
 * This will unpack optionals, refinements, etc.
 */
export function getBaseSchema<
  ChildType extends z.ZodAny | z.AnyZodObject = z.ZodAny,
>(schema: ChildType | z.ZodEffects<ChildType>): ChildType | null {
  if (!schema)
    return null
  const def = getZodDef(schema)
  if (!def)
    return schema as ChildType
  if (def.innerType)
    return getBaseSchema(def.innerType as ChildType)

  if (def.schema)
    return getBaseSchema(def.schema as ChildType)

  if (def.type === 'pipe' && def.in)
    return getBaseSchema(def.in as ChildType)

  return schema as ChildType
}

/**
 * Get the type name of the lowest level Zod type.
 * This will unpack optionals, refinements, etc.
 */
export function getBaseType(schema: z.ZodAny) {
  const baseSchema = getBaseSchema(schema)
  const def = getZodDef(baseSchema)
  if (!def)
    return ''
  if (def.typeName)
    return def.typeName
  return def.type ? (ZOD_V4_TYPE_MAP[def.type] ?? def.type) : ''
}

/**
 * Search for a "ZodDefault" in the Zod stack and return its value.
 */
export function getDefaultValueInZodStack(schema: z.ZodAny): any {
  const def = getZodDef(schema)
  if (!def)
    return undefined

  if (def.type === 'default' || def.typeName === 'ZodDefault') {
    return typeof def.defaultValue === 'function'
      ? (def.defaultValue as () => unknown)()
      : def.defaultValue
  }

  if (def.innerType) {
    return getDefaultValueInZodStack(def.innerType)
  }
  if (def.schema) {
    return getDefaultValueInZodStack(def.schema)
  }
  if (def.type === 'pipe' && def.in) {
    return getDefaultValueInZodStack(def.in)
  }

  return undefined
}

export function getObjectFormSchema(
  schema: ZodObjectOrWrapped,
): z.ZodObject<any, any> {
  const def = getZodDef(schema)
  if (def?.typeName === 'ZodEffects' && def.schema) {
    return getObjectFormSchema(def.schema as ZodObjectOrWrapped)
  }
  if (def?.type === 'pipe' && def.in) {
    return getObjectFormSchema(def.in as ZodObjectOrWrapped)
  }
  return schema as z.ZodObject<any, any>
}

export function getEnumOptions(baseItem: z.ZodAny | null): string[] | undefined {
  if (!baseItem)
    return undefined
  const record = baseItem as unknown as Record<string, any>
  if (Array.isArray(record.options))
    return record.options as string[]

  const def = getZodDef(baseItem)
  let options = def?.values ?? (def?.entries ? Object.values(def.entries) : undefined)
  if (!Array.isArray(options) && options && typeof options === 'object')
    options = Object.values(options)
  return Array.isArray(options) ? options as string[] : undefined
}

export function isFieldRequired(schema: z.ZodAny): boolean {
  const def = getZodDef(schema)
  const type = def?.typeName ?? def?.type ?? ''
  return !['ZodOptional', 'ZodNullable', 'optional', 'nullable'].includes(type)
}

export function getArrayElementSchema(schema: z.ZodAny): z.ZodAny | null {
  const def = getZodDef(schema)
  if (!def)
    return null
  if (def.type === 'default' || def.typeName === 'ZodDefault') {
    return def.innerType ? getArrayElementSchema(def.innerType) : null
  }
  if (def.element)
    return def.element
  if (def.type && typeof def.type !== 'string')
    return def.type as unknown as z.ZodAny
  return null
}

export function buildObjectShapes<T extends Record<string, any>>(
  shape: T,
  useRawItemAsSchema = false,
): Record<string, Shape> {
  const val: Record<string, Shape> = {}
  Object.keys(shape).forEach((name) => {
    const item = shape[name] as z.ZodAny
    const baseItem = getBaseSchema(item) as z.ZodAny
    val[name] = {
      type: getBaseType(item),
      default: getDefaultValueInZodStack(item),
      options: getEnumOptions(baseItem),
      required: isFieldRequired(item),
      schema: useRawItemAsSchema ? item : baseItem,
    }
  })
  return val
}

function isIndex(value: unknown): value is number {
  return Number(value) >= 0
}
/**
 * Constructs a path with dot paths for arrays to use brackets to be compatible with vee-validate path syntax
 */
export function normalizeFormPath(path: string): string {
  const pathArr = path.split('.')
  if (!pathArr.length)
    return ''

  let fullPath = String(pathArr[0])
  for (let i = 1; i < pathArr.length; i++) {
    if (isIndex(pathArr[i])) {
      fullPath += `[${pathArr[i]}]`
      continue
    }

    fullPath += `.${pathArr[i]}`
  }

  return fullPath
}

type NestedRecord = Record<string, unknown> | { [k: string]: NestedRecord }
/**
 * Checks if the path opted out of nested fields using `[fieldName]` syntax
 */
export function isNotNestedPath(path: string) {
  return /^\[.+\]$/.test(path)
}
function isObject(obj: unknown): obj is Record<string, unknown> {
  return obj !== null && !!obj && typeof obj === 'object' && !Array.isArray(obj)
}
function isContainerValue(value: unknown): value is Record<string, unknown> {
  return isObject(value) || Array.isArray(value)
}
function cleanupNonNestedPath(path: string) {
  if (isNotNestedPath(path))
    return path.replace(/\[|\]/g, '')

  return path
}

/**
 * Gets a nested property value from an object
 */
export function getFromPath<TValue = unknown>(object: NestedRecord | undefined, path: string): TValue | undefined
export function getFromPath<TValue = unknown, TFallback = TValue>(
  object: NestedRecord | undefined,
  path: string,
  fallback?: TFallback,
): TValue | TFallback
export function getFromPath<TValue = unknown, TFallback = TValue>(
  object: NestedRecord | undefined,
  path: string,
  fallback?: TFallback,
): TValue | TFallback | undefined {
  if (!object)
    return fallback

  if (isNotNestedPath(path))
    return object[cleanupNonNestedPath(path)] as TValue | undefined

  const resolvedValue = (path || '')
    .split(/\.|\[(\d+)\]/)
    .filter(Boolean)
    .reduce((acc, propKey) => {
      if (isContainerValue(acc) && propKey in acc)
        return acc[propKey]

      return fallback
    }, object as unknown)

  return resolvedValue as TValue | undefined
}

type Booleanish = boolean | 'true' | 'false'

export function booleanishToBoolean(value: Booleanish) {
  switch (value) {
    case 'true':
    case true:
      return true
    case 'false':
    case false:
      return false
  }
}

export function maybeBooleanishToBoolean(value?: Booleanish) {
  return value ? booleanishToBoolean(value) : undefined
}
