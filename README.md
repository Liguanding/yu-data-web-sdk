# yu-data-web-sdk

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

- **Core Layer**: 仅包含 SDK 初始化、插件加载机制、数据发送队列（Beacon/XHR）和公共属性管理。
- **Plugin Layer**: 所有具体的数据采集功能（如设备信息、页面自动埋点）均通过插件实现，解耦业务逻辑。
- **Utils Layer**: 提供底层的日志、存储和 ID 生成能力。

---

## 🚀 快速接入 (Installation)

### 方式一：CDN / Script 标签引入

适用于传统 HTML 页面、WordPress、Shopify 等。

```html
<!-- 引入 SDK -->
<script src="./dist/web-sdk.min.js"></script>

<script>
  // 初始化 SDK
  YuDataWebSDK.init({
    serverUrl: 'https://your-api.com/collect', // 数据上报地址
    debug: true,          // 开启调试模式（控制台输出日志）
    autoTrack: true       // 开启全埋点
  });
</script>
```

### 方式二：NPM / ES Module 引入

适用于 Vue, React, Angular, Next.js 等现代化项目。

```javascript
import sdk from '@yu/yu-data-web-sdk'; // 假设已发布或引用本地路径

sdk.init({
  serverUrl: 'https://your-api.com/collect',
  debug: true
});

### 直传阿里云 SLS

无需自建接收服务，直接写入 SLS Logstore：

```javascript
import sdk from '@yu/yu-data-web-sdk';

sdk.init({
  send_type: 'sls',
  sls: {
    project: 'your-project',
    logstore: 'front-log',
    region: 'cn-hangzhou',
    method: 'get'
  }
});

sdk.track('BuyButtonClick', { product_name: 'iPhone 15' });
```

### 通过 GitHub Packages 安装

在使用项目根目录创建 `.npmrc`：

```
@yu:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=YOUR_GITHUB_TOKEN
always-auth=true
```

安装：

```
npm install @yu/yu-data-web-sdk
```
```

---

## 🛠 功能详解与使用 (Features & Usage)

### 1. 初始化配置 (Configuration)

在 `init` 方法中传入配置对象：

| 参数 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `serverUrl` | string | **Required** | 数据接收后端接口地址 |
| `debug` | boolean | `false` | 是否在控制台打印采集日志 |
| `autoTrack` | boolean | `true` | 是否开启所有自动采集功能 |
| `disablePageview` | boolean | `false` | 单独关闭页面浏览采集 |
| `disableClick` | boolean | `false` | 单独关闭点击采集 |
| `disableStay` | boolean | `false` | 单独关闭停留时长采集 |

### 2. 用户标识 (User Identification)

SDK 会自动生成并持久化一个 UUID 作为**匿名 ID** (`anonymous_id`)。

#### 用户登录
当用户登录后，调用 `login` 方法将匿名 ID 与真实用户 ID 关联：

```javascript
// 登录成功后调用
sdk.login('user_12345');
```

#### 退出登录
清除登录状态，SDK 将继续使用匿名 ID：

```javascript
sdk.logout();
```

#### 自定义匿名 ID
如果你需要手动指定匿名 ID（如多端同步）：

```javascript
sdk.identify('device_mac_addr_xxx');
```

### 3. 用户属性 (User Profile)

设置用户的画像属性（如年龄、会员等级）。

```javascript
// 设置用户属性 (覆盖更新)
sdk.setProfile({
  email: 'test@example.com',
  vipLevel: 'Gold',
  age: 25
});

// 设置用户属性 (仅当属性不存在时设置，适用于"首次激活时间"等)
sdk.setProfileOnce({
  first_login_date: '2023-01-01'
});
```

### 4. 自动采集 (Auto Track)

SDK 默认开启以下自动采集功能（由 `AutoTrackPlugin` 提供）：

*   **页面浏览 ($pageview)**:
    *   自动采集 URL, Title, Referrer。
    *   **SPA 支持**: 自动兼容 Vue Router / React Router，在路由切换时自动上报。
*   **元素点击 ($WebClick)**:
    *   自动采集点击元素的 ID, Class, TagName, 内容, 页面坐标。
    *   默认监听所有点击，可以通过配置过滤。
*   **页面停留 ($WebStay)**:
    *   在页面卸载或隐藏时，自动上报用户在页面的停留时长（毫秒）。

### 5. 自定义埋点 (Custom Track)

除了自动采集，你可以手动上报业务特定的事件：

```javascript
sdk.track('BuyButtonClick', {
  product_name: 'iPhone 15',
  price: 9999,
  currency: 'CNY'
});
```

### 6. 公共属性 (Common Properties)

设置所有事件都会带上的公共属性（如应用版本、渠道号）：

```javascript
sdk.registerCommonProperties({
  app_version: '1.0.0',
  channel: 'GooglePlay'
});

// 清除公共属性
sdk.clearCommonProperties();
```

---

## 💻 开发与构建 (Development)

```bash
# 安装依赖
npm install

# 开发模式 (监听文件变更)
npm run dev

# 生产构建 (生成 dist 目录)
npm run build
```

构建产物说明 (`dist/`):
- `web-sdk.min.js`: UMD 格式，压缩版，适用于 Browser Script。
- `web-sdk.js`: UMD 格式，未压缩。
- `web-sdk.esm.js`: ES Module 格式，适用于 import。
