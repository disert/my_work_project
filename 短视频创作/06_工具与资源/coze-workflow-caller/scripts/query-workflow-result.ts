#!/usr/bin/env node

/**
 * Coze Workflow Async Query
 * 查询异步工作流执行结果
 *
 * 接口文档: https://www.coze.cn/open/docs/developer_guides/workflow_history
 * 正确接口: GET /v1/workflows/{workflow_id}/run_histories/{execute_id}
 */

import { exec } from 'child_process';

// 正确的响应接口定义
interface WorkflowExecuteHistory {
  execute_id: string;
  execute_status: string; // Success, Running, Fail
  bot_id: string;
  connector_id: string;
  connector_uid: string;
  run_mode: number; // 0: sync, 1: stream, 2: async
  logid: string;
  create_time: number;
  update_time: number;
  output?: string;
  token?: string;
  cost?: string;
  error_code?: string;
  error_message?: string;
  debug_url?: string;
}

interface QueryResult {
  code: number;
  msg: string;
  detail?: {
    logid: string;
  };
  data?: WorkflowExecuteHistory[];
}

interface QueryArgs {
  workflowId?: string;
  executeId?: string;
  apiKey?: string;
  watch: boolean;
  interval: number;
  timeout: number;
}

function parseArgs(): QueryArgs {
  const args: QueryArgs = {
    watch: false,
    interval: 2,
    timeout: 300,
  };

  for (let i = 2; i < process.argv.length; i++) {
    const arg = process.argv[i];
    switch (arg) {
      case '--workflow-id':
      case '--workflow_id':
      case '-wi':
        args.workflowId = process.argv[++i];
        break;
      case '--execute-id':
      case '--execute_id':
      case '-ei':
        args.executeId = process.argv[++i];
        break;
      case '--api-key':
      case '--api_key':
      case '-k':
        args.apiKey = process.argv[++i];
        break;
      case '--watch':
      case '-w':
        args.watch = true;
        break;
      case '--interval':
      case '-i':
        args.interval = parseInt(process.argv[++i], 10);
        break;
      case '--timeout':
      case '-t':
        args.timeout = parseInt(process.argv[++i], 10);
        break;
      case '--help':
      case '-h':
        console.log(`
Coze Workflow Async Query Tool

Query workflow async execution results.

Usage:
  npx ts-node query-workflow-result.ts --workflow-id <workflow_id> --execute-id <execute_id> [options]

Options:
  --workflow-id, -wi   Workflow ID (required)
  --execute-id, -ei    Execute ID (required, returned from async call)
  --api-key, -k        Coze API key (default: from COZE_API_KEY env)
  --watch, -w          Watch mode - poll until completion
  --interval, -i       Poll interval in seconds (default: 2)
  --timeout, -t        Watch timeout in seconds (default: 300)
  --help, -h           Show this help

Examples:
  # Query execution result once
  npx ts-node query-workflow-result.ts --workflow-id "7625676415677480986" --execute-id "7349320530389827585"

  # Watch execution until completion
  npx ts-node query-workflow-result.ts --workflow-id "7625676415677480986" --execute-id "7349320530389827585" --watch

  # Watch with custom interval and timeout
  npx ts-node query-workflow-result.ts --workflow-id "7625676415677480986" --execute-id "7349320530389827585" --watch --interval 5 --timeout 600

API Reference:
  https://www.coze.cn/open/docs/developer_guides/workflow_history
        `);
        process.exit(0);
        break;
    }
  }

  return args;
}

function queryWorkflowResult(workflowId: string, executeId: string, apiKey?: string): Promise<QueryResult> {
  return new Promise((resolve, reject) => {
    const key = apiKey || process.env.COZE_API_KEY || process.env.COZE_WORKLOAD_IDENTITY_API_KEY;

    if (!key) {
      reject(new Error('Coze API key not found. Please set COZE_API_KEY environment variable or pass --api-key parameter.'));
      return;
    }

    if (!workflowId) {
      reject(new Error('Workflow ID is required. Use --workflow-id parameter.'));
      return;
    }

    if (!executeId) {
      reject(new Error('Execute ID is required. Use --execute-id parameter.'));
      return;
    }

    // 正确的扣子工作流历史记录查询接口
    const url = `https://api.coze.cn/v1/workflows/${workflowId}/run_histories/${executeId}`;

    const command = `curl -s -X GET '${url}' \\
      -H 'Authorization: Bearer ${key}' \\
      -H 'Content-Type: application/json'`;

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
        const response = JSON.parse(stdout) as QueryResult;
        resolve(response);
      } catch (e) {
        reject(new Error(`Failed to parse response: ${e instanceof Error ? e.message : 'Unknown error'}`));
      }
    });
  });
}

