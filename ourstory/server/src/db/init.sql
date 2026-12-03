-- 二人世界 · 数据库初始化
-- 隐私设计：所有业务表都带 couple_id，查询必须按当前用户的关系空间过滤（见各 service）。
-- L3 敏感字段（过敏源/忌口/愿望单细节）以加密后的密文存储，见 profiles.service.ts。

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 关系空间（一对情侣 = 一个 couple）
CREATE TABLE couples (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invite_code   TEXT NOT NULL UNIQUE,
  relation_since DATE,
  first_met_date DATE,
  long_distance  BOOLEAN NOT NULL DEFAULT false,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 成员（双人）
CREATE TABLE members (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id     UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('owner','partner')),
  nickname      TEXT NOT NULL,
  call_name     TEXT,                 -- 对方称呼 / 亲密称呼
  birthday      DATE,
  constellation TEXT,
  height_cm     NUMERIC(5,1),
  weight_kg     NUMERIC(5,1),
  size_info     TEXT,
  preferences   JSONB NOT NULL DEFAULT '{}'::jsonb,  -- L2 偏好清单
  sensitive_enc BYTEA,                 -- L3 加密 blob（过敏源/忌口/愿望单）
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_members_couple ON members(couple_id);

-- 纪念日
CREATE TABLE anniversaries (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id    UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  title        TEXT NOT NULL,
  date         DATE NOT NULL,
  repeat_yearly BOOLEAN NOT NULL DEFAULT true,
  remind_days  INT NOT NULL DEFAULT 7,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_anniv_couple ON anniversaries(couple_id);

-- 共同清单
CREATE TABLE bucket_list (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id  UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  title      TEXT NOT NULL,
  done       BOOLEAN NOT NULL DEFAULT false,
  done_at    TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 日记
CREATE TABLE diary_entries (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id   UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  author_id   UUID NOT NULL REFERENCES members(id),
  title       TEXT,
  content     TEXT NOT NULL DEFAULT '',
  mood        TEXT,
  location    TEXT,
  happened_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_diary_couple_time ON diary_entries(couple_id, happened_at DESC);

-- 素材（MinIO 中的对象引用）
CREATE TABLE media_assets (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id   UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  entry_id    UUID REFERENCES diary_entries(id) ON DELETE SET NULL,
  kind        TEXT NOT NULL CHECK (kind IN ('image','video')),
  object_key  TEXT NOT NULL,
  mime        TEXT,
  size_bytes  BIGINT NOT NULL DEFAULT 0,
  source      TEXT NOT NULL DEFAULT 'upload' CHECK (source IN ('upload','ai_crop')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_media_entry ON media_assets(entry_id);

-- 回忆录
CREATE TABLE memories (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id    UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  title        TEXT NOT NULL,
  period_start DATE,
  period_end   DATE,
  content_md   TEXT NOT NULL DEFAULT '',
  model        TEXT,
  tokens_in    INT NOT NULL DEFAULT 0,
  tokens_out   INT NOT NULL DEFAULT 0,
  cost_cny     NUMERIC(12,4) NOT NULL DEFAULT 0,
  status       TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','saved')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- AI 用量账本（按量计费对账 + 月度额度）
CREATE TABLE ai_usage (
  id           BIGSERIAL PRIMARY KEY,
  couple_id    UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  user_id      UUID REFERENCES members(id),
  kind         TEXT NOT NULL CHECK (kind IN ('memoir','vision_crop_suggest')),
  model        TEXT NOT NULL,
  tokens_in    INT NOT NULL DEFAULT 0,
  tokens_out   INT NOT NULL DEFAULT 0,
  cache_hit_in INT NOT NULL DEFAULT 0,
  cost_cny     NUMERIC(12,4) NOT NULL DEFAULT 0,
  peak         BOOLEAN NOT NULL DEFAULT false,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_usage_couple_month ON ai_usage(couple_id, created_at DESC);

-- 审计（只记动作，绝不记录正文/素材）
CREATE TABLE audit_logs (
  id         BIGSERIAL PRIMARY KEY,
  couple_id  UUID,
  user_id    UUID,
  action     TEXT NOT NULL,
  target_id  TEXT,
  ip         TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============ 监督打卡（复用 couples 作为二人池子，members 作为用户） ============
-- 任务由一方创建并指定另一方执行：creator_id=监督人，executor_id=执行人。
-- 与所有业务表一致，严格按 couple_id 隔离（见 checkin.service.ts）。
CREATE TABLE check_tasks (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id     UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  creator_id    UUID NOT NULL REFERENCES members(id),
  executor_id   UUID NOT NULL REFERENCES members(id),
  title         TEXT NOT NULL,
  task_type     TEXT NOT NULL CHECK (task_type IN ('hook','numeric')),
  unit          TEXT,
  target_value  NUMERIC(10,2),
  remind_time   TIME,
  status        TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','paused','closed')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_check_tasks_couple_executor ON check_tasks(couple_id, executor_id, status);

-- 每日打卡记录：一个任务一天一条，重复打卡覆盖数值（不删除历史之外的数据）
CREATE TABLE check_records (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id    UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  task_id      UUID NOT NULL REFERENCES check_tasks(id) ON DELETE CASCADE,
  executor_id  UUID NOT NULL REFERENCES members(id),
  record_date  DATE NOT NULL,
  value        NUMERIC(10,2),
  status       TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('completed')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (task_id, record_date)
);
CREATE INDEX idx_check_records_task_date ON check_records(task_id, record_date DESC);

-- 站内通知：督促 / 新任务 / 邀请（邀请走现有邀请码流程，此处仅保留类型扩展位）
CREATE TABLE notifications (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id      UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  from_member_id UUID REFERENCES members(id),
  to_member_id   UUID NOT NULL REFERENCES members(id),
  type           TEXT NOT NULL CHECK (type IN ('remind','task_created','invite')),
  task_id        UUID REFERENCES check_tasks(id) ON DELETE SET NULL,
  content        TEXT NOT NULL,
  read_status    BOOLEAN NOT NULL DEFAULT false,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_notifications_to ON notifications(couple_id, to_member_id, created_at DESC);
