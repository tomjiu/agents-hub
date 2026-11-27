# Skills 内容源

individual 按工程、文档、安全、研究、设计、多媒体、业务、产品分组（2026-11-25 整合轮：厂商车道退役，65 项去标识迁入；许可统一 review-required，部署前仍需逐项审阅）。collections/archive/ 保存与 individual 重复的厂商分发原件（docx/pdf/pptx/xlsx/skill-creator 两源），不再登记。asset-management 是资产管理工作流；skill-search 查本地技能与来源索引（单入口，2026-11-28 吸收原 source-index），repository-skills 审核新增来源。

以 catalog/assets/*.toml 的稳定 ID 引用，不靠目录名区分来源。若未来登记同名 name 的多提供方，视为不同来源资产，不是同一个来源的部署副本；不得在 individual 与 collections 重复复制同一个来源。

当前110个canonical Skill已登记：individual 109、asset-management 1（厂商车道已退役，历史原件归档于 collections/archive，不再登记）。运行node asset-manager/cli.mjs search-assets "索引" --kind skills检索，skills-status检查全部登记/语法/重名；--verbose输出逐文件信息。当前登记无同名 client name 对；同名 name 若再出现，用稳定 ID 选择。

Expert 引用能力，不复制文件。部署视图只是版本化输出，不作为维护源。厂商集合可能依赖原宿主工具和许可，默认不加载。
