-- TrendLens AI
-- 10 用户活跃度与视频类型综合分析
USE trendlens_ai;

WITH user_activity AS (
    SELECT
        user_id,
        COUNT(*) AS action_count,
        CASE
            WHEN COUNT(*) < 10 THEN '低活跃'
            WHEN COUNT(*) < 30 THEN '中低活跃'
            WHEN COUNT(*) < 60 THEN '中高活跃'
            ELSE '高活跃'
        END AS activity_level
    FROM log_standard_0408_0421
    GROUP BY user_id
),
combined_behavior AS (
    SELECT
        ua.user_id,
        ua.activity_level,
        COALESCE(NULLIF(TRIM(v.video_type), ''), 'UNKNOWN') AS video_type,
        l.video_id,
        l.is_like,
        l.long_view
    FROM log_standard_0408_0421 l
    JOIN user_activity ua
        ON l.user_id = ua.user_id
    JOIN video_features_basic v
        ON l.video_id = v.video_id
)
SELECT
    activity_level,
    video_type,
    COUNT(DISTINCT user_id) AS user_count,
    COUNT(DISTINCT video_id) AS video_count,
    COUNT(*) AS record_count,
    SUM(is_like) AS like_count,
    SUM(long_view) AS long_view_count,
    ROUND(SUM(is_like) / COUNT(*) * 100, 2) AS like_rate,
    ROUND(SUM(long_view) / COUNT(*) * 100, 2) AS long_view_rate
FROM combined_behavior
GROUP BY activity_level, video_type
ORDER BY
    CASE activity_level
        WHEN '低活跃' THEN 1
        WHEN '中低活跃' THEN 2
        WHEN '中高活跃' THEN 3
        WHEN '高活跃' THEN 4
    END,
    video_type;
