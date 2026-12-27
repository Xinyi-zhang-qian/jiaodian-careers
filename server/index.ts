// 独立后端 REST HTTP 服务启动入口（npm run api，docs/interaction.md §10–§11）。
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleApiRequest, type ApiRouterDeps } from '../src/server/http/router';
import { defaultJobsService } from '../src/server/services/jobs-service';

const MAX_BODY_BYTES = 1024 * 1024; // 单次请求体上限 1MB

function readRequestBody(req: http.IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;

    req.on('data', (chunk: Buffer) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_BODY_BYTES) {
        reject(new Error('REQUEST_BODY_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      resolve(Buffer.concat(chunks).toString('utf-8'));
    });

    req.on('error', (err) => {
      reject(err);
    });
  });
}

export interface CreateApiServerOptions {
  deps?: ApiRouterDeps;
}

/** 创建独立 Node HTTP 服务实例（可用于生产启动或临时端口端到端测试）。 */
export function createApiServer(options: CreateApiServerOptions = {}): http.Server {
  return http.createServer(async (req, res) => {
    const method = req.method || 'GET';
    const url = req.url || '/';

    let bodyText: string | undefined;
    if (method === 'POST' || method === 'PUT' || method === 'PATCH') {
      try {
        bodyText = await readRequestBody(req);
      } catch (err) {
        const isTooLarge = err instanceof Error && err.message === 'REQUEST_BODY_TOO_LARGE';
        const payload = {
          ok: false,
          data: null,
          error: {
            code: 'E_BAD_REQUEST',
            message: isTooLarge ? '请求体大小超过 1MB 上限。' : '读取请求体失败。',
          },
          meta: { timestamp: new Date().toISOString(), apiVersion: 'v1' },
        };
        res.writeHead(400, {
          'Content-Type': 'application/json; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
        });
        res.end(JSON.stringify(payload));
        return;
      }
    }

    const result = handleApiRequest({ method, url, bodyText }, options.deps);
    res.writeHead(result.status, result.headers);
    if (result.body === null) {
      res.end();
      return;
    }
    res.end(JSON.stringify(result.body));
  });
}

function isDirectEntry(): boolean {
  if (!process.argv[1]) return false;
  const currentFile = fileURLToPath(import.meta.url);
  return path.resolve(process.argv[1]) === path.resolve(currentFile);
}

if (isDirectEntry()) {
  const host = process.env.HOST || '127.0.0.1';
  const port = Number(process.env.PORT || '3001');
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    console.error(`非法端口配置 PORT=${process.env.PORT}`);
    process.exit(1);
  }

  const server = createApiServer();

  server.on('error', (err) => {
    console.error(`后端服务启动失败：${err.message}`);
    process.exit(1);
  });

  server.listen(port, host, () => {
    const stats = defaultJobsService.getCatalogStats();
    console.log(
      `Jiaodian Careers API listening on http://${host}:${port} (catalog: ${stats.total} jobs)`,
    );
  });

  const shutdown = (signal: NodeJS.Signals) => {
    console.log(`收到退出信号 ${signal}，正在优雅关闭后端服务...`);
    server.close((err) => {
      if (err) {
        console.error(`服务关闭异常：${err.message}`);
        process.exit(1);
      }
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
