-- TrendLens AI
-- 12 行为字段编码与空值检查（MySQL 8.0）
-- 用途：确认行为标记字段是否为 0/1，是否存在 NULL 或其他编码。
-- 只读检查，不修改原始数据。

USE trendlens_ai;

SELECT
    'is_click' AS field_name,
    COALESCE(CAST(is_click AS CHAR), 'NULL') AS field_value,
    COUNT(*) AS row_count
FROM log_standard_0408_0421
GROUP BY is_click

UNION ALL
SELECT 'is_like', COALESCE(CAST(is_like AS CHAR), 'NULL'), COUNT(*)
FROM log_standard_0408_0421
GROUP BY is_like

UNION ALL
SELECT 'is_follow', COALESCE(CAST(is_follow AS CHAR), 'NULL'), COUNT(*)
FROM log_standard_0408_0421
GROUP BY is_follow

UNION ALL
SELECT 'is_comment', COALESCE(CAST(is_comment AS CHAR), 'NULL'), COUNT(*)
FROM log_standard_0408_0421
GROUP BY is_comment

UNION ALL
SELECT 'is_forward', COALESCE(CAST(is_forward AS CHAR), 'NULL'), COUNT(*)
FROM log_standard_0408_0421
GROUP BY is_forward

UNION ALL
SELECT 'long_view', COALESCE(CAST(long_view AS CHAR), 'NULL'), COUNT(*)
FROM log_standard_0408_0421
GROUP BY long_view

ORDER BY field_name, field_value;
