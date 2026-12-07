-- TrendLens AI
-- 09 不同作者行为表现分析
-- 口径：按作者汇总其关联视频的行为日志，按日志量降序展示前 20 位作者。
-- 数据检查：当前分析样本中 author_id=0 关联 1 个视频；HAVING 至少 2 个视频的条件会将其排除。
-- 注意：本查询不主动排除 NULL 或 -1 作者 ID；如后续样本出现这些值，应结合数据字典确认其含义。
USE trendlens_ai;

WITH video_behavior AS (
    SELECT
        video_id,
        COUNT(*) AS record_count,
        SUM(is_like) AS like_count,
        SUM(long_view) AS long_view_count
    FROM log_standard_0408_0421
    GROUP BY video_id
),
author_behavior AS (
    SELECT
        v.author_id,
        b.video_id,
        b.record_count,
        b.like_count,
        b.long_view_count
    FROM video_features_basic v
    JOIN video_behavior b
        ON v.video_id = b.video_id
)
SELECT
    author_id,
    COUNT(DISTINCT video_id) AS video_count,
    SUM(record_count) AS record_count,
    SUM(like_count) AS like_count,
    SUM(long_view_count) AS long_view_count,
    ROUND(SUM(like_count) / SUM(record_count) * 100, 2) AS like_rate,
    ROUND(SUM(long_view_count) / SUM(record_count) * 100, 2) AS long_view_rate
FROM author_behavior
GROUP BY author_id
HAVING COUNT(DISTINCT video_id) >= 2
ORDER BY record_count DESC
LIMIT 20;
