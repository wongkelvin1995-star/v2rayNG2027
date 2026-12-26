import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkConfig, LIMITS, SAMPLE_CONFIG } from '../src/lib/json-check.ts';

const texts = (r) => r.findings.map((f) => f.text).join('\n');

test('占位示例通过检查且没有警告', () => {
  const r = checkConfig(SAMPLE_CONFIG);
  assert.equal(r.ok, true);
  assert.equal(r.stats.inbounds, 1);
  assert.equal(r.stats.outbounds, 2);
  assert.equal(r.findings.filter((f) => f.level === 'warn' || f.level === 'error').length, 0);
});

test('空输入、语法错误、尾随逗号、注释', () => {
  assert.equal(checkConfig('   ').ok, false);
  const bad = checkConfig('{"inbounds": [1,], }');
  assert.equal(bad.ok, false);
  assert.match(texts(bad), /语法错误/);
  assert.match(texts(bad), /尾随逗号/);
  const commented = checkConfig('{\n  // 注释\n  "log": {}\n}');
  assert.equal(commented.ok, false);
  assert.match(texts(commented), /注释/);
});

test('字符串里的斜杠与括号不被误判', () => {
  const r = checkConfig('{"outbounds":[{"protocol":"freedom","tag":"a//b{[" }]}');
  assert.equal(r.ok, true);
  assert.equal(r.stats.depth, 3);
});

test('超过大小、深度上限时拒绝解析', () => {
  const big = '"' + 'a'.repeat(LIMITS.maxBytes + 10) + '"';
  assert.match(texts(checkConfig(big)), /超过本工具/);
  const deep = '['.repeat(LIMITS.maxDepth + 1) + ']'.repeat(LIMITS.maxDepth + 1);
  const r = checkConfig(deep);
  assert.equal(r.ok, false);
  assert.match(texts(r), /嵌套深度/);
  const huge = '['.repeat(200000);
  assert.equal(checkConfig(huge).ok, false);
});

test('节点数量上限', () => {
  const many = '[' + Array.from({ length: LIMITS.maxNodes + 5 }, () => '0').join(',') + ']';
  assert.match(texts(checkConfig(many)), /节点数量/);
});

test('顶层不是对象', () => {
  const r = checkConfig('[1,2,3]');
  assert.equal(r.ok, false);
  assert.match(texts(r), /顶层不是对象/);
});

test('监听地址：缺省与非回环会提醒，回环不提醒', () => {
  const missing = checkConfig('{"inbounds":[{"port":1080,"protocol":"socks"}],"outbounds":[{"protocol":"freedom"}]}');
  assert.match(texts(missing), /没有写 listen/);
  const open = checkConfig('{"inbounds":[{"listen":"192.168.1.5","port":1080,"protocol":"socks"}],"outbounds":[{"protocol":"freedom"}]}');
  assert.match(texts(open), /不是本机回环地址/);
  const local = checkConfig('{"inbounds":[{"listen":"127.0.0.1","port":1080,"protocol":"socks"}],"outbounds":[{"protocol":"freedom"}]}');
  assert.doesNotMatch(texts(local), /listen/);
});

test('跳过证书验证与重复 tag 会提醒', () => {
  const r = checkConfig(
    JSON.stringify({
      inbounds: [{ tag: 'x', listen: '127.0.0.1', port: 1, protocol: 'socks' }],
      outbounds: [
        { tag: 'x', protocol: 'vless', streamSettings: { security: 'tls', tlsSettings: { allowInsecure: true } } },
      ],
    }),
  );
  assert.match(texts(r), /allowInsecure/);
  assert.match(texts(r), /重复的 tag/);
});

test('结果里不回显字段的值', () => {
  const secret = 'SUPER-SECRET-VALUE-123456';
  const r = checkConfig(
    JSON.stringify({
      inbounds: [{ listen: '10.0.0.8', port: 1080, protocol: 'socks' }],
      outbounds: [{ protocol: 'trojan', settings: { servers: [{ address: 'secret.example.com', password: secret }] } }],
    }),
  );
  const out = texts(r);
  assert.ok(!out.includes(secret));
  assert.ok(!out.includes('secret.example.com'));
  assert.ok(!out.includes('10.0.0.8'));
});

test('旧式键与类型错误', () => {
  const r = checkConfig('{"inbound":{},"inbounds":{},"outbounds":[]}');
  assert.match(texts(r), /旧式/);
  assert.match(texts(r), /inbounds 应为数组/);
  assert.equal(r.ok, false);
});
