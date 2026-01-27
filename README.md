# YuData Web SDK

一个轻量级、原生 JavaScript 编写的 Web 用户行为采集 SDK。支持全埋点（浏览、点击、停留）、用户关联、设备信息采集，并兼容 Vue/React/Angular 等现代前端框架。

## 📚 项目架构 (Architecture)

本项目采用 **微内核 + 插件化** 的分层架构设计，确保核心轻量且易于扩展。

```
src/
├── core/           # 核心层：负责 SDK 生命周期、配置管理、数据上报
│   ├── index.ts    # WebSDK 主类
│   ├── config.ts   # 配置定义
│   └── types.ts    # 类型定义
├── plugins/        # 插件层：具体的业务功能实现
│   ├── device.ts   # 设备信息采集插件
│   └── autotrack.ts# 全埋点插件 (PV, Click, Stay)
└── utils/          # 工具层：通用工具函数
    └── index.ts    # Logger, Storage, UUID
```

---

## 🚀 快速接入 (Installation)

### 方式一：NPM / Yarn (推荐)

由于本包为私有部署，你可以通过 Git URL 或本地文件安装：

**通过 Git 安装:**
```bash
npm install git+https://github.com/Liguanding/yu-data-web-sdk.git
```

**通过本地 TGZ 安装:**
```bash
npm pack
npm install ./yu-data-web-sdk-1.0.1.tgz
```

**项目中使用 (Vue/React/Angular):**
```javascript
import yuSdk from 'yu-data-web-sdk';

yuSdk.init({
  server_url: 'http://localhost:8081/log', // 你的后端接收地址
  show_log: true, // 开启控制台日志
  is_track_single_page: true, // 开启单页应用路由自动采集
  heatmap: {
    clickmap: 'default',        // 开启点击分析
    scroll_notice_map: 'default' // 开启停留分析
  }
});
```

### 方式二：Script 标签引入

适用于传统 HTML 页面。

```html
<script src="./dist/web-sdk.min.js"></script>

<script>
  YuDataWebSDK.init({
    server_url: 'http://localhost:8081/log',
    show_log: true
  });
</script>
```

---

## 🛠 功能详解 (Features & Usage)

### 1. 初始化配置 (Configuration)

在 `init` 方法中传入配置对象。以下是完整配置参数列表：

#### 基础配置
| 参数 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `server_url` | string | **Required** | 数据接收后端接口地址 |
| `show_log` | boolean | `false` | 是否在控制台打印采集日志 (原 `debug` 字段) |
| `debug` | boolean | `false` | **(Deprecated)** 兼容旧版本，功能同 `show_log` |
| `send_type` | string | `'beacon'` | 发送方式: `'beacon'`(推荐), `'ajax'`, `'image'`, `'sls'` |
| `is_track_single_page` | boolean | `false` | 是否开启 SPA 单页应用路由切换自动采集 |
| `use_client_time` | boolean | `false` | 是否使用客户端时间作为事件发生时间 |
| `max_string_length` | number | `1024` | 字符串属性的最大长度，超长截断 |
| `queue_timeout` | number | `300` | 批量发送的防抖延迟 (毫秒) |
| `datasend_timeout` | number | `8000` | 数据发送超时时间 (毫秒) |
| `cross_subdomain` | boolean | `false` | 是否开启跨子域 Cookie 共享 (如 a.com 与 b.a.com) |

#### 自动采集开关
| 参数 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `autoTrack` | boolean | `true` | 总开关：是否开启自动采集 |
| `disablePageview` | boolean | `false` | 独立开关：禁止采集页面浏览 ($pageview) |
| `disableClick` | boolean | `false` | 独立开关：禁止采集点击事件 ($WebClick) |
| `disableStay` | boolean | `false` | 独立开关：禁止采集停留时长 ($WebStay) |

#### Heatmap 高级配置
通过 `heatmap` 对象配置更细粒度的全埋点行为：

```javascript
heatmap: {
  // 点击图开关
  clickmap: 'default',          // 'default' (开启) | 'not_collect' (关闭)
  
  // 触达图/停留时长开关
  scroll_notice_map: 'default', // 'default' (开启) | 'not_collect' (关闭)
  
  // 自定义可点击标签 (默认采集 a, button, input, textarea)
  collect_tags: {
    div: true,                 // 采集所有 div 点击
    li: { max_level: 2 }       // 采集 li 点击，且只向上查找 2 层
  },
  
  // 自定义元素过滤器 (返回 false 则不采集)
  collect_element: (el) => {
    return el.className !== 'ignore-track';
  },
  
  // 自定义属性 (为点击事件追加属性)
  custom_property: (el) => {
    return { '$element_custom_attr': el.getAttribute('data-id') };
  },
  
  // 停留时长配置
  scroll_delay_time: 4000,      // 停留多长时间算有效停留 (毫秒)
  scroll_event_duration: 18000  // 单次停留最大时长限制 (秒)
}
```

### 2. 用户标识 (User Identity)

SDK 自动生成匿名 ID (`anonymous_id`)。用户登录后，请调用 `login` 进行关联。

```javascript
// 登录关联
yuSdk.login('user_1001');

// 退出登录 (重置为匿名状态)
yuSdk.logout();
```

### 3. 设置事件公共属性 (Common Properties)

如果你希望在所有事件（包括自动采集的 `$pageview`、`$WebClick`）中都添加某些公共属性，可以使用 `registerPage` 方法。

**设置静态属性：**
静态属性在设置后固定不变，适用于项目名称、渠道号等。

```javascript
yuSdk.registerPage({
  project_name: 'Mall_Web',
  channel: 'Google_Ads'
});
```

**设置动态属性：**
动态属性通过函数定义，SDK 会在每次触发事件时重新计算并获取最新值。适用于登录状态、实时等级等。

```javascript
yuSdk.registerPage({
  // 每次 track 时都会执行该函数
  is_login: function() {
    return !!localStorage.getItem('token');
  },
  current_role: function() {
    return window.userRole || 'guest';
  }
});
```

> **注意**：通过 `registerPage` 注册的属性（包括静态和动态计算后的值），最终都会合并到数据结构的 `properties` 字段中。例如上面的 `is_login` 和 `current_role` 会与 `$url`、`$title` 等属性并列。

### 4. 自定义埋点 (Custom Track)

手动上报业务事件：

```javascript
yuSdk.track('BuyProduct', {
  product_name: 'MacBook Pro',
  price: 12999,
  currency: 'CNY'
});
```

### 5. 设置用户属性 (User Profile)

```javascript
yuSdk.setProfile({
  email: 'user@example.com',
  vip_level: 1,
  age: 25
});
```

---

## 🔌 后端对接 (Backend Integration)

SDK 发送的数据格式为 JSON，支持 HTTP POST。

**示例数据:**
```json
{
  "event": "$pageview",
  "type": "track",
  "distinct_id": "user_1001",
  "properties": {
    "$url": "http://localhost/",
    "$title": "Home Page"
  },
  "time": 1735386000000
}
```

后端代码示例请参考: `examples/backend/go/server.go`

---

## 💻 开发与构建 (Development)

```bash
# 安装依赖
npm install

# 编译构建
npm run build
```
