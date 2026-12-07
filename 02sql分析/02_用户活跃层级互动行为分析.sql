-- TrendLens AI
-- 02 不同活跃层级用户的互动行为分析
USE trendlens_ai;

WITH user_behavior AS (
    SELECT
        user_id,
        COUNT(*) AS action_count,
        SUM(is_click) AS click_count,
        SUM(is_like) AS like_count,
        SUM(is_follow) AS follow_count,
        SUM(is_comment) AS comment_count,
        SUM(is_forward) AS forward_count,
        SUM(long_view) AS long_view_count
    FROM log_standard_0408_0421
    GROUP BY user_id
),
user_level AS (
    SELECT
        user_id,
        action_count,
        click_count,
        like_count,
        follow_count,
        comment_count,
        forward_count,
        long_view_count,
        CASE
            WHEN action_count < 10 THEN '低活跃用户'
            WHEN action_count < 30 THEN '中低活跃用户'
            WHEN action_count < 60 THEN '中高活跃用户'
            ELSE '高活跃用户'
        END AS level_name
    FROM user_behavior
),
result AS (
    SELECT
        level_name,
        COUNT(*) AS user_count,
        AVG(action_count) AS avg_actions,
        AVG(click_count) AS avg_clicks,
        AVG(like_count) AS avg_likes,
        AVG(follow_count) AS avg_follows,
        AVG(comment_count) AS avg_comments,
        AVG(forward_count) AS avg_forwards,
        AVG(long_view_count) AS avg_long_views
    FROM user_level
    GROUP BY level_name

    UNION ALL

    SELECT
        '总体平均',
        COUNT(*),
        AVG(action_count),
        AVG(click_count),
        AVG(like_count),
        AVG(follow_count),
        AVG(comment_count),
        AVG(forward_count),
        AVG(long_view_count)
    FROM user_level
)
SELECT
    level_name,
    user_count,
    ROUND(avg_actions, 2) AS avg_actions,
    ROUND(avg_clicks, 2) AS avg_clicks,
    ROUND(avg_likes, 2) AS avg_likes,
    ROUND(avg_follows, 2) AS avg_follows,
    ROUND(avg_comments, 2) AS avg_comments,
    ROUND(avg_forwards, 2) AS avg_forwards,
    ROUND(avg_long_views, 2) AS avg_long_views
FROM result
ORDER BY FIELD(
    level_name,
    '低活跃用户',
    '中低活跃用户',
    '中高活跃用户',
    '高活跃用户',
    '总体平均'
);
