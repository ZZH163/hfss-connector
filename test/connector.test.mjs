import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtemp, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const server = fileURLToPath(new URL('../scripts/server.mjs', import.meta.url));

function rpc(id, method, params) {
  return JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n';
}

function call(id, name, args = {}) {
  return rpc(id, 'tools/call', { name, arguments: args });
}

function toolResult(response) {
  assert.equal(response.result.isError, undefined, JSON.stringify(response));
  return JSON.parse(response.result.content[0].text);
}

test('MCP handshake, tool discovery, and job ID validation', () => {
  const run = spawnSync(process.execPath, [server], {
    input: rpc(1, 'initialize', { protocolVersion: '2025-11-25' })
      + JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n'
      + rpc(2, 'tools/list')
      + call(3, 'hfss_info')
      + call(4, 'hfss_job', { job_id: 'invalid' }),
    env: { ...process.env, ANSYSEM_ROOT241: '', HFSS_RUN_ROOT: '' },
    encoding: 'utf8',
    timeout: 10_000
  });
  assert.equal(run.status, 0, run.stderr || String(run.error));
  const replies = run.stdout.trim().split('\n').map(line => JSON.parse(line));
  assert.deepEqual(replies.map(reply => reply.id), [1, 2, 3, 4]);
  assert.equal(replies[0].result.protocolVersion, '2025-11-25');
  assert.deepEqual(replies[1].result.tools.map(tool => tool.name),
    ['hfss_info', 'hfss_submit', 'hfss_job']);
  assert.equal(toolResult(replies[2]).installed, false);
  assert.equal(replies[3].result.isError, true);
  assert.equal(replies[3].result.content[0].text, 'Invalid job ID');
});

test('AEDT cavity solve and eigenmode export', {
  skip: !process.env.HFSS_SMOKE_PARENT,
  timeout: 180_000
}, async t => {
  const root = await mkdtemp(path.join(process.env.HFSS_SMOKE_PARENT, 'hfss-smoke-'));
  t.diagnostic('AEDT smoke artifacts: ' + root);
  const child = spawn(process.execPath, [server], {
    env: { ...process.env, HFSS_RUN_ROOT: root },
    stdio: ['pipe', 'pipe', 'inherit'],
    windowsHide: true
  });
  const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
  t.after(() => child.kill());

  let id = 0;
  async function request(name, args) {
    id += 1;
    child.stdin.write(call(id, name, args));
    const { value } = await lines.next();
    assert.ok(value, 'MCP server exited before responding');
    const response = JSON.parse(value);
    assert.equal(response.id, id);
    return toolResult(response);
  }

  assert.equal((await request('hfss_info')).installed, true);
  const script = await readFile(new URL('../scripts/cavity.py', import.meta.url), 'utf8');
  const submitted = await request('hfss_submit', { script });
  assert.equal(submitted.state, 'submitted');

  let job;
  do {
    await delay(1_000);
    job = await request('hfss_job', { job_id: submitted.job_id });
  } while (job.state === 'running');

  assert.equal(job.state, 'succeeded', job.error || job.solver_log);
  for (const artifact of ['Cavity.aedt', 'modes.eig']) {
    const file = path.join(job.output, artifact);
    assert.ok(job.artifacts.includes(file));
    assert.ok((await stat(file)).size > 0);
  }
});
