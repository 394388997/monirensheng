# L2 · 领域术语映射

> 触发：用户用中文游戏术语且模块不明确时。先查此表 → 确定 Scope/Domain。

---

## 职业/工作

| 用户说 | 代码含义 | 关键文件 | L2 |
|--------|---------|---------|-----|
| 晋升/升职/职级提升/往上爬 | career promotion | `career_registry.py`, PROMOTION pool | tags |
| 换工作/转行/跳槽 | career change | `career_registry.py`, career_events JSON | tags |
| 职业阶段/职称(初级/中级/高级) | career stage (junior/mid/senior) | `careers/*.json` stages | tags |
| 职业分/星级 | career_points | `GameState.career_points` | engine |
| 已达巅峰/升到头了 | terminal career level | `career_registry.py` is_terminal | tags |
| 23个职业列表 | 23 career definitions | `careers/*.json` | tags |

## 高考/学历/教育

| 用户说 | 代码含义 | 关键文件 | L2 |
|--------|---------|---------|-----|
| 高考/考试/出分 | gaokao settlement | `gaokao.py` settle_gaokao() | gaokao |
| 志愿/填报/选专业 | major application | `gaokao.py` apply_major(), MAJORS | gaokao |
| 估分/预测/能上什么学校 | gaokao prediction | `gaokao.py` predict_gaokao_tier() | gaokao |
| 985/211/一本/二本/专科 | school tiers | MAJORS dict key | gaokao |
| 滑档/掉档 | admission downgrade | settle_gaokao() 降级逻辑 | gaokao |
| 学历/上大学/就读 | education level | `GameState.education` | gaokao |
| 双轨/职业线/生活线 | dual-track careerLine/lifeLine | `progression_engine.py`, CareerPanel | tags |
| 毕业/升学/就业/继续深造 | graduation choice | GraduationModal, graduate events | gaokao |
| 专升本/本硕连读/辍学 | education path actions | CareerPanel buttons | gaokao |

## 事件/剧情/叙事

| 用户说 | 代码含义 | 关键文件 | L2 |
|--------|---------|---------|-----|
| 事件/剧情/发生的事情 | game event | `event_system.py` `scheduler.py` | events |
| 事件池/事件分类 | event pool | `INTENT_POOL_MAP` in `scheduler.py` | events |
| 事件条件/触发条件/前置要求 | trigger conditions | `TriggerCondition` (age_range, tag_required…) | events |
| 一次性事件/只能触发一次 | trigger_once | `EventDefinition.trigger_once` | events |
| 旁白/叙事/剧情文字/故事文本 | AI narration | `ai_narration.py` NarrationBubble | engine |
| 黑天鹅/天有不测风云 | black swan events | `black_swans/black_swan_events.json` | events |
| 红线事件/危机事件/紧急事件 | redline events | `scheduler.py` RedlineScanner | events |
| 平淡的一天/无事发生 | fallback event | `scheduler.py` fallback | events |

## 属性/数值/六维

| 用户说 | 代码含义 | 关键文件 | L2 |
|--------|---------|---------|-----|
| 属性/数值/六维/状态/面板 | SVector (6-dim) | `data_models.py` SVector | engine |
| 财富/社会/时间/情感/认同/智商 | W/S_val/T/E/I/IQ | DIM_KEYS, DIM_NAMES | engine |
| 属性值 0-100 | clamp to [0,100] | `clamp_value()` in `math_utils.py` | engine |
| 智商是固定的/天赋 | IQ static, crit only | IQ — no growth | engine |
| 暴击/双倍/四倍/八倍 | crit system | CritTier (MINOR 2x/MAJOR 4x/PERFECT 8x) | engine |
| 暴击概率/潜力 | crit rate/potential | `calculate_crit_base_rate()` `calculate_crit_preview()` | engine |
| 幸运/好运/霉运/掷骰 | luck/dice roll | `LayeredRandom`, luck_bonus | engine |

## 家庭/社交

