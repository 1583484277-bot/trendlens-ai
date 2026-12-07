-- TrendLens AI
-- 09 不同作者行为表现分析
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
