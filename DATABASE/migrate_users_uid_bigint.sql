-- 将 users.uid 改为 BIGINT AUTO_INCREMENT，与 JPA UserEntity(Long uid) 一致。
-- Hibernate 在 ddl-auto=update 下会生成该 ALTER；有外键引用时须暂时关闭外键检查。
-- 用法：在 MySQL 中执行本文件（Workbench / mysql 客户端 SOURCE 本路径）。

USE hotpot_db;

SET FOREIGN_KEY_CHECKS = 0;
ALTER TABLE users MODIFY COLUMN uid BIGINT NOT NULL AUTO_INCREMENT;
SET FOREIGN_KEY_CHECKS = 1;

-- 若你希望子表 uid 列也显式为 BIGINT（与 init_mysql.sql 新脚本一致），可取消下面注释按需执行：
-- ALTER TABLE login_logs MODIFY COLUMN uid BIGINT;
-- ALTER TABLE user_favorites MODIFY COLUMN uid BIGINT;
-- ALTER TABLE comments MODIFY COLUMN uid BIGINT;
-- ALTER TABLE user_medals MODIFY COLUMN uid BIGINT;
-- ALTER TABLE explore_history MODIFY COLUMN uid BIGINT;
-- ALTER TABLE diy_recipes MODIFY COLUMN uid BIGINT;
