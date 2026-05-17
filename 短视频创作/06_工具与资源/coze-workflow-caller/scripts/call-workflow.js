#!/usr/bin/env node

/**
 * Coze Workflow Caller Script
 * 
 * This script calls Coze platform workflows or bots via API.
 * Supports both workflow and bot calls with customizable inputs.
 */

const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

function parseArgs() {
  const args = {};
  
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

function validateArgs(args) {
  if (!args.workflowId && !args.botId) {
    return { valid: false, error: 'Either --workflow-id or --bot-id must be provided' };
  }
  
  if (args.workflowId && args.botId) {
    return { valid: false, error: 'Only one of --workflow-id or --bot-id should be provided' };
  }
  
  return { valid: true };
}

function callCozeAPI(args) {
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

    let body;

    if (args.workflowId) {
      // 工作流执行接口参数（根据官方文档）
      let parameters = {};

      // 优先使用 --parameters 参数（JSON 格式）
      if (args.parameters) {
        try {
          parameters = JSON.parse(args.parameters);
        } catch (e) {
          console.error(`Error parsing parameters JSON: ${e.message}`);
          console.error('Parameters should be a valid JSON string, e.g.: \'{"name": "张三", "age": 25}\'');
          reject(new Error(`Invalid parameters JSON: ${e.message}`));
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
      let query = args.input;
      if (!query && args.inputValue) {
        query = args.inputKey ? `${args.inputKey}: ${args.inputValue}` : args.inputValue;
      }
      if (!query) {
        query = 'Hello';
      }

      body = {
        conversation_id: args.conversationId || undefined,
        bot_id: id,
        user: 'openclaw_user',
        query: query,
        stream: false,
      };

      // Filter out undefined values
      Object.keys(body).forEach(key => {
        if (body[key] === undefined) {
          delete body[key];
        }
      });
    }

    const command = `curl -X POST '${url}' \\
      -H 'Authorization: Bearer ${apiKey}' \\
      -H 'Content-Type: application/json' \\
      -d '${JSON.stringify(body).replace(/'/g, "'\\''")}' 2>/dev/null`;

    exec(command, (error, stdout, stderr) => {
      if (error) {
        reject(new Error(`curl error: ${error.message}`));
        return;
      }

      if (!stdout) {
        reject(new Error('No response from API'));
        return;
      }

      try {
        const response = JSON.parse(stdout);
        resolve(response);
      } catch (e) {
        resolve({ raw_output: stdout });
      }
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

  if (args.async) {
    console.log('Mode: Async (execution will return immediately)');
  }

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
          console.log(`  node /workspace/projects/workspace/skills/coze-workflow-caller/scripts/query-workflow-result.js --workflow-id ${args.workflowId} --execute-id ${response.data.id}`);
          console.log(`\nTo watch the result:`);
          console.log(`  node /workspace/projects/workspace/skills/coze-workflow-caller/scripts/query-workflow-result.js --workflow-id ${args.workflowId} --execute-id ${response.data.id} --watch`);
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
            .filter(item => item.type === 'text')
            .map(item => item.text)
            .join('\n');
          if (textContent) {
            console.log('\nMessage Content:');
            console.log(textContent);
          }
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
    console.error(error.message);
    process.exit(1);
  }
}

main();
