-- TrendLens AI
-- 04 视频行为表现分析
USE trendlens_ai;

SELECT
    video_id,
    COUNT(*) AS record_count,
    SUM(is_click) AS click_count,
    SUM(is_like) AS like_count,
    SUM(is_follow) AS follow_count,
    SUM(is_comment) AS comment_count,
    SUM(is_forward) AS forward_count,
    SUM(long_view) AS long_view_count,
    ROUND(SUM(is_like) / COUNT(*) * 100, 2) AS like_rate,
    ROUND(SUM(long_view) / COUNT(*) * 100, 2) AS long_view_rate
FROM log_standard_0408_0421
GROUP BY video_id
HAVING COUNT(*) >= 10
ORDER BY like_rate DESC
LIMIT 20;
