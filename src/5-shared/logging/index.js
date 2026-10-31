import { Log } from './Log.js';

// ✅ 模块级单例，符合 Node.js 模块缓存机制
// 它只是"持有者"，具体实现由 system.js 决定
export const logger = new Log();


export function ShowLogo() {
    console.log(`
\x1b[31m██████\x1b[0m █\x1b[32m██████\x1b[0m  █████  █████ █   █         \x1b[34m█    █\x1b[0m  █████ ██████ █   █   █████ █    █  █████ ██████
\x1b[31m█     \x1b[0m █\x1b[32m█    █\x1b[0m █    █ █    █ █  █          \x1b[34m█    █\x1b[0m █    █ █    █ █  █   █      █    █ █    █ █    █
\x1b[31m█████ \x1b[0m █\x1b[32m██████\x1b[0m █    █ █    █ ███           \x1b[34m█ ██ █\x1b[0m █    █ ██████ ███     █████ ██████ █    █ ██████
\x1b[31m█     \x1b[0m █\x1b[32m█    █\x1b[0m █    █ █    █ █  █          \x1b[34m██  ██\x1b[0m █    █ █   █  █  █        █ █    █ █    █ █     
\x1b[31m██████\x1b[0m █\x1b[32m██████\x1b[0m  █████  █████ █   █         \x1b[34m█    █\x1b[0m  █████ █    █ █   █  █████  █    █  █████ █     `);
}