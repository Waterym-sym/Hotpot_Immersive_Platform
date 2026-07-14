# Tasks
 
- [ ] Task 1: 定义玩法数据模型与事件采集
  - [ ] SubTask 1.1: 定义用户行为事件（图谱访问、百科访问、扩展、路径、答题、保存配方、分享报告）
  - [ ] SubTask 1.2: 定义用户进度数据（EXP、等级、勋章进度、连续答题天数）
  - [ ] SubTask 1.3: 定义玩法实体数据（配方、问答题目、问答记录、探索报告、收藏、历史记录）
 
- [ ] Task 2: 实现底料配方 DIY（前后端闭环）
  - [ ] SubTask 2.1: 实现配方编辑器（配比归一化、即时评分、口感描述）
  - [ ] SubTask 2.2: 实现配方保存/删除/列表接口与存储
  - [ ] SubTask 2.3: 将保存配方接入 EXP 与勋章进度
 
- [ ] Task 3: 实现模拟涮煮助手（多计时器）
  - [ ] SubTask 3.1: 设计食材时间数据读取（实体字段 best_cook_time_seconds）
  - [ ] SubTask 3.2: 实现多计时器 UI（开始/暂停/重置/结束提示）
  - [ ] SubTask 3.3: 将使用涮煮助手行为接入 EXP（可选：每日一次去重）
 
- [ ] Task 4: 实现火锅知识问答（题目生成 + 玩法页面）
  - [ ] SubTask 4.1: 定义题型与题目数据结构（单选/关系识别，含难度）
  - [ ] SubTask 4.2: 实现从知识图谱生成题目的后端服务（含错误选项生成与去重策略）
  - [ ] SubTask 4.3: 实现每日 10 题玩法与结算页（得分、正确率、错题回顾）
  - [ ] SubTask 4.4: 将答题行为接入 EXP、等级、勋章与连续天数
 
- [ ] Task 5: 实现探索报告生成与分享
  - [ ] SubTask 5.1: 聚合用户行为生成报告数据（节点数、路径数、类型分布、问答成绩、配方摘要）
  - [ ] SubTask 5.2: 实现报告页面与可分享链接（公开访问控制策略按 MVP 处理）
  - [ ] SubTask 5.3: 生成分享卡片图片（服务端渲染或前端导出二选一，后续在实现阶段定）
 
- [ ] Task 6: 实现成长体系（EXP/等级/勋章）
  - [ ] SubTask 6.1: 实现 EXP 规则引擎（按事件加分、按天去重）
  - [ ] SubTask 6.2: 实现等级阈值与等级计算
  - [ ] SubTask 6.3: 实现勋章条件计算与解锁提示
 
- [ ] Task 7: 实现个人中心（数据展示与管理）
  - [ ] SubTask 7.1: 个人中心概览页（等级、EXP、勋章、报告入口）
  - [ ] SubTask 7.2: 收藏管理（列表、筛选、取消收藏、跳转定位）
  - [ ] SubTask 7.3: 探索历史（最近节点、路径记录、百科浏览）
  - [ ] SubTask 7.4: 我的玩法（问答记录、我的配方、我的报告）
 
- [ ] Task 8: 验收与回归（按 checklist）
  - [ ] SubTask 8.1: 补齐单元测试/集成测试（题目生成、EXP 去重、报告聚合）
  - [ ] SubTask 8.2: 端到端关键路径验证（DIY→保存→加分、问答→结算→加分、报告→分享）
 
# Task Dependencies
- Task 2 depends on Task 1
- Task 3 depends on Task 1
- Task 4 depends on Task 1
- Task 5 depends on Task 1
- Task 6 depends on Task 1
- Task 7 depends on Task 1, Task 6
- Task 8 depends on Task 2, Task 3, Task 4, Task 5, Task 6, Task 7