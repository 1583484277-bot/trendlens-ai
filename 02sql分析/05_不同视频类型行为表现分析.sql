-- TrendLens AI
-- 05 不同视频类型行为表现分析
USE trendlens_ai;

WITH video_behavior AS (
    SELECT
        video_id,
        COUNT(*) AS record_count,
        SUM(is_click) AS click_count,
        SUM(is_like) AS like_count,
        SUM(is_comment) AS comment_count,
        SUM(is_forward) AS forward_count,
        SUM(long_view) AS long_view_count
    FROM log_standard_0408_0421
    GROUP BY video_id
)
SELECT
    COALESCE(NULLIF(TRIM(v.video_type), ''), '未知') AS video_type,
    COUNT(DISTINCT b.video_id) AS video_count,
    SUM(b.record_count) AS record_count,
    SUM(b.click_count) AS click_count,
    SUM(b.like_count) AS like_count,
    SUM(b.long_view_count) AS long_view_count,
    ROUND(SUM(b.like_count) / SUM(b.record_count) * 100, 2) AS like_rate,
    ROUND(SUM(b.long_view_count) / SUM(b.record_count) * 100, 2) AS long_view_rate
FROM video_behavior b
JOIN video_features_basic v
    ON b.video_id = v.video_id
GROUP BY COALESCE(NULLIF(TRIM(v.video_type), ''), '未知')
ORDER BY record_count DESC;
