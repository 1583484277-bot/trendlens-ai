-- TrendLens AI
-- 13 作者 ID 缺失与异常值检查
-- 目的：在解释第 09 项作者表现前，确认作者 ID 是否存在 NULL、-1 或 0。
-- 本脚本只做诊断，不删除或修改任何数据。
USE trendlens_ai;

-- 结果 1：全部视频元数据中的作者 ID 分布
SELECT
    CASE
        WHEN author_id IS NULL THEN 'NULL'
        WHEN author_id = -1 THEN '-1'
        WHEN author_id = 0 THEN '0'
        ELSE '其他 ID'
    END AS author_id_status,
    COUNT(*) AS video_count,
    COUNT(DISTINCT video_id) AS distinct_video_count
FROM video_features_basic
GROUP BY
    CASE
        WHEN author_id IS NULL THEN 'NULL'
        WHEN author_id = -1 THEN '-1'
        WHEN author_id = 0 THEN '0'
        ELSE '其他 ID'
    END
ORDER BY video_count DESC;

-- 结果 2：仅统计当前行为日志实际涉及的视频
WITH logged_videos AS (
    SELECT DISTINCT video_id
    FROM log_standard_0408_0421
)
SELECT
    CASE
        WHEN v.author_id IS NULL THEN 'NULL'
        WHEN v.author_id = -1 THEN '-1'
        WHEN v.author_id = 0 THEN '0'
        ELSE '其他 ID'
    END AS author_id_status,
    COUNT(*) AS logged_video_count
FROM logged_videos l
JOIN video_features_basic v
    ON l.video_id = v.video_id
GROUP BY
    CASE
        WHEN v.author_id IS NULL THEN 'NULL'
        WHEN v.author_id = -1 THEN '-1'
        WHEN v.author_id = 0 THEN '0'
        ELSE '其他 ID'
    END
ORDER BY logged_video_count DESC;
