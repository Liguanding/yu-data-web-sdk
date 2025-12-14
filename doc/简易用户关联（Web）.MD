# 简易用户关联 (Web)

状态：已实现

## 1. 概览

在简易用户关联中，SDK 会通过**匿名 ID**和**登录 ID**来标识访问 Web 的用户，并将两者的行为数据串联起来。

- **匿名 ID (anonymous_id)**: 默认由 SDK 自动生成（UUID），存储在 Cookie 中。
- **登录 ID (login_id)**: 用户注册/登录后，由开发者主动调用接口设置。

---

## 2. 接口介绍

### 2.1 更改匿名 ID

#### 调用时机
一般情况下无需主动更改。若需自定义匿名 ID（如多端同步），可调用此接口。

#### 接口说明
- **功能**: 修改后续事件的 `anonymous_id`。

**使用示例:**

```javascript
sensors.identify('id_xx1');
```

**事件数据示例:**

```json
{
  "anonymous_id": "id_xx1",
  "distinct_id": "id_xx1", // 匿名状态下，distinct_id = anonymous_id
  "identities": {
    "$identity_anonymous_id": "id_xx1"
  },
  "type": "track",
  "event": "$pageview"
}
```

---

### 2.2 用户登录

#### 调用时机
当用户注册或登录成功时调用。

#### 接口说明
- **功能**: 
  1. 触发 `$SignUp` 事件，关联匿名 ID 和登录 ID。
  2. 将 `login_id` 缓存到本地，后续事件的 `distinct_id` 将变为登录 ID。

**使用示例:**

```javascript
sensors.login('login_user_xx');
```

**事件数据示例 ($SignUp):**

```json
{
  "distinct_id": "login_user_xx",
  "login_id": "login_user_xx",
  "anonymous_id": "original_uuid_...",
  "event": "$SignUp",
  "type": "track_signup"
}
```

---

### 2.3 用户登出

#### 调用时机
多账号切换场景（账号 A 退出 -> 账号 B 登录）。

#### 接口说明
- **功能**: 清除本地缓存的 `login_id`。后续事件将恢复为匿名状态（`distinct_id` 变回 `anonymous_id`）。
- **注意**: 不会触发任何预置事件。

**使用示例:**

```javascript
sensors.logout();
```

**场景演练:**

1. **用户 A 登录**:
   `sensors.login('user_A');`
2. **用户 A 登出**:
   `sensors.logout();`
   *(此时 SDK 恢复使用旧的匿名 ID)*
3. **更改匿名 ID (可选)**:
   `sensors.identify('new_anon_id');`
   *(为即将登录的用户 B 准备新的匿名环境，避免数据混淆)*
4. **用户 B 登录**:
   `sensors.login('user_B');`