async function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function main() {
  const args = parseArgs();

  if (!args.workflowId) {
    console.error('Error: --workflow-id is required\n');
    console.error('Usage: npx ts-node query-workflow-result.ts --workflow-id <workflow_id> --execute-id <execute_id>\n');
    console.error('Use --help for more information');
    process.exit(1);
  }

  if (!args.executeId) {
    console.error('Error: --execute-id is required\n');
    console.error('Usage: npx ts-node query-workflow-result.ts --workflow-id <workflow_id> --execute-id <execute_id>\n');
    console.error('Use --help for more information');
    process.exit(1);
  }

  try {
    if (args.watch) {
      // Watch mode
      console.log(`Watching workflow execution:`);
      console.log(`  Workflow ID: ${args.workflowId}`);
      console.log(`  Execute ID: ${args.executeId}`);
      console.log(`  Poll interval: ${args.interval}s`);
      console.log(`  Timeout: ${args.timeout}s\n`);

      const startTime = Date.now();
      const timeoutMs = args.timeout * 1000;

      while (true) {
        if (Date.now() - startTime > timeoutMs) {
          console.error(`\n❌ Error: Timeout after ${args.timeout}s`);
          process.exit(1);
        }

        const response = await queryWorkflowResult(args.workflowId, args.executeId, args.apiKey);

        // 根据文档，响应格式为: { code, msg, data: [ { execute_status, ... } ] }
        const executionData = response.data && response.data.length > 0 ? response.data[0] : null;
        const status = executionData?.execute_status || 'unknown';

        console.log(`[${new Date().toISOString()}] Status: ${status}`);

        if (status === 'Success') {
          console.log('\n✅ Execution completed successfully!');
          console.log('\nResponse:');
          console.log(JSON.stringify(response, null, 2));
          break;
        } else if (status === 'Fail') {
          console.log('\n❌ Execution failed!');
          console.log('\nResponse:');
          console.log(JSON.stringify(response, null, 2));
          process.exit(1);
        } else if (status === 'Running') {
          console.log('  ⏳ Still running...');
          await sleep(args.interval * 1000);
        } else {
          console.log('\n❓ Unknown status');
          console.log('\nResponse:');
          console.log(JSON.stringify(response, null, 2));
          break;
        }
      }
    } else {
      // Query once
      const response = await queryWorkflowResult(args.workflowId, args.executeId, args.apiKey);

      console.log('\nResponse:');
      console.log(JSON.stringify(response, null, 2));

      // Display status
      const executionData = response.data && response.data.length > 0 ? response.data[0] : null;
      const status = executionData?.execute_status || 'unknown';

      console.log(`\nStatus: ${status}`);

      if (status === 'Success') {
        if (executionData?.output) {
          console.log('\nWorkflow Output:');
          console.log(executionData.output);
        }
        if (executionData?.debug_url) {
          console.log('\nDebug URL:');
          console.log(executionData.debug_url);
        }
      } else if (status === 'Fail') {
        if (executionData?.error_message) {
          console.log('\nError Message:');
          console.log(executionData.error_message);
        }
        if (executionData?.debug_url) {
          console.log('\nDebug URL:');
          console.log(executionData.debug_url);
        }
      } else if (status === 'Running') {
        console.log('\n⏳ Workflow is still running.');
        console.log('💡 Use --watch to monitor until completion.');
      }

      process.exit(0);
    }
  } catch (error) {
    console.error('❌ Error:');
    console.error(error instanceof Error ? error.message : 'Unknown error');
    process.exit(1);
  }
}

main();
