import { UserInputError } from "../../../../5-shared/errors/index.js"

/**
 * @swagger
 * components:
 *   parameters:
 *     TagIdQuery:
 *       in: query
 *       name: tagid
 *       schema:
 *         type: integer
 *         minimum: 1
 *       required: true
 *       description: |
 *         标签 ID，必须为正整数。
 *         用于删除标签、解除图书与标签的关联等**标签操作**场景。
 *       example: 1
 *
 *     IncludeTagIdQuery:
 *       in: query
 *       name: tagid
 *       schema:
 *         type: integer
 *         minimum: 1
 *       required: false
 *       description: |
 *         **列表筛选（包含）** 条件，可选。
 *         仅返回包含该标签 ID 的图书；非法值（非数字或 <= 0）将被静默忽略，不做过滤（例如 23）。
 *       example: 23
 *
 *     NotTagQuery:
 *       in: query
 *       name: nottag
 *       schema:
 *         type: string
 *         pattern: '^\d+(,\d+)*$'
 *       required: false
 *       description: |
 *         **列表筛选（排除）** 条件，可选。
 *         排除指定标签 ID 的图书，多个 ID 用英文逗号分隔（例如 43,34）。
 *       example: "43,34"
 */
export class TagIdQuery {
    /**
     * 解析单值 `tagid`（必填、必须为正整数）
     * @param {Object} query - Koa ctx.query
     * @returns {number}
     * @throws {UserInputError} 缺失、非数字或 <= 0
     */
    static fromQuery(query) {
        const tagid = query.tagid * 1;
        if (isNaN(tagid) || tagid <= 0) throw new UserInputError("标签ID不正确。");
        return tagid;
    }
}

/**
 * 图书列表标签筛选请求解析器。
 *
 * 将 `tagid`（包含）与 `nottag`（排除，逗号分隔）解析为
 * `BookQueryService.listBooks({ tagId, excludeTagIds })` 所需的入参。
 *
 * 解析容错策略：
 *   - `tagid` 缺失或非法 → `tagId = 0`（视为不按标签包含过滤）
 *   - `nottag` 中非法片段 → 静默丢弃，仅保留可解析为整数的 ID
 */
export class TagFilterRequest {
    /**
     * @param {Object} query - Koa ctx.query 原始对象
     * @returns {{ tagId: number, excludeTagIds: number[] }}
     */
    static fromQuery(query) {
        // 1. 解析 tagId（确保是数字；非法值或未传视为 0，即不按标签过滤）
        const tagId = query.tagid ? parseInt(query.tagid, 10) : 0;

        // 2. 解析 nottag（字符串 '1,2,3' -> 数组 [1,2,3]）
        let excludeTagIds = [];
        if (query.nottag) {
            excludeTagIds = query.nottag
                .split(',')
                .map(t => parseInt(t, 10))
                .filter(n => !isNaN(n)); // 过滤无效数字——即使输入错误也被吃掉了
        }

        return {
            tagId,
            excludeTagIds,
        };
    }
}