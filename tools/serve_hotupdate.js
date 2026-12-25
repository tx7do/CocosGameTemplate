#!/usr/bin/env node
/**
 * 本地热更服务器：把构建产物目录当 CDN 用（真机联调）。
 *
 * 用法：
 *   node tools/serve_hotupdate.js [目录] [端口]
 *   node tools/serve_hotupdate.js build/wechatgame 7788
 *
 * 行为：静态文件服务，带 CORS 与 no-cache 头（便于反复构建验证），
 * 访问 http://<本机IP>:<端口>/manifest.json 即热更清单地址。
 */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(process.argv[2] || 'build');
const PORT = Number(process.argv[3] || 7788);

const MIME = {
    '.json': 'application/json',
    '.js': 'application/javascript',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.webp': 'image/webp',
    '.m4a': 'audio/mp4',
    '.mp3': 'audio/mpeg',
};

if (!fs.existsSync(ROOT)) {
    console.error('[serve] 目录不存在：' + ROOT);
    console.error('[serve] 请先在 Creator 构建一次');
    process.exit(1);
}

http.createServer((req, res) => {
    let urlPath = '/';
    try {
        urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
    } catch {
        res.writeHead(400).end('bad request');
        return;
    }
    const rootResolved = path.resolve(ROOT);
    let file = path.resolve(path.join(rootResolved, urlPath));
    if (file !== rootResolved && !file.startsWith(rootResolved + path.sep)) {
        res.writeHead(403).end();
        return;
    }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
        file = path.join(file, 'index.html');
    }

    if (!fs.existsSync(file) || fs.statSync(file).isFile() === false) {
        res.writeHead(404).end('not found');
        return;
    }

    res.writeHead(200, {
        'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'no-cache',
    });
    fs.createReadStream(file).pipe(res);
}).listen(PORT, () => {
    const os = require('os');
    const nets = os.networkInterfaces();
    const ips = ['localhost'];
    for (const list of Object.values(nets)) {
        for (const net of list || []) {
            if (net.family === 'IPv4' && !net.internal) {
                ips.push(net.address);
            }
        }
    }
    console.log(`[serve] 根目录 ${ROOT}`);
    console.log('[serve] 热更地址（任选其一，与 env_config.cdn / 构建面板服务器地址保持一致）：');
    for (const ip of ips) {
        console.log(`  http://${ip}:${PORT}/`);
    }
});
