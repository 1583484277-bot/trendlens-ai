-- TrendLens AI
-- 00 数据质量与关联检查（MySQL 8.0）
-- 目的：在执行 10 项分析前，检查样本规模、关键字段空值、行为字段编码及视频元数据关联情况。
-- 注意：本脚本只读取数据，不修改原表。

USE trendlens_ai;

-- 1. 核对四张核心表的记录数
SELECT 'log_standard_0408_0421' AS table_name, COUNT(*) AS row_count
FROM log_standard_0408_0421
UNION ALL
SELECT 'user_features', COUNT(*) FROM user_features
UNION ALL
SELECT 'video_features_basic', COUNT(*) FROM video_features_basic
UNION ALL
SELECT 'video_features_statistic', COUNT(*) FROM video_features_statistic;

-- 2. 行为日志关键字段空值检查
SELECT
    COUNT(*) AS total_rows,
    SUM(date IS NULL) AS null_date,
    SUM(user_id IS NULL) AS null_user_id,
    SUM(video_id IS NULL) AS null_video_id,
    COUNT(DISTINCT user_id) AS distinct_users,
    COUNT(DISTINCT video_id) AS distinct_videos,
    MIN(date) AS first_date,
    MAX(date) AS last_date
FROM log_standard_0408_0421;

-- 3. 行为字段取值分布
-- 若字段为 0/1 标记，结果应只出现 0 和 1；同时检查 NULL。
SELECT 'is_click' AS field_name, CAST(is_click AS CHAR) AS field_value, COUNT(*) AS row_count
FROM log_standard_0408_0421 GROUP BY is_click
UNION ALL
SELECT 'is_like', CAST(is_like AS CHAR), COUNT(*)
FROM log_standard_0408_0421 GROUP BY is_like
UNION ALL
SELECT 'is_follow', CAST(is_follow AS CHAR), COUNT(*)
FROM log_standard_0408_0421 GROUP BY is_follow
UNION ALL
SELECT 'is_comment', CAST(is_comment AS CHAR), COUNT(*)
FROM log_standard_0408_0421 GROUP BY is_comment
UNION ALL
SELECT 'is_forward', CAST(is_forward AS CHAR), COUNT(*)
FROM log_standard_0408_0421 GROUP BY is_forward
UNION ALL
SELECT 'long_view', CAST(long_view AS CHAR), COUNT(*)
FROM log_standard_0408_0421 GROUP BY long_view
ORDER BY field_name, field_value;

-- 4. 日志用户与用户特征表的关联覆盖情况
SELECT
    COUNT(DISTINCT l.user_id) AS log_users,
    COUNT(DISTINCT u.user_id) AS matched_users,
    COUNT(DISTINCT CASE WHEN u.user_id IS NULL THEN l.user_id END) AS unmatched_users
FROM log_standard_0408_0421 l
LEFT JOIN user_features u
    ON l.user_id = u.user_id;

-- 5. 日志视频与视频基础特征表的关联覆盖情况
SELECT
    COUNT(DISTINCT l.video_id) AS log_videos,
    COUNT(DISTINCT v.video_id) AS matched_videos,
    COUNT(DISTINCT CASE WHEN v.video_id IS NULL THEN l.video_id END) AS unmatched_videos
FROM log_standard_0408_0421 l
LEFT JOIN video_features_basic v
    ON l.video_id = v.video_id;

-- 6. 视频基础特征关键字段空值/占位值检查
-- 先前导入时部分缺失值使用 -1 填充，此处单独统计。
SELECT
    COUNT(*) AS total_videos,
    SUM(video_duration IS NULL) AS null_video_duration,
    SUM(video_duration = -1) AS duration_placeholder_minus1,
    SUM(music_type IS NULL) AS null_music_type,
    SUM(music_type = -1) AS music_type_placeholder_minus1,
    SUM(tag IS NULL) AS null_tag,
    SUM(TRIM(CAST(tag AS CHAR)) IN ('', '-1')) AS tag_empty_or_minus1
FROM video_features_basic;

-- 7. 视频标签字段格式抽样
-- 用于人工确认 tag 是否为逗号分隔的数字 ID；不修改数据。
SELECT video_id, tag
FROM video_features_basic
WHERE tag IS NOT NULL
ORDER BY video_id
LIMIT 20;

-- 8. 检查视频元数据 video_id 是否重复
SELECT
    COUNT(*) AS rows_total,
    COUNT(DISTINCT video_id) AS distinct_video_ids,
    COUNT(*) - COUNT(DISTINCT video_id) AS duplicate_id_excess
FROM video_features_basic;

-- 9. 检查视频时长、音乐类型、作者字段的取值范围与缺失情况
SELECT
    MIN(video_duration) AS min_duration,
    MAX(video_duration) AS max_duration,
    COUNT(DISTINCT music_type) AS distinct_music_types,
    COUNT(DISTINCT author_id) AS distinct_authors,
    SUM(author_id IS NULL) AS null_author_id
FROM video_features_basic;
