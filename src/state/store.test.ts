import { describe, expect, it, vi } from 'vitest'
import { emptyData } from './defaults'
import { STORAGE_KEY, loadData, parseJson } from './storage'
import { createStore } from './store'

const addTask = { type: 'task/add', id: 'a', now: 1, input: { title: 'Test', priority: 'low', due: null, rounds: 0 } } as const

describe('Speichern und Laden', () => {
  it('schreibt jede Änderung sofort und liest sie wieder', () => {
    createStore(localStorage).dispatch(addTask)
    expect(createStore(localStorage).getData().tasks[0]?.title).toBe('Test')
  })

  it('verwirft kaputte Einträge und behält die heilen', () => {
    const data = parseJson(
      JSON.stringify({
        version: 1,
        tasks: [{ id: 'a', title: 'Gut', priority: 'egal', due: '2026-02-31', rounds: 99 }, { id: 'b' }, null, 'x'],
        notes: { '2026-01-01': 'ok', unsinn: 'weg', '2026-01-02': 5 },
        settings: { focusMinutes: 9999, shortBreakMinutes: 'x', theme: 'pink', sky: 'grün', ambientVolume: 400 },
        timer: { mode: 'focus', status: 'running', durationMs: -1 },
      }),
    )
    expect(data?.tasks).toEqual([
      { id: 'a', title: 'Gut', priority: 'medium', due: null, rounds: 8, pinned: false, createdAt: 0, completedAt: null },
    ])
    expect(data?.notes).toEqual({ '2026-01-01': 'ok' })
    expect(data?.settings).toMatchObject({
      focusMinutes: 120,
      shortBreakMinutes: 5,
      theme: 'system',
      sky: 'auto',
      ambient: 'off',
      ambientVolume: 100,
      shortcuts: true,
    })
    expect(data?.timer.status).toBe('idle')
  })

  it('legt unlesbare Daten beiseite, statt sie zu überschreiben', () => {
    localStorage.setItem(STORAGE_KEY, '{kaputt')
    expect(loadData(localStorage)).toEqual(emptyData())
    expect(localStorage.getItem(`${STORAGE_KEY}:unlesbar`)).toBe('{kaputt')
  })

  it('meldet, wenn der Browser nicht speichert, und arbeitet trotzdem weiter', () => {
    const store = createStore(localStorage)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('voll', 'QuotaExceededError')
    })
    store.dispatch(addTask)
    expect(store.isSaving()).toBe(false)
    expect(store.getData().tasks).toHaveLength(1)
  })

  it('übernimmt Änderungen aus einem anderen Tab', () => {
    const store = createStore(localStorage)
    const listener = vi.fn()
    store.subscribe(listener)
    const newValue = JSON.stringify({ ...emptyData(), notes: { '2026-01-01': 'aus Tab 2' } })
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY, newValue, storageArea: localStorage }))
    expect(listener).toHaveBeenCalledOnce()
    expect(store.getData().notes['2026-01-01']).toBe('aus Tab 2')
  })
})
