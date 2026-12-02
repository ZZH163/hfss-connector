import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, openSync, closeSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const scripts = path.dirname(fileURLToPath(import.meta.url));
const root = process.env.HFSS_RUN_ROOT;
const executable = path.join(process.env.ANSYSEM_ROOT241 ?? '', 'ansysedt.exe');
const shell = process.env.HFSS_POWERSHELL;
const tools = [
  {
    name: 'hfss_info',
    description: 'Check the local Ansys HFSS 2024 R1 executable and output folder.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false }
  },
  {
    name: 'hfss_submit',
    description: 'Execute an AEDT IronPython 2.7 script in a new HFSS 2024 R1 batch session. The script has oDesktop and OUT globals. Save all projects and exports underneath OUT. Returns a job ID immediately. Scripts run locally with the Codex account privileges.',
    inputSchema: { type: 'object', properties: { script: { type: 'string', minLength: 1 } }, required: ['script'], additionalProperties: false }
  },
  {
    name: 'hfss_job',
    description: 'Check an HFSS job. Returns state, artifact paths, and the solver log tail. On success, use the actual exported data for analysis, plots, and optimization.',
    inputSchema: { type: 'object', properties: { job_id: { type: 'string' } }, required: ['job_id'], additionalProperties: false }
  }
];

function tail(file) {
  if (!existsSync(file)) return '';
  return readFileSync(file, 'utf8').slice(-3600);
}

function call(name, args) {
  if (name === 'hfss_info') {
    return { version: '2024 R1', installed: path.isAbsolute(executable) && existsSync(executable), executable, output_root: root };
  }
  if (name === 'hfss_submit') {
    if (!path.isAbsolute(executable) || !existsSync(executable)) throw new Error('HFSS 2024 R1 executable missing');
    if (typeof args.script !== 'string' || !args.script.trim()) throw new Error('Provide an IronPython script');
    const jobId = randomUUID();
    const dir = path.join(root, jobId);
    mkdirSync(dir, { recursive: true });
    const script = path.join(dir, 'input.py');
    const output = path.join(dir, 'output');
    const status = path.join(dir, 'state.txt');
    writeFileSync(script, args.script, { flag: 'wx' });
    const log = openSync(path.join(dir, 'worker.log'), 'a');
    try {
      const worker = spawn(shell, [
        '-NoProfile', '-File', path.join(scripts, 'worker.ps1'), '-Script', script,
        '-Output', output, '-Status', status
      ], { windowsHide: true, stdio: ['ignore', log, log] });
      worker.once('exit', code => {
        if (existsSync(status)) return;
        writeFileSync(path.join(dir, 'worker.log'), 'Worker exited without a status: ' + code, { flag: 'a' });
        writeFileSync(status, 'failed');
      });
      worker.once('error', error => {
        writeFileSync(path.join(dir, 'worker.log'), String(error), { flag: 'a' });
        writeFileSync(status, 'failed');
      });

    } finally {
      closeSync(log);
    }
    return { job_id: jobId, state: 'submitted', output };
  }
  if (name === 'hfss_job') {
    const id = args.job_id;
    if (typeof id !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)) throw new Error('Invalid job ID');
    const dir = path.join(root, id);
    if (!existsSync(path.join(dir, 'input.py'))) throw new Error('Unknown job');
    const output = path.join(dir, 'output');
    return {
      job_id: id, state: tail(path.join(dir, 'state.txt')).trim() || 'running',
      output, artifacts: existsSync(output) ? readdirSync(output).map(name => path.join(output, name)) : [],
      solver_log: tail(path.join(output, 'run.log')),
      error: tail(path.join(output, 'error.txt')) || tail(path.join(dir, 'worker.log'))
    };
  }
  throw new Error('Unknown HFSS tool');
}

function send(message) {
  process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...message }) + '\n');
}

const versions = new Set(['2024-11-05', '2025-03-26', '2025-06-18', '2025-11-25']);
for await (const line of createInterface({ input: process.stdin, crlfDelay: Infinity })) {
  let msg;
  try { msg = JSON.parse(line); }
  catch { send({ id: null, error: { code: -32700, message: 'Invalid JSON' } }); continue; }
  if (!msg || !Object.hasOwn(msg, 'id')) continue;
  const { id, method, params } = msg;
  let result;
  switch (method) {
    case 'initialize': {
      const requested = params?.protocolVersion;
      result = { protocolVersion: versions.has(requested) ? requested : '2025-11-25',
        capabilities: { tools: {} }, serverInfo: { name: 'hfss-2024r1', version: '1.0.0' } };
      break;
    }
    case 'ping': result = {}; break;
    case 'tools/list': result = { tools }; break;
    case 'tools/call':
      try { result = { content: [{ type: 'text', text: JSON.stringify(call(params?.name, params?.arguments ?? {})) }] }; }
      catch (error) { result = { isError: true, content: [{ type: 'text', text: error.message }] }; }
      break;
    default: send({ id, error: { code: -32601, message: 'Method not found' } }); continue;
  }
  send({ id, result });
}
