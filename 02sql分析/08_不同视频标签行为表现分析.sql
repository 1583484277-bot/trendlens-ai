-- TrendLens AI
-- 08 不同视频标签行为表现分析
-- 口径：按标签统计关联视频的行为日志；同一视频有多个标签时，会分别计入每个标签。
-- like_rate / long_view_rate 为行为日志记录层面的发生比例，不是用户占比。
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
        CASE
            WHEN TRIM(v.tag) REGEXP '^[0-9]+(,[0-9]+)*
    WHERE v.tag IS NOT NULL
      AND TRIM(v.tag) NOT IN ('', '-1')
      AND TRIM(v.tag) REGEXP '^[0-9]+(,[0-9]+)*$'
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

            THEN CONCAT('[', TRIM(v.tag), ']')
            ELSE '[]'
        END,
        '$[*]' COLUMNS (
            tag_id VARCHAR(20) PATH '
    WHERE v.tag IS NOT NULL
      AND TRIM(v.tag) NOT IN ('', '-1')
      AND TRIM(v.tag) REGEXP '^[0-9]+(,[0-9]+)*$'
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

        )
    ) AS jt
    WHERE v.tag IS NOT NULL
      AND TRIM(v.tag) NOT IN ('', '-1')
      AND TRIM(v.tag) REGEXP '^[0-9]+(,[0-9]+)*$'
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
