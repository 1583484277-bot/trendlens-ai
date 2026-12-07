-- TrendLens AI
-- 13 作者 ID 缺失与占位值专项检查（MySQL 8.0）
-- 目的：确认 author_id 是否存在 NULL、-1 或空字符串，辅助判断第 09 项作者分析的统计范围。
-- 注意：本脚本只读取数据，不修改原表。

USE trendlens_ai;

-- 1. 作者 ID 总体缺失与占位值情况
SELECT
    COUNT(*) AS total_videos,
    COUNT(DISTINCT author_id) AS distinct_non_null_authors,
    SUM(author_id IS NULL) AS null_author_id,
    SUM(TRIM(CAST(author_id AS CHAR)) = '-1') AS minus1_author_id,
    SUM(TRIM(CAST(author_id AS CHAR)) = '') AS blank_author_id
FROM video_features_basic;

-- 2. 查看特殊作者 ID 的视频数量
SELECT
    CASE
        WHEN author_id IS NULL THEN 'NULL'
        WHEN TRIM(CAST(author_id AS CHAR)) = '-1' THEN '-1'
        WHEN TRIM(CAST(author_id AS CHAR)) = '' THEN '空字符串'
        ELSE '其他值'
    END AS author_id_type,
    COUNT(*) AS video_count
FROM video_features_basic
GROUP BY
    CASE
        WHEN author_id IS NULL THEN 'NULL'
        WHEN TRIM(CAST(author_id AS CHAR)) = '-1' THEN '-1'
        WHEN TRIM(CAST(author_id AS CHAR)) = '' THEN '空字符串'
        ELSE '其他值'
    END;
