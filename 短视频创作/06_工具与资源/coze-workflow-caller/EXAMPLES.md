# Coze Workflow Caller - 使用示例

## 示例 1：调用周报生成工作流

```bash
# 通过命令行调用
npx ts-node {baseDir}/scripts/call-workflow.ts \
  --workflow-id "7349320530389827585" \
  --input "帮我生成一份周报"
```

或在微信中发送：
```
调用工作流: 7349320530389827585 帮我生成一份周报
```

## 示例 2：调用数据分析工作流

```bash
# 通过命令行调用
npx ts-node {baseDir}/scripts/call-workflow.ts \
  --workflow-id "7349320530389827586" \
  --input "分析以下数据：销售额同比增长30%"
```

或在微信中发送：
```
调用工作流: 7349320530389827586 分析以下数据：销售额同比增长30%
```

## 示例 3：多轮对话

```bash
# 第一轮
npx ts-node {baseDir}/scripts/call-workflow.ts \
  --workflow-id "7349320530389827585" \
  --input "帮我生成一份周报"

# 第二轮（使用返回的 conversation-id）
npx ts-node {baseDir}/scripts/call-workflow.ts \
  --workflow-id "7349320530389827585" \
  --conversation-id "conv_xxx" \
  --input "把周报改成更详细一点"
```

在微信中，会话上下文会自动维护：
```
调用工作流: 7349320530389827585 帮我生成一份周报

# 系统会记住这个对话，后续消息会继续这个会话
把周报改成更详细一点
```

## 示例 4：带参数的工作流

```bash
# 使用自定义输入参数
npx ts-node {baseDir}/scripts/call-workflow.ts \
  --workflow-id "7349320530389827585" \
  --input-key "content" \
  --input-value "销售数据：Q1 100万，Q2 120万，Q3 150万"
```

## 示例 5：通过环境变量设置 API Key

```bash
# 设置环境变量
export COZE_API_KEY="pat_xxxxxx"

# 调用工作流
npx ts-node {baseDir}/scripts/call-workflow.ts \
  --workflow-id "7349320530389827585" \
  --input "测试消息"
```

## 示例 6：在不同渠道中使用

### 微信
```
调用工作流: 7349320530389827585 帮我生成周报
```

### 钉钉
```
@AI助手 调用工作流: 7349320530389827585 帮我生成周报
```

### 飞书
```
调用工作流: 7349320530389827585 帮我生成周报
```

### Web UI
直接在聊天窗口输入命令即可。

## 实际使用场景

### 场景 1：自动生成报告
```
调用工作流: 7349320530389827585 生成月度销售报告
```

### 场景 2：数据分析
```
调用工作流: 7349320530389827586 分析用户增长数据
```

### 场景 3：内容创作
```
调用工作流: 7349320530389827587 写一篇关于 AI 的文章
```

### 场景 4：任务处理
```
调用工作流: 7349320530389827588 处理客户反馈
```
