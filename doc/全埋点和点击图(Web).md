# 全埋点与点击图 (Web)

状态：已实现

本文档详细介绍如何在 Web SDK 中开启全埋点功能（自动采集页面浏览、点击、停留），以及如何配置点击图（热力图）。

## 1. 开启全埋点

### 代码示例

在初始化 SDK 时，通过 `heatmap` 参数配置全埋点行为，并调用 `quick('autoTrack')` 开启采集。

```html
<script charset='UTF-8' src="在 github 下载新版本的 sensorsdata.min.js "></script>
<script>
    var sensors = window['sensorsDataAnalytic201505'];
    sensors.init({
        server_url: 'http://test-syg.datasink.sensorsdata.cn/sa?token=xxxxx&project=xxxxxx',
        is_track_single_page: true, // 单页面配置，默认开启
        use_client_time: true, 
        send_type: 'beacon',
        heatmap: {
            // 是否开启点击图，default 表示开启，自动采集 $WebClick 事件
            // 设置 'not_collect' 表示关闭
            clickmap: 'default',
            
            // 是否开启触达图（视区停留），default 表示开启，自动采集 $WebStay 事件
            // 设置 'not_collect' 表示关闭
            scroll_notice_map: 'default'
        } 
    });
    
    // 开启全埋点
    sensors.quick('autoTrack');
</script>
```

Web JS SDK 全埋点包括三种事件：
1. **Web 页面浏览** (`$pageview`)
2. **Web 元素点击** (`$WebClick`)
3. **Web 视区停留** (`$WebStay`)

---

## 2. 全埋点事件详解

### Web 页面浏览 ($pageview)

设置 `sensors.quick('autoTrack')` 后，SDK 会自动收集页面浏览事件及初始来源。

```javascript
// 基础用法
sensors.quick('autoTrack');

// 添加额外自定义属性（例如 platform: 'h5'）
sensors.quick('autoTrack', {
    platform: 'h5'
});
```

### Web 元素点击 ($WebClick)

默认情况下，SDK 仅自动采集 `a`, `input`, `button`, `textarea` 四种元素的点击事件。

**配置方式：**
```javascript
heatmap: {
    clickmap: 'default' // 'default' 开启，'not_collect' 关闭
}
```

### 视区停留事件 ($WebStay)

**配置方式：**
```javascript
heatmap: {
    // 需要 SDK 版本 > 1.9.1
    scroll_notice_map: 'default' // 'default' 开启，'not_collect' 关闭
}
```

**采集逻辑：**
- 当页面发生滚动且停留超过默认时间（4秒）或自定义时间时，发送一次 `$WebStay`。
- 关闭页面时，发送一次 `$WebStay`。
- **注意**：采集基于 `window` 上的 `scroll` 事件。如果滚动区域是在某个 `div` 内部，则无法自动采集。

---

## 3. 扩展元素点击采集

默认只采集 4 种基础标签。如需采集 `div` 或其他标签，需进行额外配置。

### 支持 div 元素自动采集
**版本要求**：v1.15.15+

**采集规则**：
1. `div` 为叶子结点（无子元素）时采集。
2. `div` 中仅包含样式标签 (`mark`, `strong`, `b`, `em`, `i`, `u`, `abbr`, `ins`, `del`, `s`, `sup`) 时采集。

**配置示例**：
```javascript
heatmap: {  
    collect_tags: {
        div: true
    }
}
```

### 支持任意类型元素自动采集
**版本要求**：v1.17.1+ (v1.22.2+ 支持 button/label/li 无限层级)

**注意**：不建议配置超过 3 个任意元素标签（尤其是嵌套标签如 span），否则会导致点击图展示混乱。

**配置示例**：
```javascript
heatmap: {
  clickmap: 'default',
  collect_tags: {
    div: {
        max_level: 1 // 默认 1 (仅叶子 div)。可配置范围 [1, 2, 3]
    },
    li: true,
    img: true
    // ... 其他标签
  }
}
```

### 支持任意层级 div 自动采集 (可视化圈选)
**版本要求**：v1.18.4+, SDG v0.10.0.134+, Edge v0.2.9882+

**开启方式**：
```javascript
heatmap: {
  clickmap: 'default',
  get_vtrack_config: true // 开启服务端圈选配置
}
```
*需服务端开启 `enable_unlimit_position_web_element` 配置。*

### 通过 data-sensors-click 属性采集
**版本要求**：v1.14.23+ (v1.18.13+ 支持无限层级)