| 用户说 | 代码含义 | 关键文件 | L2 |
|--------|---------|---------|-----|
| 家庭/家人/父母/子女/结婚 | family system | `family_registry.py` `family_events.json` | tags |
| 父母衰老/干预/过世 | parent aging/intervention | `family_paths/parents.json` | tags |
| 子女成长/上学/成年 | child growth | `family_paths/child.json` | tags |
| 买房/购房/住房/租房 | housing path | `social_registry.py` `housing.json` | tags |
| 买车/购车/车辆 | vehicle path | `social_registry.py` `vehicle.json` | tags |
| 资产/房产链/车链 | property chains | `property_chains/` | tags |
| 社交/朋友/人际关系 | social system | `social_registry.py`, social events | tags |

## 标签/身份/状态

| 用户说 | 代码含义 | 关键文件 | L2 |
|--------|---------|---------|-----|
| 标签/tag/身份/状态标记 | game tags | `tag_manager.py` | tags |
| 标签加成/被动效果/修饰符 | tag modifiers | `tag_modifier.py` ModifierSnapshot | tags |
| 标签过期/消失 | tag lifecycle | `tag_manager.py` | tags |
| 标签冲突/同前缀替换 | prefix-based conflict | `tag_manager.py` | tags |
| 精疲力竭/充满灵感/幸运 | status tags | `status:burnout` `status:inspired` `status:lucky` | tags |

## 游戏流程/交互

| 用户说 | 代码含义 | 关键文件 | L2 |
|--------|---------|---------|-----|
| 过日子/下一步/推进/继续 | main loop step | `scheduler.py` 5-stage pipeline | events |
| 推演/预览/看成功率/算一下 | foresee | `srv_engine.py` calculate_foresee() | engine |
| 结算/执行/确定/确认 | settle | `srv_engine.py` SRV 10-step | engine |
| 投入度/努力程度/滑块 | effort/invest | `effort` (0.1~1.0), s_requirements | engine |
| 意图/选择方向/人生重心 | intent | Intent enum (CAREER/FAMILY/SELF/RANDOM/PROMOTION) | engine |
| 搏杀场 | CAREER → career_high_pressure, investment, self_improvement | scheduler.py INTENT_POOL_MAP | events |
| 避风港 | FAMILY → family_interaction, friends | scheduler.py INTENT_POOL_MAP | events |
| 自留地 | SELF → leisure, self_improvement, social_random | scheduler.py INTENT_POOL_MAP | events |
| 随波流 | RANDOM → social_random | scheduler.py INTENT_POOL_MAP | events |
| 创建角色/新建游戏/开始 | new game | `game_factory.py` POST /game/new | engine |
| 存档/保存/读档/加载 | save/load | `SaveManager` /game/save /game/load | engine |
| 回忆/人生回顾/经历/日志 | replay | `routers/replay.py` Replay page | frontend |
| 结局/结局总结/人生结局 | ending | Ending page, LifeSummaryRequest | frontend |
| 重走人生/再来一次 | restart | Replay → Home flow | frontend |
| 角色名/名字 | character name | `character_name` CreateGameRequest | engine |
| 出身/家底/背景 | family background | `background`, PRESETS in constants.ts | frontend |

## 前端/界面

| 用户说 | 代码含义 | 关键文件 | L2 |
|--------|---------|---------|-----|
| 小程序/微信小程序 | miniapp | `miniapp/` | frontend |
| Web/网页/浏览器/PC端 | React web | `web/` | frontend |
| 启动页 | Splash | `Splash.tsx` `splash/` | frontend |
| 属性面板/雷达图 | StatPanel | StatPanel component | frontend |
| 事件卡片 | EventCard | EventCard component | frontend |
| 推演弹窗/预览弹窗 | ForeseeModal | ForeseeModal component | frontend |
| 加载遮罩/loading | LoadingOverlay | LoadingOverlay component | frontend |
| 提示/toast | Toast | Toast component | frontend |
| 弹窗/modal | Modal | Modal component | frontend |
| 旁白气泡 | NarrationBubble | NarrationBubble component | frontend |
| 职业面板 | CareerPanel | CareerPanel (Web only) | frontend |
| 毕业弹窗 | GraduationModal | GraduationModal (Web only) | frontend |
| 资产操作弹窗 | PropertyActionModal | PropertyActionModal (Web only) | frontend |

