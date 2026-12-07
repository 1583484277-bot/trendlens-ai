-- TrendLens AI
-- 01 用户活跃度分层分析
USE trendlens_ai;

SELECT
    CASE
        WHEN action_count < 10 THEN '低活跃用户'
        WHEN action_count < 30 THEN '中低活跃用户'
        WHEN action_count < 60 THEN '中高活跃用户'
        ELSE '高活跃用户'
    END AS user_level,
    COUNT(*) AS user_count,
    ROUND(AVG(action_count), 2) AS avg_actions
FROM (
    SELECT
        user_id,
        COUNT(*) AS action_count
    FROM log_standard_0408_0421
    GROUP BY user_id
) AS t
GROUP BY user_level
ORDER BY MIN(action_count);
