-- TrendLens AI
-- 03 不同活跃层级行为记录发生比例分析
-- 口径说明：各 rate = 该层级某行为标记为 1 的日志条数 / 该层级全部日志条数。
-- 这是日志记录层面的行为发生比例，不是发生过该行为的去重用户占比；点击比例也不应解释为点击率（曝光转化率）。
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
)
SELECT
    level_name,
    COUNT(*) AS user_count,
    ROUND(SUM(click_count) / SUM(action_count) * 100, 2) AS click_rate,
    ROUND(SUM(like_count) / SUM(action_count) * 100, 2) AS like_rate,
    ROUND(SUM(follow_count) / SUM(action_count) * 100, 2) AS follow_rate,
    ROUND(SUM(comment_count) / SUM(action_count) * 100, 2) AS comment_rate,
    ROUND(SUM(forward_count) / SUM(action_count) * 100, 2) AS forward_rate,
    ROUND(SUM(long_view_count) / SUM(action_count) * 100, 2) AS long_view_rate
FROM user_level
GROUP BY level_name
ORDER BY MIN(action_count);
