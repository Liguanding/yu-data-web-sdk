import { describe, it, expect, beforeEach, vi } from 'vitest'
import { sdk, WebSDK } from '../src/core/index'

// JSDOM environment
declare const window: any

describe('WebSDK core', () => {
  beforeEach(() => {
    // reset config
    sdk.init({
      server_url: 'https://example.com/collect',
      send_type: 'ajax',
      show_log: false
    })
  })

  it('applies max_string_length truncation', async () => {
    const long = 'x'.repeat(2000)
    const spy = vi.spyOn<any, any>(sdk as any, 'send').mockImplementation(() => {})
    sdk.init({ max_string_length: 100 })
    sdk.track('TestEvent', { long })
    const evt = spy.mock.calls.map(c => c[0]).find((e: any) => e.event === 'TestEvent')
    expect(evt.properties.long.length).toBe(100)
    spy.mockRestore()
  })

  it('supports trackHeatMap manual trigger', () => {
    const spy = vi.spyOn<any, any>(sdk as any, 'send').mockImplementation(() => {})
    const el = document.createElement('button')
    el.id = 'btn1'
    el.textContent = '提交'
    sdk.trackHeatMap(el, { foo: 'bar' })
    const call = spy.mock.calls[0][0]
    expect(call.event).toBe('$WebClick')
    expect(call.properties.$element_id).toBe('btn1')
    expect(call.properties.foo).toBe('bar')
    spy.mockRestore()
  })

  it('getPresetProperties returns expected keys', () => {
    const preset = sdk.getPresetProperties()
    expect(preset.$url).toBeDefined()
    expect(preset.$title).toBeDefined()
    expect(preset.$screen_width).toBeDefined()
  })
})

describe('AutoTrack plugin', () => {
  it('respects collect_url filter on click', () => {
    const sendSpy = vi.spyOn<any, any>(sdk as any, 'send').mockImplementation(() => {})
    sdk.init({
      server_url: 'https://example.com/collect',
      heatmap: {
        clickmap: 'default',
        collect_url: () => false
      }
    })
    const click = new MouseEvent('click', { bubbles: true })
    const el = document.createElement('a')
    document.body.appendChild(el)
    el.dispatchEvent(click)
    const clicks = sendSpy.mock.calls.map(c => c[0]).filter((e: any) => e.event === '$WebClick')
    expect(clicks.length).toBe(0)
    sendSpy.mockRestore()
  })
})
