#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import https from 'node:https';
import http from 'node:http';
import AdmZip from 'adm-zip';

// ---------- 配置映射 ----------
const PLATFORM_MAP = {
    'win32-x64': {
        platform: 'win64',
        dirPrefix: 'win64',
        folderName: 'chrome-win64',
    },
    'linux-x64': {
        platform: 'linux64',
        dirPrefix: 'linux',
        folderName: 'chrome-linux64',
    },
};

// ---------- 工具函数 ----------
function getPlatformInfo() {
    const key = `${process.platform}-${process.arch}`;
    const info = PLATFORM_MAP[key];
    if (!info) {
        throw new Error(
            `不支持的平台: ${process.platform} ${process.arch}\n` +
            `当前支持: ${Object.keys(PLATFORM_MAP).join(', ')}`
        );
    }
    return info;
}

/**
 * 修复解压后的文件权限（仅非 Windows 平台需要）
 * AdmZip 不保留 zip 中的 unix 权限位，chrome 二进制会丢失 x 位导致 EACCES
 */
function fixPermissions(baseDir, folderName) {
    if (process.platform === 'win32') return; // NTFS 不需要 chmod

    const rootDir = path.join(baseDir, folderName);
    if (!fs.existsSync(rootDir)) return;

    // 已知需要可执行权限的文件（不同 Chrome 版本略有差异，列表尽量覆盖）
    const EXECUTABLE_NAMES = new Set([
        'chrome',
        'chrome_crashpad_handler',
        'chrome_sandbox',
        'chrome-wrapper',
        'nacl_helper',
        'nacl_helper_bootstrap',
    ]);

    const walk = (dir) => {
        fs.chmodSync(dir, 0o755);
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const fullPath = path.join(dir, entry.name);
            if (entry.isDirectory()) {
                walk(fullPath);
            } else if (entry.isFile()) {
                // 已知可执行文件，或无扩展名文件（Linux 可执行文件的典型特征）→ 755
                const isExecutable =
                    EXECUTABLE_NAMES.has(entry.name) || path.extname(entry.name) === '';
                fs.chmodSync(fullPath, isExecutable ? 0o755 : 0o644);
            }
            // 符号链接保持原样，不做修改
        }
    };

    walk(rootDir);
    console.log('已修复文件权限');
}

/**
 * 带重定向跟随的下载函数，返回 Promise<Buffer>
 */
function downloadFile(url, maxRedirects = 5) {
    return new Promise((resolve, reject) => {
        const client = url.startsWith('https') ? https : http;

        const request = client.get(url, (response) => {
            const { statusCode, headers } = response;

            if (statusCode >= 300 && statusCode < 400 && headers.location) {
                if (maxRedirects <= 0) {
                    return reject(new Error('重定向次数过多'));
                }
                const redirectUrl = new URL(headers.location, url).href;
                response.resume();
                return resolve(downloadFile(redirectUrl, maxRedirects - 1));
            }

            if (statusCode !== 200) {
                return reject(new Error(`下载失败，HTTP ${statusCode}: ${url}`));
            }

            const chunks = [];
            response.on('data', (chunk) => chunks.push(chunk));
            response.on('end', () => resolve(Buffer.concat(chunks)));
            response.on('error', reject);
        });

        request.on('error', reject);
        request.setTimeout(60_000, () => {
            request.destroy(new Error('下载超时（60秒）'));
        });
    });
}

// ---------- 主流程 ----------
async function main() {
    const version = process.argv[2];
    if (!version) {
        console.error('用法: node install-chrome.js <chrome版本号>');
        console.error('示例: node install-chrome.js 156.0.8078.47');
        process.exit(1);
    }

    if (!/^\d+\.\d+\.\d+\.\d+$/.test(version)) {
        console.error(`版本号格式不正确: ${version}，期望格式如 156.0.8078.47`);
        process.exit(1);
    }

    const { platform, dirPrefix, folderName } = getPlatformInfo();

    const zipName = `chrome-${platform}.zip`;
    const downloadUrl = `https://registry.npmmirror.com/-/binary/chrome-for-testing/${version}/${platform}/${zipName}`;

    // 支持 PUPPETEER_CACHE_DIR 环境变量，默认 ~/.cache/puppeteer
    const cacheRoot = process.env.PUPPETEER_CACHE_DIR
        ? path.resolve(process.env.PUPPETEER_CACHE_DIR)
        : path.join(os.homedir(), '.cache', 'puppeteer');

    const cacheDir = path.join(cacheRoot, 'chrome', `${dirPrefix}-${version}`);

    console.log(`目标版本: ${version}`);
    console.log(`平台标识: ${platform} (${process.platform}-${process.arch})`);
    console.log(`下载地址: ${downloadUrl}`);
    console.log(`解压目录: ${cacheDir}`);

    const expectedFolder = path.join(cacheDir, folderName);
    if (fs.existsSync(expectedFolder)) {
        console.log(`\n✅ 目录已存在，跳过下载: ${expectedFolder}`);
        return;
    }

    console.log('\n开始下载...');
    let zipBuffer;
    try {
        zipBuffer = await downloadFile(downloadUrl);
    } catch (err) {
        console.error(`\n❌ 下载失败: ${err.message}`);
        process.exit(1);
    }

    console.log(`下载完成，大小: ${(zipBuffer.length / 1024 / 1024).toFixed(1)} MB`);

    console.log('开始解压...');
    try {
        fs.mkdirSync(cacheDir, { recursive: true });
        const zip = new AdmZip(zipBuffer);
        zip.extractAllTo(cacheDir, /* overwrite */ true);
    } catch (err) {
        console.error(`\n❌ 解压失败: ${err.message}`);
        try { fs.rmSync(cacheDir, { recursive: true, force: true }); } catch { /* ignore */ }
        process.exit(1);
    }

    // ★ 关键新增：修复 Unix 权限位
    try {
        fixPermissions(cacheDir, folderName);
    } catch (err) {
        console.error(`\n❌ 修复文件权限失败: ${err.message}`);
        process.exit(1);
    }

    if (!fs.existsSync(expectedFolder)) {
        console.error(`\n❌ 解压完成但未找到预期目录: ${expectedFolder}`);
        process.exit(1);
    }

    console.log(`\n✅ 安装完成: ${expectedFolder}`);

    const executablePath =
        process.platform === 'win32'
            ? path.join(expectedFolder, 'chrome.exe')
            : path.join(expectedFolder, 'chrome');

    if (fs.existsSync(executablePath)) {
        console.log(`可执行文件: ${executablePath}`);
    }
}

try {
    await main();
} catch (err) {
    console.error('未预期的错误:', err);
    process.exit(1);
}