-- 成都火锅文化数字展示与体验平台
-- MySQL 数据库初始化脚本 (用户、百科、成长体系、知识图谱关联)

-- 0. 创建数据库
CREATE DATABASE IF NOT EXISTS hotpot_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE hotpot_db;

-- 1. 用户系统与权限管理
CREATE TABLE IF NOT EXISTS users (
    uid BIGINT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    nickname VARCHAR(100),
    avatar_url TEXT,
    phone_number VARCHAR(20) UNIQUE,
    password_hash TEXT NOT NULL,
    role VARCHAR(20) DEFAULT 'USER', -- ADMIN, USER, EDITOR
    status VARCHAR(20) DEFAULT 'ACTIVE', -- ACTIVE, BANNED
    level INTEGER DEFAULT 1,
    exp INTEGER DEFAULT 0,
    last_login_time DATETIME,
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 登录日志记录
CREATE TABLE IF NOT EXISTS login_logs (
    log_id INT AUTO_INCREMENT PRIMARY KEY,
    uid BIGINT,
    login_ip VARCHAR(45),
    user_agent TEXT,
    login_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (uid) REFERENCES users(uid)
) ENGINE=InnoDB;

-- 2. 百科内容与知识图谱实体映射
CREATE TABLE IF NOT EXISTS encyclopedia_content (
    eid INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    type VARCHAR(50), -- FOOD, TECHNIQUE, RESTAURANT, FIGURE, LOCATION
    summary TEXT,
    content_md TEXT, -- Markdown 格式正文
    cover_image TEXT,
    views INTEGER DEFAULT 0,
    likes INTEGER DEFAULT 0,
    neo4j_node_id BIGINT UNIQUE, -- 关联 Neo4j 中的节点 ID
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 3. 互动与社交系统
-- 用户收藏夹 (支持收藏百科文章/知识图谱节点)
CREATE TABLE IF NOT EXISTS user_favorites (
    fid INT AUTO_INCREMENT PRIMARY KEY,
    uid BIGINT,
    target_type VARCHAR(20), -- 'ARTICLE', 'NODE'
    target_id BIGINT, -- 对应 eid 或 neo4j_node_id
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(uid, target_type, target_id),
    FOREIGN KEY (uid) REFERENCES users(uid)
) ENGINE=InnoDB;

-- 评论系统
CREATE TABLE IF NOT EXISTS comments (
    cid INT AUTO_INCREMENT PRIMARY KEY,
    uid BIGINT,
    eid INTEGER,
    content TEXT NOT NULL,
    parent_id INTEGER, -- 支持二级回复
    is_deleted BOOLEAN DEFAULT FALSE,
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (uid) REFERENCES users(uid),
    FOREIGN KEY (eid) REFERENCES encyclopedia_content(eid),
    FOREIGN KEY (parent_id) REFERENCES comments(cid)
) ENGINE=InnoDB;

-- 4. 游戏化与成长体系
-- 勋章定义
CREATE TABLE IF NOT EXISTS medals (
    mid INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    icon_url TEXT,
    requirement_type VARCHAR(50), -- e.g., 'EXPLORE_NODES', 'READ_ARTICLES', 'DIY_RECIPES'
    requirement_value INTEGER,
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 用户勋章关联
CREATE TABLE IF NOT EXISTS user_medals (
    uid BIGINT,
    mid INTEGER,
    unlock_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (uid, mid),
    FOREIGN KEY (uid) REFERENCES users(uid),
    FOREIGN KEY (mid) REFERENCES medals(mid)
) ENGINE=InnoDB;

-- 探索历史记录 (与 Neo4j 联动)
CREATE TABLE IF NOT EXISTS explore_history (
    hid INT AUTO_INCREMENT PRIMARY KEY,
    uid BIGINT,
    node_id BIGINT NOT NULL, -- 对应 Neo4j 中的节点 ID
    node_label VARCHAR(100),
    explore_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (uid) REFERENCES users(uid)
) ENGINE=InnoDB;

-- 5. DIY 互动实验室
-- DIY 配方保存
CREATE TABLE IF NOT EXISTS diy_recipes (
    rid INT AUTO_INCREMENT PRIMARY KEY,
    uid BIGINT,
    recipe_name VARCHAR(100),
    chili_ratio FLOAT, -- 辣椒比例
    pepper_ratio FLOAT, -- 花椒比例
    oil_ratio FLOAT, -- 牛油比例
    spices_ratio FLOAT, -- 香料比例
    spiciness_level INTEGER, -- 计算出的辣度 (1-10)
    is_public BOOLEAN DEFAULT TRUE,
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (uid) REFERENCES users(uid)
) ENGINE=InnoDB;

-- 6. 媒体资源库 (统一管理)
CREATE TABLE IF NOT EXISTS media_assets (
    aid INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(200),
    file_url TEXT NOT NULL,
    file_type VARCHAR(20), -- IMAGE, VIDEO, AUDIO
    entity_type VARCHAR(50), -- 关联的实体类型
    entity_id BIGINT, -- 关联的实体 ID
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- --- 初始种子数据 ---

-- 初始勋章
INSERT INTO medals (name, description, requirement_type, requirement_value) VALUES 
('火锅初学者', '开启你的火锅文化探索之旅', 'EXPLORE_NODES', 1),
('毛肚达人', '探索了关于毛肚的所有核心知识', 'EXPLORE_NODES', 5),
('百科书生', '累计阅读百科文章超过10篇', 'READ_ARTICLES', 10),
('炼丹师', '保存了 3 个自定义火锅配方', 'DIY_RECIPES', 3);

-- 示例百科条目 (占位)
INSERT INTO encyclopedia_content (title, type, summary, content_md, neo4j_node_id) VALUES 
('毛肚', 'FOOD', '成都火锅必点之首，以口感脆嫩爽口著称。', '# 毛肚的文化与起源...', 1024);
