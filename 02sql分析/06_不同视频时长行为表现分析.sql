-- TrendLens AI
-- 06 不同视频时长行为表现分析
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
video_duration_group AS (
    SELECT
        video_id,
        CASE
            WHEN video_duration <= 30000 THEN '30秒及以内'
            WHEN video_duration <= 60000 THEN '30-60秒'
            WHEN video_duration <= 120000 THEN '60-120秒'
            ELSE '120秒以上'
        END AS duration_group
    FROM video_features_basic
    WHERE video_duration > 0
)
SELECT
    d.duration_group,
    COUNT(DISTINCT b.video_id) AS video_count,
    SUM(b.record_count) AS record_count,
    SUM(b.like_count) AS like_count,
    SUM(b.long_view_count) AS long_view_count,
    ROUND(SUM(b.like_count) / SUM(b.record_count) * 100, 2) AS like_rate,
    ROUND(SUM(b.long_view_count) / SUM(b.record_count) * 100, 2) AS long_view_rate
FROM video_behavior b
JOIN video_duration_group d
    ON b.video_id = d.video_id
GROUP BY d.duration_group
ORDER BY
    CASE d.duration_group
        WHEN '30秒及以内' THEN 1
        WHEN '30-60秒' THEN 2
        WHEN '60-120秒' THEN 3
        WHEN '120秒以上' THEN 4
    END;
