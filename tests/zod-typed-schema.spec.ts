import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import {
  buildObjectShapes,
  getArrayElementSchema,
  getBaseType,
  getDefaultValueInZodStack,
  getEnumOptions,
  isFieldRequired,
} from '../app/components/ui/auto-form/utils'
import { toTypedSchema } from '../app/utils/zod-typed-schema'

describe('zod v4 typed schema & auto-form compatibility', () => {
  const LinkEditLikeSchema = z.object({
    url: z.string().trim().url(),
    slug: z.string().trim().default('abc123'),
    counter: z.number().default(() => 7),
    optional: z.object({
      comment: z.string().optional(),
      transitionMode: z.enum(['inherit', 'on', 'off']).default('inherit'),
      ogMode: z.enum(['inherit', 'custom', 'passthrough']).default('inherit'),
      expiration: z.coerce.date().optional(),
    }).optional(),
    tags: z.array(z.string()).optional(),
  })

  it('casts partial values with Zod 4 defaults without throwing', () => {
    const typed = toTypedSchema(LinkEditLikeSchema)
    const castResult = typed.cast?.({
      url: 'not-a-valid-url',
    })

    expect(castResult).toEqual({
      url: 'not-a-valid-url',
      slug: 'abc123',
      counter: 7,
      optional: undefined,
      tags: undefined,
    })
  })

  it('parses valid and invalid payloads including Zod 4 unions', async () => {
    const typed = toTypedSchema(LinkEditLikeSchema)

    const valid = await typed.parse({
      url: 'https://example.com',
    })
    expect(valid.errors).toEqual([])
    expect(valid.value).toMatchObject({
      url: 'https://example.com',
      slug: 'abc123',
      counter: 7,
    })

    const invalid = await typed.parse({
      url: 'invalid',
    })
    expect(invalid.errors.length).toBeGreaterThan(0)
    expect(invalid.errors[0]?.path).toBe('url')

    const unionSchema = toTypedSchema(z.union([
      z.object({ a: z.string() }),
      z.object({ b: z.number() }),
    ]))
    const unionInvalid = await unionSchema.parse({})
    expect(unionInvalid.errors.some(e => e.path === 'a')).toBe(true)
    expect(unionInvalid.errors.some(e => e.path === 'b')).toBe(true)
  })

  it('describes root, nested optional, and array paths accurately', () => {
    const typed = toTypedSchema(LinkEditLikeSchema)

    expect(typed.describe?.()).toEqual({ required: true, exists: true })
    expect(typed.describe?.('url')).toEqual({ required: true, exists: true })
    expect(typed.describe?.('optional.comment')).toEqual({ required: false, exists: true })
    expect(typed.describe?.('tags.0')).toEqual({ required: true, exists: true })
    expect(typed.describe?.('nonexistent')).toEqual({ required: false, exists: false })
  })

  it('extracts auto-form types, enum options, defaults, required flags, and array elements for Zod 4', () => {
    const shapes = buildObjectShapes(LinkEditLikeSchema.shape)

    expect(shapes.url?.type).toBe('ZodString')
    expect(shapes.url?.required).toBe(true)

    expect(shapes.slug?.type).toBe('ZodString')
    expect(shapes.slug?.default).toBe('abc123')
    expect(shapes.slug?.required).toBe(true)

    expect(shapes.counter?.type).toBe('ZodNumber')
    expect(shapes.counter?.default).toBe(7)

    expect(shapes.optional?.type).toBe('ZodObject')
    expect(shapes.optional?.required).toBe(false)

    const optionalObject = shapes.optional?.schema as unknown as z.ZodObject<any>
    const optionalShapes = buildObjectShapes(optionalObject.shape)

    expect(optionalShapes.transitionMode?.type).toBe('ZodEnum')
    expect(optionalShapes.transitionMode?.options).toEqual(['inherit', 'on', 'off'])
    expect(optionalShapes.transitionMode?.default).toBe('inherit')

    expect(optionalShapes.expiration?.type).toBe('ZodDate')
    expect(optionalShapes.expiration?.required).toBe(false)

    const arrSchema = z.array(z.number()).default([1]) as unknown as z.ZodAny
    expect(getBaseType(arrSchema)).toBe('ZodArray')
    expect(getDefaultValueInZodStack(arrSchema)).toEqual([1])
    expect(getEnumOptions(LinkEditLikeSchema.shape.optional.unwrap().shape.ogMode as unknown as z.ZodAny)).toBeUndefined()
    expect(isFieldRequired(LinkEditLikeSchema.shape.optional as unknown as z.ZodAny)).toBe(false)

    const el = getArrayElementSchema(arrSchema)
    expect(el ? getBaseType(el) : '').toBe('ZodNumber')
  })
})
