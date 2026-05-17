---
name: coze-workflow-caller
description: Call Coze platform workflows/bots from OpenClaw. Supports both workflow and bot API calls with customizable inputs and outputs.
homepage: https://www.coze.com
metadata: { "openclaw": { "emoji": "🔄", "requires": { "bins": ["npx"] } } }
---

# Coze Workflow Caller

Call Coze platform workflows/bots directly from OpenClaw. This skill enables you to integrate Coze workflows and bots into your OpenClaw agent, allowing them to be triggered via WeChat, DingTalk, Feishu, or the Web UI.

## How to Handle User Requests

This skill supports three simple commands. Match user input to these patterns:

---

### Command 1: Execute Workflow (Sync)

**Format:**
```
执行工作流 <workflow_id> <input>
```

**Examples:**
- `执行工作流 7625676415677480986 帮我生成周报`
- `执行工作流 7625676415677480986 测试消息`

**Your action:**
1. Extract workflow ID (19-digit number)
2. Extract input content
3. Execute:
```bash
npx ts-node /workspace/projects/workspace/skills/coze-workflow-caller/scripts/call-workflow.ts \
  --workflow-id "<workflow_id>" \
  --parameters '{"input": "<input>"}'
```

---

### Command 2: Execute Workflow (Async)

**Format:**
```
异步执行工作流 <workflow_id> <input>
```

**Examples:**
- `异步执行工作流 7625676415677480986 分析这个长视频...`
- `异步执行工作流 7625676415677480986 处理大量数据`

**Your action:**
1. Extract workflow ID (19-digit number)
2. Extract input content
3. Execute (should complete in 3-5 seconds):
```bash
npx ts-node /workspace/projects/workspace/skills/coze-workflow-caller/scripts/call-workflow.ts \
  --workflow-id "<workflow_id>" \
  --parameters '{"input": "<input>"}' \
  --async
```

4. Return the execute_id from the response to the user

---

### Command 3: Query Workflow Result

**Format:**
```
查询工作流执行结果 <workflow_id> <execute_id>
```

**Examples:**
- `查询工作流执行结果 7625676415677480986 7349320530389827586`

**Your action:**
1. Extract workflow ID (19-digit number)
2. Extract execute ID (19-digit number)
3. Execute:
```bash
npx ts-node /workspace/projects/workspace/skills/coze-workflow-caller/scripts/query-workflow-result.ts \
  --workflow-id "<workflow_id>" \
  --execute-id "<execute_id>"
```

4. Return the status and output to the user

---

## Important Rules

1. **Workflow ID must be 19-digit number**
   - ✅ Correct: `7625676415677480986`
   - ❌ Wrong: `7.99` or any truncated ID

2. **Execute ID must be 19-digit number**
   - ✅ Correct: `7349320530389827586`
   - ❌ Wrong: `exec_xxx` or any prefixed ID

3. **Async execution should return quickly**
   - With `--async` flag, command completes in 3-5 seconds
   - If it hangs, check workflow ID or API key

4. **Use exact command format**
   - Do not parse input manually
   - Use the exact command format shown above

---

## API Endpoints

### Workflow Run API
- **Endpoint**: `https://api.coze.cn/v1/workflow/run`
- **Modes**:
  - **Sync (default)**: Wait for execution to complete and return result
  - **Async (`--async`)**: Return immediately with execution ID
- **Parameters**:
  - `workflow_id`: Workflow ID (required, 19-digit number)
  - `parameters`: Input parameters for the workflow
  - `is_async`: Set to `true` for async execution

### Workflow Result Query API
- **Endpoint**: `https://api.coze.cn/v1/workflows/{workflow_id}/run_histories/{execute_id}`
- **Parameters**:
  - `workflow_id`: Workflow ID (19-digit number)
  - `execute_id`: Execution ID (19-digit number, returned from async call)

---

## Example Interactions

### Example 1: Sync execution

**User:**
```
执行工作流 7625676415677480986 帮我生成周报
```

**AI executes:**
```bash
npx ts-node /workspace/projects/workspace/skills/coze-workflow-caller/scripts/call-workflow.ts \
  --workflow-id "7625676415677480986" \
  --parameters '{"input": "帮我生成周报"}'
```

**AI response:**
```
✓ 工作流执行完成
{result from workflow}
```

---

### Example 2: Async execution

**User:**
```
异步执行工作流 7625676415677480986 分析这个长视频...
```

**AI executes:**
```bash
npx ts-node /workspace/projects/workspace/skills/coze-workflow-caller/scripts/call-workflow.ts \
  --workflow-id "7625676415677480986" \
  --parameters '{"input": "分析这个长视频..."}' \
  --async
```

**AI response:**
```
✓ 异步执行已启动
Execute ID: 7349320530389827586
Status: running

使用以下命令查询结果：
查询工作流执行结果 7625676415677480986 7349320530389827586
```

---

### Example 3: Query result

**User:**
```
查询工作流执行结果 7625676415677480986 7349320530389827586
```

**AI executes:**
```bash
npx ts-node /workspace/projects/workspace/skills/coze-workflow-caller/scripts/query-workflow-result.ts \
  --workflow-id "7625676415677480986" \
  --execute-id "7349320530389827586"
```

**AI response:**
```
Status: Success
Output: {workflow result...}
```

---

## Script Files

- `call-workflow.ts`: Execute workflows (sync or async)
- `query-workflow-result.ts`: Query async execution results

Both scripts are in: `/workspace/projects/workspace/skills/coze-workflow-caller/scripts/`

---

## Troubleshooting

### Command hangs or times out
- Check if COZE_API_KEY is set in environment
- Verify workflow ID is correct (19-digit number)
- Check network connectivity to `api.coze.cn`

### 4101 Authentication Error
- API key is invalid or missing
- Check COZE_API_KEY environment variable

### 4000 Parameter Error
- Workflow ID or execute ID format is incorrect
- Ensure IDs are 19-digit numbers without prefixes

### Async execution not returning quickly
- Something is blocking the command execution
- Check if the command is actually being executed
- Verify the script path is correct
- Should complete in 3-5 seconds
