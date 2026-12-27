import { randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { networkInterfaces } from 'node:os';
import { mkdtempSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import qrcode from 'qrcode-generator';
import { createInbox } from './server';

function lanAddress() {
  const net = networkInterfaces();
  for (const name of Object.keys(net).filter(n => /^en\d+$/.test(n)).sort()) {
    const nic = net[name]?.find(i => i.family === 'IPv4' && !i.internal &&
      /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address));
    if (nic) return nic.address;
  }
  throw new Error('没有找到局域网地址，请先让 Mac 连上家庭 Wi-Fi。');
}

const host = process.argv.includes('--lan') ? lanAddress() : '127.0.0.1';
const key = randomBytes(24).toString('base64url');
const server = createInbox(key);
server.on('error', error => {
  console.error('启动失败，请确认没有重复启动收件箱。', error.message);
  process.exitCode = 1;
});
server.listen(3917, host, () => {
  const url = `http://${host}:3917/#${key}`;
  console.log('交点招聘收件箱已启动。保持电脑唤醒和终端打开，按 Control+C 停止。');
  console.log('个人投稿地址（请勿转发）', url);
  if (host === '127.0.0.1' || process.platform !== 'darwin') return;
  console.log('请在可信的同一局域网内用手机相机扫码。局域网传输未加密，只发送公开招聘信息。');
  mkdirSync('workspace', {recursive:true});
  const dir = mkdtempSync('workspace/inbox-');
  function stop() {
    rmSync(dir, {recursive:true, force:true});
    server.close();
  }
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  try {
    const code = qrcode(0, 'M');
    code.addData(url);
    code.make();
    const file = dir + '/交点招聘收件箱.gif';
    writeFileSync(file, Buffer.from(code.createDataURL(10).split(',')[1], 'base64'));
    execFileSync('/usr/bin/open', [file]);
  } catch {
    console.error('二维码未能打开，可以在手机浏览器中输入上方个人投稿地址。');
  }
});
