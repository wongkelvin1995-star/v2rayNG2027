/**
 * 本地 JSON 配置检查：只做语法解析与少量结构提示。
 * - 纯函数，不访问网络、不读写存储、不执行配置。
 * - 不回显任何字段的值（避免把 UUID / 密码显示到屏幕或日志里），只报告键名与位置。
 * - 语法正确不代表内核接受；字段语义以所用内核版本的官方文档与内核自带的测试命令为准。
 */

export const LIMITS = {
  maxBytes: 256 * 1024,
  maxDepth: 32,
  maxNodes: 20000,
} as const;

export interface Finding {
  level: 'error' | 'warn' | 'info' | 'ok';
  text: string;
}

export interface CheckResult {
  ok: boolean;
  findings: Finding[];
  stats?: { bytes: number; nodes: number; depth: number; inbounds: number; outbounds: number };
}

const KNOWN_TOP_LEVEL = new Set([
  'log',
  'api',
  'dns',
  'routing',
  'policy',
  'inbounds',
  'outbounds',
  'transport',
  'stats',
  'reverse',
  'fakedns',
  'metrics',
  'observatory',
  'burstObservatory',
  'browserForwarder',
  'services',
  'extensions',
  'version',
  'remarks',
]);

const LOOPBACK = new Set(['127.0.0.1', '::1', 'localhost', '[::1]']);

function byteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

/** 在解析前扫描括号嵌套深度与是否含注释，避免把超深结构交给 JSON.parse */
function prescan(text: string): { depth: number; hasComment: boolean } {
  let depth = 0;
  let max = 0;
  let inString = false;
  let escaped = false;
  let hasComment = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (c === '\\') escaped = true;
      else if (c === '"') inString = false;
      continue;
    }
    if (c === '"') inString = true;
    else if (c === '{' || c === '[') {
      depth += 1;
      if (depth > max) max = depth;
    } else if (c === '}' || c === ']') depth -= 1;
    else if (c === '/' && (text[i + 1] === '/' || text[i + 1] === '*')) hasComment = true;
  }
  return { depth: max, hasComment };
}

function locate(text: string, message: string): string {
  const m = message.match(/position (\d+)/);
  if (!m) {
    const lc = message.match(/line (\d+) column (\d+)/);
    return lc ? `第 ${lc[1]} 行第 ${lc[2]} 列附近` : '';
  }
  const pos = Math.min(Number(m[1]), text.length);
  const before = text.slice(0, pos);
  const line = before.split('\n').length;
  const col = pos - before.lastIndexOf('\n');
  return `第 ${line} 行第 ${col} 列附近`;
}

function countNodes(value: unknown): number {
  let nodes = 0;
  const stack: unknown[] = [value];
  while (stack.length > 0) {
    const v = stack.pop();
    nodes += 1;
    if (nodes > LIMITS.maxNodes) return nodes;
    if (Array.isArray(v)) for (const x of v) stack.push(x);
    else if (v !== null && typeof v === 'object') for (const x of Object.values(v)) stack.push(x);
  }
  return nodes;
}

const isObject = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);

