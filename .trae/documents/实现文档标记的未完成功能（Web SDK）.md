## 现状结论
- 已逐份阅读 `/doc` 目录 5 篇文档并检索关键字“未实现/待完成”，未发现任何明确标记为“未实现/待完成”的条目（全文检索无匹配）。
- 因此，严格按第 1 步的筛选条件，当前无“必须实现”的未完成功能。
- 为提升文档与代码的一致性与完整度，建议按“文档能力清单 ↔ 代码现状”进行差异补齐；以下为建议补充实现项。

## 建议补充实现（文档能力对齐）
1. `trackHeatMap`/`trackAllHeatMap` API：支持手动触发点击事件采集，含“任意标签”采集开关。
2. `collect_tags.max_level` 与无限层级：在 `div/li/img/label/button` 等标签中支持层级限制与可视化圈选预留。
3. 视区停留参数：实现 `scroll_delay_time`（默认 4000ms）与 `scroll_event_duration`（默认 18000s）及滚动停留触发逻辑。
4. 预置属性：提供 `getPresetProperties()` 与 `preset_properties` 配置；`quick('isReady', cb)` 保持兼容。
5. 发送通道选择：尊重 `send_type`（`beacon`/`ajax`/`image`）与 `queue_timeout`、`datasend_timeout` 队列/超时控制。
6. 页面/元素过滤与属性采集：`collect_url`（页面白名单）、`track_attr`（指定属性的元素自动采集）。
7. 跨子域：支持 `cross_subdomain` 的 Cookie 域级设置（保留 LocalStorage 回退）。
8. 属性长度限制：在事件组装阶段按 `max_string_length` 截断字符串属性。
9. 渠道来源识别：`source_channel` 与 `source_type` 的 URL 参数解析与归因属性写入。
10. 点击图数据地址：如需，支持 `web_url` 作为点击图数据请求端点的辅助配置。

## 技术方案与实现路径
- 核心类与配置
  - 扩展 `SDKConfig` 与 `HeatmapConfig`（`src/core/config.ts:16-30`、`src/core/config.ts:2-14`）；新增 `collect_url`、`track_attr`、`preset_properties`、`source_*`、`queue_timeout`、`datasend_timeout`、`cross_subdomain` 等字段。
  - 在 `WebSDK` 里新增：`getPresetProperties()`、`trackHeatMap()`、`trackAllHeatMap()`（`src/core/index.ts:7` 起）。
  - 事件发送通道：在 `send()` 中按 `send_type` 分支执行（现有实现于 `src/core/index.ts:232-256`，扩展为 `beacon/fetch(Image)/XHR`，并增加队列与超时控制）。
- 全埋点插件
  - 点击采集：在 `AutoTrackPlugin` 的 `isTrackable()`（`src/plugins/autotrack.ts:136-151`）读取 `collect_tags[tag]` 支持 `boolean | { max_level }`；实现祖先层级限制与“data-sensors-click”优先级。
  - 视区停留：替换当前 unload/visibility-only 方案（`src/plugins/autotrack.ts:107-131`），增加滚动监听、停留计时与 `scroll_delay_time/scroll_event_duration`。
  - 页面/元素过滤：在点击与停留采集前评估 `collect_url` 与 `collect_element`；属性扩展保留 `custom_property`、`collect_input`（已部分实现于 `src/plugins/autotrack.ts:95-101`、`src/plugins/autotrack.ts:154-163`）。
- 预置属性与公共属性
  - `DeviceInfoPlugin` 已注入设备属性（`src/plugins/device.ts:24-34`）；新增 `getPresetProperties()` 汇总 `$url/$title/$referrer/$sdk_version/$screen_*` 等（`src/core/index.ts:48-61` 的 `quick('isReady')` 回调保持兼容）。
- 身份关联
  - 现有 `identify/login/logout/bind/unbind/resetAnonymousIdentity` 基本覆盖（参考 `src/core/index.ts:95-150`、`src/core/index.ts:116-150`）；按文档事件名保持 `$SignUp/$BindID/$UnbindID` 与 `identities` 字段结构。

## 测试与质量保障
- 测试技术栈：`Vitest + jsdom`（TypeScript 友好，轻量），新增到 devDependencies 与 Rollup 并行使用。
- 单元测试
  - 事件通道：三种 `send_type` 的触发与失败回退；队列与超时。
  - 公共/动态属性：函数型动态属性求值与异常容错。
  - 预置属性：`getPresetProperties()` 返回值完整性与稳定性。
  - 身份关联：`identify/login/logout/bind/unbind/resetAnonymousIdentity` 行为与事件载荷。
  - 长度限制：`max_string_length` 截断覆盖。
- 集成测试（jsdom 场景）
  - PV：`is_track_single_page` 下的 `pushState/replaceState/hashchange/popstate` 触发 `$pageview`。
  - Click：`collect_tags/max_level`、`data-sensors-click`、`track_attr`；`collect_element/custom_property/collect_input`。
  - Stay：滚动+停留触发、阈值与最大时长、`beforeunload/visibilitychange` 兜底。
- 性能与安全
  - 点击采集节流/去重、选择器长度限制；不采集敏感字段值；不输出敏感日志（`show_log` 生产关闭）。

## 文档与注释
- 代码内以 TSDoc 形式补充方法/参数说明；API 文档从类型定义自动生成。
- 更新 5 篇文档：
  - 标注新增与实现完成的能力点；示例与配置字段对齐当前 SDK。
  - 明确“默认值/版本要求/限制”与“常见坑”。

## 验收与不破坏性要求
- 回归现有功能：PV/Click/Stay、设备信息、身份关联仍按现有方式工作。
- 新增自动化测试全部通过；`dist` 构建不变更外部暴露入口与命名。
- 发送失败不抛出未捕获异常；无阻塞渲染/滚动。

## 需要确认
- 文档未标注“未实现/待完成”项，是否同意按上述“建议补充实现”列表推进，以实现文档能力的完整对齐与测试覆盖？