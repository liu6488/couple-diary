-- 监督打卡 · 一次性迁移（对已有数据卷执行）
-- 幂等：可重复执行；只新增表/索引，不动任何既有业务数据。
-- 执行：docker exec -i ourstory-db psql -U ourstory -d ourstory < server/src/db/migrations/001_checkin.sql

CREATE TABLE IF NOT EXISTS check_tasks (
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
CREATE INDEX IF NOT EXISTS idx_check_tasks_couple_executor ON check_tasks(couple_id, executor_id, status);

CREATE TABLE IF NOT EXISTS check_records (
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
CREATE INDEX IF NOT EXISTS idx_check_records_task_date ON check_records(task_id, record_date DESC);

CREATE TABLE IF NOT EXISTS notifications (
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
CREATE INDEX IF NOT EXISTS idx_notifications_to ON notifications(couple_id, to_member_id, created_at DESC);
