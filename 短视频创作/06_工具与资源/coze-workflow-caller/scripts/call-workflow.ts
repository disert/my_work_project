#!/usr/bin/env ts-node

/**
 * Coze Workflow Caller Script
 * 
 * This script calls Coze platform workflows or bots via API.
 * Supports both workflow and bot calls with customizable inputs.
 */

import { spawn } from 'child_process';

interface CallWorkflowArgs {
  workflowId?: string;
  botId?: string;
  input?: string;
  inputKey?: string;
  inputValue?: string;
  parameters?: string;  // JSON string for multiple parameters
  conversationId?: string;
  apiKey?: string;
  async?: boolean;
}

function parseArgs(): CallWorkflowArgs {
  const args: CallWorkflowArgs = {};
  
  for (let i = 2; i < process.argv.length; i++) {
    const arg = process.argv[i];
    
    switch (arg) {
      case '--workflow-id':
      case '--workflow_id':
        args.workflowId = process.argv[++i];
        break;
      case '--bot-id':
      case '--bot_id':
        args.botId = process.argv[++i];
        break;
      case '--input':
        args.input = process.argv[++i];
        break;
      case '--input-key':
      case '--input_key':
        args.inputKey = process.argv[++i];
        break;
      case '--input-value':
      case '--input_value':
        args.inputValue = process.argv[++i];
        break;
      case '--parameters':
        args.parameters = process.argv[++i];
        break;
      case '--async':
      case '--is_async':
        args.async = true;
        break;
      case '--conversation-id':
      case '--conversation_id':
        args.conversationId = process.argv[++i];
        break;
      case '--api-key':
      case '--api_key':
        args.apiKey = process.argv[++i];
        break;
    }
  }
  
  return args;
}

function validateArgs(args: CallWorkflowArgs): { valid: boolean; error?: string } {
  if (!args.workflowId && !args.botId) {
    return { valid: false, error: 'Either --workflow-id or --bot-id must be provided' };
  }
  
  if (args.workflowId && args.botId) {
    return { valid: false, error: 'Only one of --workflow-id or --bot-id should be provided' };
  }
  
  return { valid: true };
}

function callCozeAPI(args: CallWorkflowArgs): Promise<any> {
  return new Promise((resolve, reject) => {
    const apiKey = args.apiKey || process.env.COZE_API_KEY || process.env.COZE_WORKLOAD_IDENTITY_API_KEY;

    if (!apiKey) {
      reject(new Error('Coze API key not found. Please set COZE_API_KEY environment variable or pass --api-key parameter.'));
      return;
    }

    // 工作流执行接口（根据官方文档）
    const workflowUrl = `https://api.coze.cn/v1/workflow/run`;
    // Bot 对话接口（备用）
    const chatUrl = 'https://api.coze.cn/open_api/v2/chat';

    const url = args.workflowId ? workflowUrl : chatUrl;
    const id = args.workflowId || args.botId;

    const headers = {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    };

    let body: any;

    if (args.workflowId) {
      // 工作流执行接口参数（根据官方文档）
      let parameters: any = {};

      // 优先使用 --parameters 参数（JSON 格式）
      if (args.parameters) {
        try {
          parameters = JSON.parse(args.parameters);
        } catch (e) {
          reject(new Error(`Invalid parameters JSON: ${e instanceof Error ? e.message : 'Unknown error'}`));
          return;
        }
      } else if (args.input) {
        // 单个参数，默认参数名为 query
        parameters = { query: args.input };
      } else if (args.inputValue) {
        // 自定义参数名和值
        parameters = { [args.inputKey || 'query']: args.inputValue };
      }

      body = {
        workflow_id: id,
        parameters: parameters,
      };

      // 添加异步执行支持
      if (args.async) {
        body.is_async = true;
      }
    } else {
      // Bot 对话接口参数
      body = {
        conversation_id: args.conversationId,
        bot_id: id,
        user: 'openclaw_user',
        query: args.input || (args.inputValue ? `${args.inputKey}: ${args.inputValue}` : 'Hello'),
        stream: false,
      };
    }

    // 使用 curl 调用 API
    const command = `curl -X POST '${url}' \\
      -H 'Authorization: Bearer ${apiKey}' \\
      -H 'Content-Type: application/json' \\
      -d '${JSON.stringify(body).replace(/'/g, "'\\''")}'`;

    const curl = spawn('sh', ['-c', command]);

    let stdout = '';
    let stderr = '';

    curl.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    curl.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    curl.on('close', (code) => {
      if (code === 0) {
        try {
          const response = JSON.parse(stdout);
          resolve(response);
        } catch (e) {
          resolve({ raw_output: stdout });
        }
      } else {
        reject(new Error(`curl exited with code ${code}: ${stderr}`));
      }
    });

    curl.on('error', (error) => {
      reject(error);
    });
  });
}

async function main() {
  const args = parseArgs();
  
  const validation = validateArgs(args);
  if (!validation.valid) {
    console.error(`Error: ${validation.error}`);
    process.exit(1);
  }

  console.log(`Calling ${args.workflowId ? 'workflow' : 'bot'} ${args.workflowId || args.botId}...`);
  
  if (args.input) {
    console.log(`Input: ${args.input}`);
  } else if (args.inputValue) {
    console.log(`Input (${args.inputKey || 'default'}): ${args.inputValue}`);
  }

  try {
    const response = await callCozeAPI(args);

    console.log('\nResponse:');
    console.log(JSON.stringify(response, null, 2));

    // 提取并显示内容
    if (args.workflowId) {
      // 工作流执行接口响应

      // 异步执行处理
      if (args.async) {
        if (response.data && response.data.id) {
          console.log('\n📋 Async Execution Started!');
          console.log(`\nExecute ID: ${response.data.id}`);
          console.log(`Status: ${response.data.status}`);
          console.log('\nTo query the result:');
          console.log(`  npx ts-node /workspace/projects/workspace/skills/coze-workflow-caller/scripts/query-workflow-result.ts --workflow-id ${args.workflowId} --execute-id ${response.data.id}`);
          console.log(`\nTo watch the result:`);
          console.log(`  npx ts-node /workspace/projects/workspace/skills/coze-workflow-caller/scripts/query-workflow-result.ts --workflow-id ${args.workflowId} --execute-id ${response.data.id} --watch`);
        }
        return;
      }

      // 同步执行处理
      if (response.data && response.data.result) {
        console.log('\nWorkflow Result:');
        console.log(response.data.result);
      }
      if (response.data && response.data.outputs) {
        console.log('\nWorkflow Outputs:');
        console.log(JSON.stringify(response.data.outputs, null, 2));
      }
    } else {
      // Bot 对话接口响应
      if (response.messages && response.messages.length > 0) {
        const lastMessage = response.messages[response.messages.length - 1];
        if (lastMessage.content && lastMessage.content.length > 0) {
          const textContent = lastMessage.content
            .filter((item: any) => item.type === 'text')
            .map((item: any) => item.text)
            .join('\n');
          console.log('\nMessage Content:');
          console.log(textContent);
        }
      }
      // Return conversation ID for multi-turn
      if (response.conversation_id) {
        console.log(`\nConversation ID: ${response.conversation_id}`);
        console.log('Use --conversation-id for multi-turn conversation.');
      }
    }

    process.exit(0);
  } catch (error) {
    console.error('Error calling Coze API:');
    console.error(error);
    process.exit(1);
  }
}

main();
