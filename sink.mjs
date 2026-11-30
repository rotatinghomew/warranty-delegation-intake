import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';

const [port, stateFile] = process.argv.slice(2);
if (!port || !stateFile) throw new Error('需要端口及状态文件');
let state;
try {
  state = JSON.parse(await readFile(stateFile, 'utf8'));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
  state = { records: {} };
}
let mode = 'normal';
let writes = Promise.resolve();

function reply(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

async function readBody(req) {
  let body = '';
  for await (const chunk of req) {
    body += chunk.toString();
    if (body.length > 8192) throw new Error('请求超过联调上限');
  }
  return JSON.parse(body);
}

const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://127.0.0.1').pathname;
    if (req.method === 'GET' && path === '/health') return reply(res, 200, { ready: true });
    if (req.method === 'PUT' && path === '/lab/mode') {
      const input = await readBody(req);
      if (!['normal', 'unavailable', 'drop-after-write'].includes(input.mode)) {
        return reply(res, 400, { error: '无效的联调模式' });
      }
      mode = input.mode;
      return reply(res, 200, { mode });
    }
    if (mode === 'unavailable') return reply(res, 503, { error: '接收端暂不可达' });
    if (req.method === 'GET' && path.startsWith('/receipts/')) {
      const id = decodeURIComponent(path.slice('/receipts/'.length));
      const record = Object.hasOwn(state.records, id) && state.records[id];
      return record ? reply(res, 200, record) : reply(res, 404, { error: '没有该提交记录' });
    }
    if (req.method === 'POST' && path === '/records') {
      const input = await readBody(req);
      if (typeof input.id !== 'string' || !/^[a-zA-Z0-9_:-]{1,100}$/.test(input.id) || input.payload === undefined) {
        return reply(res, 400, { error: '缺少有效提交号或负载' });
      }
      const sentMode = mode;
      const write = writes.then(async () => {
        const previous = Object.hasOwn(state.records, input.id) ? state.records[input.id] : undefined;
        if (previous) {
          if (JSON.stringify(previous.payload) !== JSON.stringify(input.payload)) return { conflict: true };
          return previous;
        }
        const record = { id: input.id, payload: input.payload, receivedAt: new Date().toISOString() };
        const next = { records: { ...state.records, [input.id]: record } };
        await writeFile(stateFile, JSON.stringify(next));
        state = next;
        return record;
      });
      writes = write.catch(() => {});
      const result = await write;
      if (result.conflict) return reply(res, 409, { error: '同一提交号已有其他内容' });
      if (sentMode === 'drop-after-write') return req.socket.destroy();
      return reply(res, 200, result);
    }
    reply(res, 404, { error: '无此入口' });
  } catch {
    if (!res.headersSent) reply(res, 400, { error: '无法处理此联调请求' });
    else res.destroy();
  }
});
server.listen(Number(port), '127.0.0.1', () => {
  console.log(server.address().port);
});