export function checkConfig(input: string): CheckResult {
  const findings: Finding[] = [];
  const text = input.replace(/^\uFEFF/, '');
  if (text.trim() === '') {
    return { ok: false, findings: [{ level: 'error', text: '输入为空。' }] };
  }
  const bytes = byteLength(text);
  if (bytes > LIMITS.maxBytes) {
    return {
      ok: false,
      findings: [{ level: 'error', text: `输入约 ${(bytes / 1024).toFixed(0)} KB，超过本工具 ${LIMITS.maxBytes / 1024} KB 的上限，未解析。` }],
    };
  }
  const scan = prescan(text);
  if (scan.depth > LIMITS.maxDepth) {
    return {
      ok: false,
      findings: [{ level: 'error', text: `嵌套深度 ${scan.depth} 超过本工具 ${LIMITS.maxDepth} 层的上限，未解析。` }],
    };
  }

  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const where = locate(text, message);
    findings.push({ level: 'error', text: `JSON 语法错误${where ? `（${where}）` : ''}：${message.replace(/in JSON at position \d+.*/, '').trim()}` });
    if (scan.hasComment) {
      findings.push({
        level: 'info',
        text: '检测到 // 或 /* */ 形式的注释。标准 JSON 不允许注释，本工具按标准 JSON 解析；个别内核能容忍注释，但请以其官方文档为准。',
      });
    }
    if (/,\s*[}\]]/.test(text)) {
      findings.push({ level: 'info', text: '可能存在尾随逗号（最后一个元素后面多了一个逗号），这是最常见的语法错误之一。' });
    }
    return { ok: false, findings };
  }

  const nodes = countNodes(data);
  if (nodes > LIMITS.maxNodes) {
    return { ok: false, findings: [{ level: 'error', text: `节点数量超过本工具 ${LIMITS.maxNodes} 的上限，未继续分析。` }] };
  }

  findings.push({ level: 'ok', text: 'JSON 语法正确。' });

  if (!isObject(data)) {
    findings.push({ level: 'error', text: '顶层不是对象。V2Ray / Xray 的配置文件顶层应为一个 JSON 对象。' });
    return { ok: false, findings, stats: { bytes, nodes, depth: scan.depth, inbounds: 0, outbounds: 0 } };
  }

  const keys = Object.keys(data);
  const unknown = keys.filter((k) => !KNOWN_TOP_LEVEL.has(k));
  if (unknown.length > 0) {
    findings.push({
      level: 'info',
      text: `顶层键 ${unknown.map((k) => `"${k.slice(0, 40)}"`).join('、')} 不在本工具的常见键列表里。这不代表无效，请对照所用内核版本的文档。`,
    });
  }
  if ('inbound' in data || 'outbound' in data || 'inboundDetour' in data || 'outboundDetour' in data) {
    findings.push({ level: 'warn', text: '出现了旧式的 inbound / outbound / *Detour 键。较新的内核使用 inbounds / outbounds 数组，请核对你的内核版本是否仍接受旧写法。' });
  }

  const inbounds = Array.isArray(data.inbounds) ? data.inbounds : [];
  const outbounds = Array.isArray(data.outbounds) ? data.outbounds : [];
  if ('inbounds' in data && !Array.isArray(data.inbounds)) findings.push({ level: 'error', text: 'inbounds 应为数组。' });
  if ('outbounds' in data && !Array.isArray(data.outbounds)) findings.push({ level: 'error', text: 'outbounds 应为数组。' });
  if (!('outbounds' in data)) findings.push({ level: 'warn', text: '没有 outbounds。作为客户端配置通常至少需要一个出站。' });
  if (!('inbounds' in data)) findings.push({ level: 'info', text: '没有 inbounds。如果这是给图形客户端导入的自定义出站片段，可以忽略。' });

  inbounds.forEach((ib, i) => {
    const label = `inbounds[${i}]`;
    if (!isObject(ib)) return findings.push({ level: 'error', text: `${label} 不是对象。` });
    if (typeof ib.protocol !== 'string') findings.push({ level: 'warn', text: `${label} 缺少 protocol。` });
    if (!('port' in ib)) findings.push({ level: 'warn', text: `${label} 缺少 port。` });
    const listen = ib.listen;
    if (listen === undefined) {
      findings.push({
        level: 'warn',
        text: `${label} 没有写 listen。多数内核在缺省时会监听所有网络接口，局域网内其它设备可能连得上这个端口；本机使用建议显式写成 127.0.0.1。`,
      });
    } else if (typeof listen === 'string' && !LOOPBACK.has(listen) && !listen.startsWith('/') && !listen.startsWith('@')) {
      findings.push({
        level: 'warn',
        text: `${label} 的 listen 不是本机回环地址。除非你明确需要让其它设备接入并已做好访问控制，否则建议改为 127.0.0.1。`,
      });
    }
  });

  let insecure = 0;
  outbounds.forEach((ob, i) => {
    const label = `outbounds[${i}]`;
    if (!isObject(ob)) return findings.push({ level: 'error', text: `${label} 不是对象。` });
    if (typeof ob.protocol !== 'string') findings.push({ level: 'warn', text: `${label} 缺少 protocol。` });
    const ss = ob.streamSettings;
    if (isObject(ss)) {
      for (const key of ['tlsSettings', 'xtlsSettings']) {
        const tls = ss[key];
        if (isObject(tls) && tls.allowInsecure === true) insecure += 1;
      }
    }
  });
  if (insecure > 0) {
    findings.push({
      level: 'warn',
      text: `有 ${insecure} 个出站设置了 allowInsecure: true（跳过证书验证）。这会让连接失去对服务器身份的校验；v2rayN 与 v2rayNG 的近期版本已移除该参数。`,
    });
  }

  const tags = [...inbounds, ...outbounds].filter(isObject).map((x) => x.tag).filter((t): t is string => typeof t === 'string');
  const dupTags = [...new Set(tags.filter((t, i) => tags.indexOf(t) !== i))];
  if (dupTags.length > 0) findings.push({ level: 'warn', text: `存在重复的 tag：${dupTags.map((t) => `"${t.slice(0, 40)}"`).join('、')}。路由规则按 tag 引用出入站，重复会造成歧义。` });

  findings.push({
    level: 'info',
    text: '以上只是语法与常见结构提示。字段是否被你的内核版本接受，需要用内核自带的配置测试命令确认。',
  });

  const hasError = findings.some((f) => f.level === 'error');
  return { ok: !hasError, findings, stats: { bytes, nodes, depth: scan.depth, inbounds: inbounds.length, outbounds: outbounds.length } };
}

/** 页面上"载入示例"按钮使用的安全占位示例。采用 V2Fly v4 文档的写法（vnext / network）；Xray 当前文档的出站写法已有不同。 */
export const SAMPLE_CONFIG = `{
  "log": { "loglevel": "warning" },
  "inbounds": [
    {
      "tag": "socks-in",
      "listen": "127.0.0.1",
      "port": 10808,
      "protocol": "socks",
      "settings": { "udp": true }
    }
  ],
  "outbounds": [
    {
      "tag": "proxy",
      "protocol": "vmess",
      "settings": {
        "vnext": [
          {
            "address": "example.com",
            "port": 443,
            "users": [
              { "id": "00000000-0000-4000-8000-000000000000", "security": "auto" }
            ]
          }
        ]
      },
      "streamSettings": {
        "network": "tcp",
        "security": "tls",
        "tlsSettings": { "serverName": "example.com" }
      }
    },
    { "tag": "direct", "protocol": "freedom" }
  ]
}
`;
