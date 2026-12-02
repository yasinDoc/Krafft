import { describe, expect, it, vi } from 'vitest'
import { userMessage } from '@/lib/errors'
import imageLoader from '@/lib/image-loader'

describe('userMessage', () => {
  it('passes through business-rule errors from our SQL functions', () => {
    expect(userMessage({ code: 'P0001', message: 'Only 2 left of "Quilt".' })).toBe('Only 2 left of "Quilt".')
  })
  it('hides internal errors', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(userMessage({ code: 'XX000', message: 'relation "secret" does not exist' })).toMatch(/Something went wrong/)
    spy.mockRestore()
  })
  it('maps RLS violations to a generic message', () => {
    expect(userMessage({ code: '42501', message: 'new row violates row-level security policy' })).toBe(
      'You are not allowed to do that.',
    )
  })
})

describe('imageLoader', () => {
  it('adds Cloudinary transforms', () => {
    expect(imageLoader({ src: 'https://res.cloudinary.com/k/image/upload/v1/a.jpg', width: 640 })).toBe(
      'https://res.cloudinary.com/k/image/upload/f_auto,q_auto,c_limit,w_640/v1/a.jpg',
    )
  })
  it('leaves other sources alone', () => {
    expect(imageLoader({ src: '/icon.svg', width: 64 })).toBe('/icon.svg')
  })
})
