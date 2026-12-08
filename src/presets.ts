export const presets = [
  {
    id: 'redis',
    name: 'Redis 缓存三兄弟',
    category: '后端面试',
    markdown: `# Redis 缓存三兄弟

> 面试高频 · 看清楚请求为什么会打到数据库

## 缓存穿透
查询的数据在缓存和数据库中都不存在。
**应对** · 缓存空值，或用布隆过滤器拦截。

## 缓存击穿
一个热点 Key 过期，大量请求同时回源。
**应对** · 互斥重建缓存，或采用逻辑过期。

## 缓存雪崩
大批 Key 集中过期，或缓存服务不可用。
**应对** · TTL 加随机抖动，配合限流与降级。

---

**记忆口诀** · 穿透是没有，击穿是一个，雪崩是一片。`,
  },
  {
    id: 'ai',
    name: 'AI 编程提示词心法',
    category: '开发效率',
    markdown: `# AI 编程提示词心法

> 用「给搜索结果加分页」练习把任务交代清楚。

## 01 · 补充上下文
说明项目用 React 和 TypeScript，列表已有 loading、empty 和 error 三种状态。

## 02 · 写清楚约束
每页 20 条，页码进入 URL。筛选条件改变时回到第一页。

## 03 · 拆分任务
先梳理 URL 与请求状态，再做分页控件和键盘交互。

## 04 · 给出验收标准
刷新保留页码，快速切页时旧请求的结果不会覆盖新页面。`,
  },
  {
    id: 'mysql',
    name: 'MySQL 索引失效速查',
    category: '数据库',
    markdown: `# MySQL 索引失效速查

> 假设 orders 表给 created_at 加了普通索引。

## 避免在索引列上套函数
\`\`\`sql
WHERE DATE(created_at) = '2026-12-08'
\`\`\`

## 改成半开区间
\`\`\`sql
WHERE created_at >= '2026-12-08'
  AND created_at <  '2026-12-09'
\`\`\`

## 用执行计划检查
给查询加 \`EXPLAIN\`，对比 **key**、**type** 和 **rows**。结果取决于索引定义、数据分布与优化器选择。`,
  },
  {
    id: 'git',
    name: 'Git 撤销操作速查',
    category: '工程实践',
    markdown: `# Git 撤销操作速查

| 当前状态 | 常用命令 |
| --- | --- |
| 工作区改动 | \`git restore -- <file>\` |
| 已暂存 | \`git restore --staged -- <file>\` |
| 刚提交，尚未推送 | \`git reset --soft HEAD~1\` |
| 已推送共享分支 | \`git revert <commit>\` |

## 运行前看一眼
\`\`\`bash
git status
git log --oneline -5
\`\`\`

> restore 会丢弃指定的工作区改动。reset 会移动分支指针，revert 会生成新提交。`,
  },
] as const