给元素添加 `data-sensors-click` 属性，SDK 会自动采集该元素的点击事件。

```html
<div name='test' data-sensors-click>我是测试元素</div>
<li data-sensors-click class='test-li'>我是测试元素</li>
```

### 通过自定义属性配置采集
**版本要求**：v1.15.25+

配置 `track_attr`，自动采集带有指定属性的元素点击。

```javascript
sensors.init({
  heatmap: {
    track_attr: ['hotrep', 'anotherprop', "data-prop2"], // 指定属性名
    clickmap: 'default'
  }
});
```
```html
<p hotrep id="test1">hotrep p tag</p>
<p><strong data-prop2 id="test3">strong with prop2</strong></p>
```

---

## 4. 代码触发点击事件 (trackHeatMap)

如果需要手动触发点击图事件（针对非默认采集元素），可使用 `trackHeatMap`。

```javascript
$('#submit_order').on('click', function() {
    sensors.quick('trackHeatMap', this, {
        customProp1: 'test1', 
        customProp2: 'test2'
    });
});
```

**Vue 示例**：
```javascript
methods: {
    track: function(event) {
        sensors.quick('trackHeatMap', event.target, {
            customProp1: 'value'
        });
    }
}
```

**trackAllHeatMap (v1.12.14+)**：
`trackHeatMap` 仅采集非默认标签。`trackAllHeatMap` 可采集所有标签（包括 a, button 等）。

---

## 5. 详细参数配置

### heatmap 参数 (Web 元素点击)

| 参数名 | 类型 | 说明 | 备注 |
| :--- | :--- | :--- | :--- |
| `clickmap` | string | 'default' 开启, 'not_collect' 关闭 | v1.7+ |
| `loadTimeout` | number | 延迟渲染点击图的时间 (毫秒) | 等待页面元素加载 |
| `collect_url` | function | 返回 true 采集当前页面，false 不采集 | 过滤页面 |
| `collect_element` | function | 返回 true 采集当前元素，false 不采集 | 过滤元素 |
| `custom_property` | function | 返回自定义属性对象 | 优先级低于 trackHeatMap |
| `collect_input` | function | 返回 true 采集 input 内容 | 默认不采集 |
| `element_selector` | string | 设置 'not_use_id' 不使用 ID 作为选择器 | v1.14.12+ |
| `renderRefreshTime` | number | 页面尺寸变化后重新渲染的延时 (毫秒) | |
| `request_timeout` | number | 点击图数据请求超时时间 (毫秒) | 默认 10000 |

**配置示例**：
```javascript
heatmap: {
    clickmap: 'default',
    loadTimeout: 3000,
    collect_url: function() {
        // 只采集首页
        return location.href.indexOf('index.html') > -1;
    },
    collect_element: function(target) {
        // 过滤带有 sensors-disable 属性的元素
        return target.getAttribute('sensors-disable') !== 'true';
    },
    custom_property: function(target) {
        if(target.getAttribute('data') === 'test') {
            return { name: 'aa' };
        }
    }
}
```

### scrollmap 参数 (Web 视区停留)

| 参数名 | 类型 | 说明 |
| :--- | :--- | :--- |
| `collect_url` | function | 返回 true 采集当前页面 |

**heatmap 中与 scrollmap 相关的参数**：

| 参数名 | 类型 | 说明 |
| :--- | :--- | :--- |
| `scroll_notice_map` | string | 'default' 开启, 'not_collect' 关闭 |
| `scroll_delay_time` | number | 有效停留时间阈值 (毫秒)，默认 4000 |
| `scroll_event_duration` | number | 最大停留时长 (秒)，默认 18000 (5小时) |

---

## 6. 点击图原理与配置

点击图依赖 `$pageview` 和 `$WebClick` 事件。

### 点击图数据请求配置
点击图渲染时需要从神策服务器获取数据。由于跨域问题，通常有以下方案：

1.  **URL 参数方式 (推荐)**：点击图 URL 自动携带请求地址，无需额外配置。
2.  **web_url 配置方式**：在 SDK 初始化中配置 `web_url`。

```javascript
sensors.init({
  web_url: 'https://xxx.cn/?project=default'
});
```

**web_url 获取方式**：
如果分析后台地址是 `https://xxx.cn/dashboard/?project=default&product=sbp...`，则 `web_url` 为 `https://xxx.cn/?project=default`。

**注意**：`web_url` 配置的 project 必须与 `server_url` 中的 project 一致。
