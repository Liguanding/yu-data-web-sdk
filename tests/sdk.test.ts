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

describe('SLS transport', () => {
  it('builds track GET url and sends via Image', async () => {
    const urls: string[] = []
    class MockImage {
      onload: Function | null = null
      onerror: Function | null = null
      set src(v: string) {
        urls.push(v)
        if (this.onload) this.onload()
      }
    }
    ;(global as any).Image = MockImage as any
    ;(window as any).Image = MockImage as any
    sdk.init({
      send_type: 'sls',
      sls: { project: 'myproj', logstore: 'front', region: 'cn-hangzhou', method: 'get' },
      queue_timeout: 0
    })
    const slsSpy = vi.spyOn<any, any>(sdk as any, 'sendSLS')
    sdk.track('SLSClick', { foo: 'bar' })
    ;(sdk as any).flush()
    await new Promise(r => setTimeout(r, 10))
    expect(slsSpy).toHaveBeenCalled()
    slsSpy.mockRestore()
    expect(urls.length).toBeGreaterThan(0)
    const u = urls[0]
    expect(u.includes('https://myproj.cn-hangzhou.log.aliyuncs.com/logstores/front/track')).toBe(true)
    const urlObj = new URL(u)
    expect(urlObj.searchParams.get('APIVersion')).toBe('0.6.0')
  })
})
