# Coze API Key 配置说明

## 当前配置状态

### ✅ 已配置的环境变量

| 环境变量 | 状态 | 用途 |
|---------|------|------|
| `COZE_WORKLOAD_IDENTITY_API_KEY` | ✅ 已配置 | OpenClaw 默认使用的 API Key |
| `COZE_API_KEY` | ❌ 未配置 | 可选的个性化 API Key |

### 工作流调用功能

**✅ 可以正常使用！**

系统会自动按以下优先级选择 API Key：
1. 命令行参数 `--api-key`
2. 环境变量 `COZE_API_KEY`
3. 环境变量 `COZE_WORKLOAD_IDENTITY_API_KEY`（默认）

---

## 如何配置自己的 API Key

### 方式一：在启动脚本中配置（推荐）

编辑 `/workspace/projects/scripts/start.sh`：

```bash
#!/bin/bash

# 设置 Coze API Key（可选）
# 将下方的 "pat_your_personal_access_token" 替换为你的实际 API Key
export COZE_API_KEY="pat_your_personal_access_token"

supervisorctl -c /source/openclaw_supervisord.conf start openclaw >> /app/work/logs/bypass/dev.log 2>&1
```

**获取扣子 API Key：**
1. 登录 [扣子平台](https://www.coze.com)
2. 点击右上角头像 -> 个人中心
3. 在 "个人访问令牌" 中创建新令牌
4. 复制令牌（格式：`pat_xxxxxx`）

**重启服务使配置生效：**
```bash
# 停止服务
supervisorctl -c /source/openclaw_supervisord.conf stop openclaw

# 启动服务
supervisorctl -c /source/openclaw_supervisord.conf start openclaw
```

### 方式二：临时设置（当前会话有效）

```bash
export COZE_API_KEY="pat_your_personal_access_token"

# 手动启动 Gateway
openclaw gateway run --port 5000
```

### 方式三：通过命令行参数（一次性使用）

```bash
node /workspace/projects/workspace/skills/coze-workflow-caller/scripts/call-workflow.js \
  --workflow-id "7349320530389827585" \
  --input "测试消息" \
  --api-key "pat_your_personal_access_token"
```

---

## API Key 优先级

当调用工作流时，系统按以下优先级选择 API Key：

```
1. 命令行参数 --api-key (最高优先级)
   ↓
2. 环境变量 COZE_API_KEY
   ↓
3. 环境变量 COZE_WORKLOAD_IDENTITY_API_KEY (最低优先级，系统默认)
```

---

## 验证配置

### 检查环境变量

```bash
echo $COZE_API_KEY
echo $COZE_WORKLOAD_IDENTITY_API_KEY
```

### 测试工作流调用

```bash
node /workspace/projects/workspace/skills/coze-workflow-caller/scripts/call-workflow.js \
  --workflow-id "7349320530389827585" \
  --input "测试消息"
```

### 查看 Gateway 进程环境变量

```bash
# 查看进程 ID
ps aux | grep openclaw-gateway | grep -v grep

# 查看进程环境变量（替换 PID 为实际值）
cat /proc/<PID>/environ | tr '\0' '\n' | grep COZE
```

---

## 常见问题

### Q: 我需要配置自己的 API Key 吗？

**A: 不需要。** 系统已经配置了 `COZE_WORKLOAD_IDENTITY_API_KEY`，工作流调用功能可以直接使用。

### Q: 什么时候需要配置自己的 API Key？

**A:** 以下情况可能需要：
- 你想使用自己的扣子账号（而不是系统账号）
- 你需要访问特定的工作流（有权限限制）
- 你需要更高的配额或特殊权限

### Q: 如何获取扣子 API Key？

**A:**
1. 登录 [扣子平台](https://www.coze.com)
2. 点击右上角头像 -> 个人中心
3. 找到 "个人访问令牌"
4. 点击 "新建令牌"
5. 复制生成的令牌（格式：`pat_xxxxxx`）

### Q: API Key 有权限限制吗？

**A:** 是的：
- API Key 只能访问你有权限的工作流和 Bot
- 建议定期更换 API Key 以保证安全
- 不要将 API Key 提交到公开代码仓库

### Q: 配置后需要重启服务吗？

**A:** 是的。
- 如果通过启动脚本配置，需要重启 Gateway
- 如果临时设置环境变量，重启后失效

---

## 安全建议

1. **不要硬编码 API Key**
   - 不要将 API Key 写在代码中
   - 使用环境变量或配置文件

2. **定期更换 API Key**
   - 建议每 3-6 个月更换一次
   - 如果泄露，立即更换

3. **权限最小化**
   - 不要使用过高级别的 API Key
   - 只授予必要的权限

4. **监控使用情况**
   - 定期查看 API Key 使用记录
   - 发现异常立即更换

---

## 配置示例

### 使用系统默认 API Key（无需配置）

```bash
# 直接调用，使用 COZE_WORKLOAD_IDENTITY_API_KEY
node /workspace/projects/workspace/skills/coze-workflow-caller/scripts/call-workflow.js \
  --workflow-id "7349320530389827585" \
  --input "测试消息"
```

### 使用自己的 API Key（需要配置）

**步骤 1：编辑启动脚本**
```bash
nano /workspace/projects/scripts/start.sh

# 添加以下内容
export COZE_API_KEY="pat_your_actual_token_here"
```

**步骤 2：重启服务**
```bash
supervisorctl -c /source/openclaw_supervisord.conf restart openclaw
```

**步骤 3：调用工作流**
```bash
node /workspace/projects/workspace/skills/coze-workflow-caller/scripts/call-workflow.js \
  --workflow-id "7349320530389827585" \
  --input "测试消息"
```

---

## 需要帮助？

如遇到问题，请检查：
1. API Key 格式是否正确（`pat_xxxxxx`）
2. API Key 是否有权限访问对应工作流
3. 工作流是否已在扣子平台发布
4. 查看日志：`tail -f /app/work/logs/bypass/dev.log`
