# 集成文档 (Web SDK)

状态：已实现


本文档介绍如何在 Web 项目中集成数据采集 SDK，包括 Script 标签引入和 NPM 模块化引入两种方式。

## 1. 集成 SDK

### 方式一：Script 标签引入 (传统项目)

适用于静态 HTML、jQuery 项目等传统 Web 环境。

请将 SDK 文件下载到本地，并在页面 `<head>` 中引入：

```html
<!-- 引入 SDK -->
<script charset='UTF-8' src="/dist/web/sensorsdata.js"></script>

<script>
  // 获取 SDK 实例
  var sensors = window['sensorsDataAnalytic201505'];

  // 初始化配置
  sensors.init({
    // 数据接收地址 (必须配置)
    server_url: 'http://test-syg.datasink.sensorsdata.cn/sa?token=xxxxx&project=xxxxxx',
    
    // 单页面配置 (SPA): 默认关闭。开启后自动监听 URL 变化触发 $pageview 事件
    is_track_single_page: true,
    
    // 使用客户端时间
    use_client_time: true,
    
    // 数据发送方式: 'beacon' (推荐), 'ajax', 'image'
    send_type: 'beacon',
    
    // 全埋点配置
    heatmap: {
      // 点击图: 'default' 开启 $WebClick 采集, 'not_collect' 关闭
      clickmap: 'default',
      // 触达图(页面停留): 'default' 开启 $WebStay 采集, 'not_collect' 关闭
      scroll_notice_map: 'not_collect'
    }
  });

  // 开启全埋点 (自动采集 $pageview)
  sensors.quick('autoTrack');
</script>
```

### 方式二：CommonJS / NPM 引入 (现代框架)

适用于 Vue, React, Angular 等构建工具项目。

**安装 SDK:**
```bash
npm install web-log-sdk-javascript -E
```

**在入口文件中引入并初始化:**

```javascript
var sensors = require('web-log-sdk-javascript'); 

sensors.init({
  // 数据接收地址
  server_url: 'YOUR_SERVER_URL',
  
  // 单页面应用支持
  is_track_single_page: true,
  
  use_client_time: true,
  send_type: 'beacon',
  
  heatmap: {
     clickmap: 'default',
     scroll_notice_map: 'not_collect'
  }
});

// 开启 $pageview 自动采集
sensors.quick('autoTrack');
```

---

## 2. SDK 基本配置

### 配置数据接收地址
初始化时，必须配置 `server_url` 参数，指向您的数据接收服务器地址。

### 开启全埋点
通过 `heatmap` 参数对象配置：
- **点击图 (`clickmap`)**: 自动采集元素点击事件 (`$WebClick`)。
- **触达图 (`scroll_notice_map`)**: 自动采集页面停留/滚动事件 (`$WebStay`)。
- **页面浏览**: 通过 `sensors.quick('autoTrack')` 开启 `$pageview` 采集。

### 设置事件公共属性
对于所有事件都需要携带的属性（如当前 URL、来源等），可使用 `registerPage` 注册为公共属性。建议在 `init` 之后，`quick('autoTrack')` 之前调用。

```javascript
sensors.registerPage({
  current_url: location.href,
  referrer: document.referrer,
  app_version: '1.0.0'
});
```

### 用户关联
用于将匿名用户与登录用户关联。目前支持两种模式：
- **简易用户关联 (IDM 2.0)**
- **全域用户关联 (IDM 3.0)**

---

## 3. 功能使用

### 代码埋点 (自定义事件)
使用 `track()` 方法追踪特定的业务行为：

```javascript
sensors.track('BuyProduct', {
  ProductName: "MacBook Pro", 
  ProductPrice: 123.45, 
  IsAddedToFav: false,
});
```

### 调试查看日志
在测试阶段，可在 `init` 配置中设置 `show_log: true`。开启后，浏览器控制台 (Console) 会打印每条触发的事件信息。
**注意**: 上线生产环境时，请务必将 `show_log` 设置为 `false`。

```javascript
sensors.init({
  server_url: '...',
  show_log: true // 开启调试日志
});
```

---

## 4. 高级配置

### 设置用户属性
使用 `setProfile()` 方法设置用户画像属性。如果 Key 已存在，Value 将会被覆盖。

```javascript
sensors.setProfile({
  email: 'xxx@example.com',
  vip_level: 'Gold'
});
```

### App 与 H5 打通
对于嵌入 App 中的 H5 页面：
- 如果 App 端已集成神策 SDK，H5 数据可配置通过 App 通道上报。
- 开启后，H5 事件会自动带上 App 采集的预置属性（如 App 版本、设备 ID）。
- 该功能默认关闭，开启方式请参考《App 打通 H5 集成文档》。
