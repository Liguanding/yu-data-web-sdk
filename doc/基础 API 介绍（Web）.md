# 基础 API 介绍 (Web)

状态：已实现


## 1. SDK 初始化参数

如果使用自动代码生成，一般情况下无需手工修改参数。

| 参数名 | 默认值 | 含义 | 备注 |
| :--- | :--- | :--- | :--- |
| `sdk_url` | 无 | `sensorsdata.min.js` 文件的地址。 | 请从 GitHub 获取并且放在你们自己网站目录下。 |
| `server_url` | 无 | 数据接收地址。 | **必填** |
| `heatmap_url` | 无 | `heatmap.min.js` 文件的地址。 | 神策分析中点击分析及触达分析功能代码。如果 `sensorsdata.min.js` 版本 > 1.13.1，则不需要配置。 |
| `web_url` | 无 | 神策分析后台地址。 | 点击分析及触达分析会用到。通常通过 URL 参数自动获取，如需解决 XSS 问题可手动配置。 |
| `heatmap` | 无 | 点击图配置。 | 默认 `{}` 表示不开启。配置成 `{ clickmap:'default', scroll_notice_map:'default' }` 可开启点击和停留采集。 |
| `cross_subdomain` | `true` | 是否在根域下设置 Cookie。 | `true`: 多个子域共享用户 ID；`false`: 不同子域视为不同用户。 |
| `show_log` | `false` | 是否显示调试日志。 | `true` 会在控制台打印发送的数据。 |
| `source_channel` | 无 | 自定义渠道来源参数。 | 默认识别 UTM 参数。如需识别百度 `hmsr` 等，需配置 `['hmsr']`。 |
| `source_type` | 无 | 自定义流量来源配置。 | 用于定义搜索引擎流量、社交流量、搜索关键词等。 |
| `max_string_length` | 1024 | 通用字符串最大长度。 | 超过部分会被截取丢弃。 |
| `send_type` | `image` | 数据发送方式。 | 可选 `'beacon'` (推荐), `'ajax'`, `'image'`。v1.10+ 支持 beacon/ajax。 |
| `queue_timeout` | 300 | 队列发送超时时间 (ms)。 | 超过时间未返回结果，强制发送下一条。 |
| `datasend_timeout` | 8000 | 数据发送超时时间 (ms)。 | 超过时间未返回，强制取消请求。 |
| `preset_properties` | 无 | 预置属性配置对象。 | 控制是否开启 `$latest` 相关属性及 `$url` 作为公共属性。 |
| `is_track_single_page` | `false` | 是否开启单页面 (SPA) 自动采集。 | `true`: URL 改变时自动采集 `$pageview`。 |

---

## 2. 事件公共属性

### 设置事件静态公共属性
对于所有事件都需要添加的属性，可在初始化 SDK 后，调用 `registerPage()` 将属性注册为公共属性：

```javascript
// 注册公共属性
sensors.registerPage({
  current_url: location.href,
  referrer: document.referrer
});
```

### 设置事件动态公共属性
可以使用函数作为属性值，SDK 会在每次触发事件时执行该函数获取最新值。
**注意**：函数返回值必须是支持的数据类型（数字、字符串、布尔值、日期、数组），且不能在异步回调中返回。

```javascript
var i = 0;
sensors.registerPage({
  prop_number: function() {
    return ++i; // 返回数字
  },
  prop_boolean: function() {
    return i < 10; // 返回布尔值
  },
  prop_string: function() {
    return "动态字符串"; // 返回字符串
  },
  prop_date: function() {
    return new Date(); // 返回日期类型
  },
  prop_array: function() {
    return ["1", "2", "3"]; // 返回数组
  }
});
```

### 获取预置属性
此方法可获取页面地址、页面标题、前向地址、SDK 版本、屏幕宽高、最近一次相关属性等。
**注意**：这些属性不包含需要后端解析的 IP 及 UA。

```javascript
sensors.quick('isReady', function() {
  var presetProperties = sensors.getPresetProperties();
  console.log(presetProperties);
});
```

---

## 3. 设置用户属性

### setProfile(properties)
直接设置用户的属性，如果属性已存在则**覆盖**。

```javascript
sensors.setProfile({
  email: 'xxx@example.com',
  vipLevel: 'Gold'
});
```

### setOnceProfile(properties)
设置用户属性，如果属性已存在则**不设置**（适用于"首次来源"、"首次登录时间"等）。

```javascript
sensors.setOnceProfile({
  first_login_time: '2023-01-01'
});
```

### appendProfile(properties)
给数组类型的属性**追加**值。

```javascript
// 给 category 增加两个值
sensors.appendProfile({ category: ['玉米', '白菜'] });

// 给 category 增加一个值
sensors.appendProfile({ category: '玉米' });
```

### incrementProfile(properties)
对数值类型的属性进行**累加**（或累减）。

```javascript
// navClick 减 1
sensors.incrementProfile({ 'navClick': -1 });

// navClick 加 2
sensors.incrementProfile({ 'navClick': 2 });

// 直接传入属性名，默认加 1
sensors.incrementProfile('navClick');
```

### deleteProfile()
**删除**当前用户及其所有属性（慎用）。

```javascript
sensors.deleteProfile();
```

### unsetProfile(property)
**删除**当前用户的特定属性。

```javascript
// 删除 email 和 location 属性
sensors.unsetProfile(['email', 'location']);

// 删除 email 属性
sensors.unsetProfile('email');
```
