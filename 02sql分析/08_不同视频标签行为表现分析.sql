-- TrendLens AI
-- 08 不同视频标签行为表现分析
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
tag_split AS (
    SELECT
        v.video_id,
        jt.tag_id
    FROM video_features_basic v
    JOIN JSON_TABLE(
        CONCAT('[', REPLACE(TRIM(v.tag), ' ', ''), ']'),
        '$[*]' COLUMNS (
            tag_id VARCHAR(20) PATH '$'
        )
    ) AS jt
    WHERE v.tag IS NOT NULL
      AND TRIM(v.tag) NOT IN ('', '-1')
      -- 仅解析数字 ID 组成的逗号分隔标签，避免异常字符串导致 JSON_TABLE 报错
      AND TRIM(v.tag) REGEXP '^[0-9]+(,[0-9]+)*
),
tag_behavior AS (
    SELECT
        t.tag_id,
        b.video_id,
        b.record_count,
        b.like_count,
        b.long_view_count
    FROM tag_split t
    JOIN video_behavior b
        ON t.video_id = b.video_id
)
SELECT
    tag_id,
    COUNT(DISTINCT video_id) AS video_count,
    SUM(record_count) AS record_count,
    SUM(like_count) AS like_count,
    SUM(long_view_count) AS long_view_count,
    ROUND(SUM(like_count) / SUM(record_count) * 100, 2) AS like_rate,
    ROUND(SUM(long_view_count) / SUM(record_count) * 100, 2) AS long_view_rate
FROM tag_behavior
GROUP BY tag_id
HAVING COUNT(DISTINCT video_id) >= 20
ORDER BY record_count DESC;

),
tag_behavior AS (
    SELECT
        t.tag_id,
        b.video_id,
        b.record_count,
        b.like_count,
        b.long_view_count
    FROM tag_split t
    JOIN video_behavior b
        ON t.video_id = b.video_id
)
SELECT
    tag_id,
    COUNT(DISTINCT video_id) AS video_count,
    SUM(record_count) AS record_count,
    SUM(like_count) AS like_count,
    SUM(long_view_count) AS long_view_count,
    ROUND(SUM(like_count) / SUM(record_count) * 100, 2) AS like_rate,
    ROUND(SUM(long_view_count) / SUM(record_count) * 100, 2) AS long_view_rate
FROM tag_behavior
GROUP BY tag_id
HAVING COUNT(DISTINCT video_id) >= 20
ORDER BY record_count DESC;
