const CUR_ROOM_NAME = "worker.dashboard";

/** @type {NodeJS.Timeout | null} */
let intervalHandler = null;

/** @type {import('socket.io').Server | null} */
let myIO = null;

/**
 * @typedef {Object} WorkerPoolLike
 * @property {() => any} getInfo
 */

/** @type {WorkerPoolLike | null} */
let workerPool = null;

/**
 * 注册 客户端 -> 服务器的事件
 * @param {import('socket.io').Socket} socket
 * @param {any} services
 * @param {any} eventManager
 */
export function registerSocketEvents(socket, services, eventManager) {
    socket.on('subscribe:worker.dashboard', () => {
        socket.join(CUR_ROOM_NAME);
        run();
    });
    socket.on('unsubscribe:worker.dashboard', () => {
        socket.leave(CUR_ROOM_NAME);
        stop();
    });
}

/**
 * 注册 服务器 -> 客户端 的广播
 * @param {import('socket.io').Server} io
 * @param {any} services
 * @param {any} eventManager
 */
export function registerGlobalBroadcasts(io, services, eventManager) {
    myIO = io;
    workerPool = services.workerPool;
}

function getDataInterval() {
    if (!myIO) return;
    return myIO.to(CUR_ROOM_NAME).emit(`WorkerPool.Status`, workerPool?.getInfo());
}

function run() {
    if (intervalHandler) return;
    intervalHandler = setInterval(getDataInterval, 3_000);
}

function stop() {
    if (!myIO) return;
    if ((myIO.sockets.adapter.rooms.get(CUR_ROOM_NAME)?.size ?? 0) > 0) return;
    if (intervalHandler) {
        clearInterval(intervalHandler);
        intervalHandler = null;
    }
}