---

## 高频歧义词

| 用户说 | 游戏含义 | ❌ 勿理解为 | ✅ 代码 |
|--------|---------|-----------|--------|
| "推进"/"过日子" | 主循环走一步 | 项目进度 | `scheduler.py` step |
| "推演" | 预览成功率 | 推导逻辑 | `calculate_foresee()` |
| "结算" | 事件结果结算 | 财务结算 | `SRVEngine` settlement |
| "投入度" | 努力程度 | 投资金额 | `effort` (0.1~1.0) |
| "红线" | 属性触底危机 | 禁止事项 | `RedlineScanner` |
| "标签" | 角色 tag | HTML 标签 | `tag_manager.py` |
| "维度" | 六维属性 | 数组维度 | `SVector` (W/S_val/T/E/I/IQ) |
| "暴击" | 结算翻倍 | 打击 | `CritTier` (2x/4x/8x) |
| "路径" | 人生发展路径 | 文件路径 | career/family/social path chains |
| "注册表" | 数据注册中心 | Windows 注册表 | `*_registry.py` |

---

## API → 引擎函数

| 端点 | 作用 | 引擎函数 | L2 |
|------|------|---------|-----|
| `POST /game/new` | 创建游戏 | `GameFactory.create()` | engine |
| `GET /game/state` | 获取状态 | `SaveManager.load()` | engine |
| `POST /game/intent` | 选择意图 | → GameState.intent | engine |
| `POST /game/schedule` | 推进回合 | `Scheduler.run_pipeline()` (5-stage) | events |
| `POST /game/foresee` | 预览成功率 | `calculate_foresee()` | engine |
| `POST /game/execute` | 执行结算 | `SRVEngine.settle()` (10-step) | engine |
| `POST /game/save` | 存档 | `SaveManager.save()` | engine |
| `POST /game/load` | 读档 | `SaveManager.load()` | engine |
| `POST /game/gaokao_foresee` | 高考预测 | `predict_gaokao_tier()` | gaokao |
| `POST /game/gaokao_execute` | 高考结算 | `settle_gaokao()` | gaokao |
| `GET /replay/log` | 事件日志 | → GameState.event_history | frontend |
| `GET /replay/ending` | 结局总结 | → AI narration | frontend |

---

## 枚举中英对照

### Intent
| 代码 | 中文 |
|------|------|
| `CAREER` | 💼搏杀场 |
| `FAMILY` | 🏠避风港 |
| `SELF` | 🌌自留地 |
| `RANDOM` | 🎲随波流 |
| `PROMOTION` | 📈晋升积累 |

### GamePhase
| 代码 | 中文 |
|------|------|
| `INIT` | 角色创建 |
| `GAOKAO` | 高考 |
| `UNIVERSITY` | 大学 |
| `MAIN_LOOP` | 主循环 |
| `GAME_OVER` | 结束 |

### LifeStage
| 代码 | 中文 |
|------|------|
| `GAOKAO_PREP` | 高考备考 |
| `UNIVERSITY` | 大学 |
| `EARLY_CAREER` | 职场初期 |
| `MID_CAREER` | 职场中期 |
| `LATE_CAREER` | 职场后期 |
| `RETIREMENT` | 退休 |

### CritTier
| 代码 | 中文 | 倍率 |
|------|------|------|
| `NONE` | 无暴击 | 1x |
| `MINOR` | 小暴击 | 2x |
| `MAJOR` | 大暴击 | 4x |
| `PERFECT` | 完美暴击 | 8x |

### DIM_KEYS
| 代码 | 中文 | 说明 |
|------|------|------|
| `W` | 财富 | Wealth |
| `S_val` | 社会 | Social Value |
| `T` | 时间 | Time |
| `E` | 情感 | Emotion |
| `I` | 认同 | Identity |
| `IQ` | 智商 | Intelligence (静态) |
