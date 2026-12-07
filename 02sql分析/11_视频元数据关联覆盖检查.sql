-- TrendLens AI
-- 11 视频元数据关联覆盖检查（MySQL 8.0）
-- 用途：量化 INNER JOIN 是否会丢弃行为日志，以及视频特征表是否存在重复 video_id。
-- 只读检查，不修改原始数据。

USE trendlens_ai;

-- 1. 日志记录级别：有多少条行为日志能匹配视频基础特征
SELECT
    COUNT(*) AS total_log_records,
    SUM(v.video_id IS NOT NULL) AS matched_log_records,
    SUM(v.video_id IS NULL) AS unmatched_log_records,
    ROUND(100 * SUM(v.video_id IS NOT NULL) / COUNT(*), 2) AS matched_record_pct,
    ROUND(100 * SUM(v.video_id IS NULL) / COUNT(*), 2) AS unmatched_record_pct
FROM log_standard_0408_0421 l
LEFT JOIN video_features_basic v
    ON l.video_id = v.video_id;

-- 2. 视频 ID 级别：有多少个不同视频能匹配
SELECT
    COUNT(DISTINCT l.video_id) AS log_distinct_videos,
    COUNT(DISTINCT CASE WHEN v.video_id IS NOT NULL THEN l.video_id END) AS matched_distinct_videos,
    COUNT(DISTINCT CASE WHEN v.video_id IS NULL THEN l.video_id END) AS unmatched_distinct_videos
FROM log_standard_0408_0421 l
LEFT JOIN video_features_basic v
    ON l.video_id = v.video_id;

-- 3. 检查视频基础特征表是否存在重复 video_id
-- 若 duplicate_video_ids = 0，按 video_id 关联不会因维表重复而放大日志行数。
SELECT
    COUNT(*) AS feature_rows,
    COUNT(DISTINCT video_id) AS distinct_video_ids,
    COUNT(*) - COUNT(DISTINCT video_id) AS duplicate_video_id_excess
FROM video_features_basic;

-- 4. 查看未匹配视频的日志量 Top 20，便于判断是否为系统性缺失
SELECT
    l.video_id,
    COUNT(*) AS log_records
FROM log_standard_0408_0421 l
LEFT JOIN video_features_basic v
    ON l.video_id = v.video_id
WHERE v.video_id IS NULL
GROUP BY l.video_id
ORDER BY log_records DESC
LIMIT 20;

-- 5. 分析各视频类型字段的空值、空字符串和占位符
SELECT
    COALESCE(NULLIF(TRIM(CAST(video_type AS CHAR)), ''), '(空值)') AS video_type_value,
    COUNT(*) AS video_count
FROM video_features_basic
GROUP BY COALESCE(NULLIF(TRIM(CAST(video_type AS CHAR)), ''), '(空值)')
ORDER BY video_count DESC;
