import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { one, query, tx } from '../../common/db';
import { Session } from '../../common/auth';

/** 容器时区为 UTC，业务按北京时间记日：+8h 后取 ISO 日期前 10 位。 */
function todayBeijing(): string {
  return new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function normalizeTime(value?: string | null): string | null {
  if (value == null || value === '') return null;
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) {
    throw new BadRequestException('提醒时间格式应为 HH:mm');
  }
  return value;
}

interface TaskRow {
  id: string;
  couple_id: string;
  creator_id: string;
  executor_id: string;
  title: string;
  task_type: 'hook' | 'numeric';
  unit: string | null;
  target_value: string | null;
  remind_time: string | null;
  status: 'active' | 'paused' | 'closed';
}

@Injectable()
export class CheckinService {
  /** 我的面板：默认只看「我是执行人」的任务；scope=created 看「我发起的」。 */
  async list(session: Session, scope: 'assigned' | 'created' = 'assigned') {
    const today = todayBeijing();
    const assignedSql = `SELECT t.*, c.nickname AS creator_name, e.nickname AS executor_name,
                                r.id AS record_id, r.value AS today_value, r.status AS today_status
                         FROM check_tasks t
                         JOIN members c ON c.id = t.creator_id
                         JOIN members e ON e.id = t.executor_id
                         LEFT JOIN check_records r ON r.task_id = t.id AND r.record_date = $2::date
                         WHERE t.couple_id = $1 AND t.executor_id = $3
                         ORDER BY (t.status = 'active') DESC, t.created_at DESC`;
    const createdSql = `SELECT t.*, c.nickname AS creator_name, e.nickname AS executor_name,
                              r.id AS record_id, r.value AS today_value, r.status AS today_status
                       FROM check_tasks t
                       JOIN members c ON c.id = t.creator_id
                       JOIN members e ON e.id = t.executor_id
                       LEFT JOIN check_records r ON r.task_id = t.id AND r.record_date = $2::date
                       WHERE t.couple_id = $1 AND t.creator_id = $3
                       ORDER BY (t.status = 'active') DESC, t.created_at DESC`;
    return query(scope === 'created' ? createdSql : assignedSql, [
      session.coupleId,
      today,
      session.memberId,
    ]);
  }

  /** 创建任务：监督人是当前用户，执行人必须是同一 couple 里的另一半。 */
  async create(
    session: Session,
    b: {
      title?: string;
      taskType?: string;
      executorId?: string;
      unit?: string | null;
      targetValue?: number | string | null;
      remindTime?: string | null;
    },
  ) {
    const title = (b.title || '').trim();
    if (!title) throw new BadRequestException('任务标题不能为空');
    if (b.taskType !== 'hook' && b.taskType !== 'numeric') {
      throw new BadRequestException('任务类型只能是 hook 或 numeric');
    }
    const executor = await one<{ id: string }>(
      'SELECT id FROM members WHERE id=$1 AND couple_id=$2',
      [b.executorId || '', session.coupleId],
    );
    if (!executor) throw new BadRequestException('执行人必须是同一关系空间内的成员');
    if (executor.id === session.memberId) {
      throw new BadRequestException('不能给自己创建监督任务，请指定 TA');
    }

    let target: number | null = null;
    if (b.targetValue !== undefined && b.targetValue !== null && String(b.targetValue).trim() !== '') {
      target = Number(b.targetValue);
      if (!Number.isFinite(target)) throw new BadRequestException('目标值必须是数字');
    }
    const remindTime = normalizeTime(b.remindTime);

    return tx(async (c) => {
      const task = (
        await c.query(
          `INSERT INTO check_tasks(couple_id,creator_id,executor_id,title,task_type,unit,target_value,remind_time)
           VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
          [
            session.coupleId,
            session.memberId,
            executor.id,
            title,
            b.taskType,
            b.unit?.trim() || null,
            target,
            remindTime,
          ],
        )
      ).rows[0] as TaskRow;

      await c.query(
        `INSERT INTO notifications(couple_id,from_member_id,to_member_id,type,task_id,content)
         VALUES($1,$2,$3,'task_created',$4,$5)`,
        [session.coupleId, session.memberId, executor.id, task.id, `TA 给你布置了一个打卡任务：${title}`],
      );
      return task;
    });
  }

  /** 暂停/恢复/关闭：仅创建人可操作。 */
  async updateTask(session: Session, id: string, b: { status?: string }) {
    const task = await one<TaskRow>(
      'SELECT * FROM check_tasks WHERE id=$1 AND couple_id=$2',
      [id, session.coupleId],
    );
    if (!task) throw new NotFoundException('任务不存在');
    if (task.creator_id !== session.memberId) throw new ForbiddenException('只有创建人可以修改任务状态');
    if (!['active', 'paused', 'closed'].includes(b.status || '')) {
      throw new BadRequestException('状态只能是 active / paused / closed');
    }
    await query(
      'UPDATE check_tasks SET status=$1, updated_at=now() WHERE id=$2 AND couple_id=$3',
      [b.status, id, session.coupleId],
    );
    return { ok: true };
  }

  /** 打卡：仅执行人本人；数值型必须填值，hook 型打钩即可；同日重复提交覆盖数值。 */
  async checkin(session: Session, taskId: string, b: { value?: number | string | null }) {
    const task = await one<TaskRow>(
      'SELECT * FROM check_tasks WHERE id=$1 AND couple_id=$2',
      [taskId, session.coupleId],
    );
    if (!task) throw new NotFoundException('任务不存在');
    if (task.executor_id !== session.memberId) throw new ForbiddenException('只有执行人本人可以打卡');
    if (task.status !== 'active') throw new BadRequestException('任务已暂停或关闭');

    let value: number | null = null;
    if (task.task_type === 'numeric') {
      if (b.value === undefined || b.value === null || String(b.value).trim() === '') {
        throw new BadRequestException('数值型任务请填写今天的数值');
      }
      value = Number(b.value);
      if (!Number.isFinite(value)) throw new BadRequestException('数值必须是数字');
    }

    const today = todayBeijing();
    return tx(async (c) => {
      const record = (
        await c.query(
          `INSERT INTO check_records(couple_id,task_id,executor_id,record_date,value)
           VALUES($1,$2,$3,$4::date,$5)
           ON CONFLICT (task_id, record_date)
           DO UPDATE SET value=EXCLUDED.value, updated_at=now()
           RETURNING *`,
          [session.coupleId, taskId, session.memberId, today, value],
        )
      ).rows[0];
      return { ...record, record_date: today };
    });
  }

  /** 打卡记录：同一 couple 双方均可查看，按日期倒序。 */
  async records(session: Session, taskId: string) {
    const task = await one<{ id: string }>(
      'SELECT id FROM check_tasks WHERE id=$1 AND couple_id=$2',
      [taskId, session.coupleId],
    );
    if (!task) throw new NotFoundException('任务不存在');
    return query(
      `SELECT r.id, r.task_id, r.executor_id, r.value, r.status, r.created_at, r.updated_at,
              to_char(r.record_date, 'YYYY-MM-DD') AS record_date,
              m.nickname AS executor_name
       FROM check_records r JOIN members m ON m.id = r.executor_id
       WHERE r.task_id=$1 AND r.couple_id=$2
       ORDER BY r.record_date DESC LIMIT 90`,
      [taskId, session.coupleId],
    );
  }

  /** 督促：仅监督人；执行人今日已打卡时拒绝。生成站内通知（订阅消息留扩展位）。 */
  async remind(session: Session, taskId: string) {
    const task = await one<TaskRow>(
      'SELECT * FROM check_tasks WHERE id=$1 AND couple_id=$2',
      [taskId, session.coupleId],
    );
    if (!task) throw new NotFoundException('任务不存在');
    if (task.creator_id !== session.memberId) throw new ForbiddenException('只有监督人可以督促');
    if (task.status !== 'active') throw new BadRequestException('任务已暂停或关闭');

    const today = todayBeijing();
    const done = await one<{ id: string }>(
      'SELECT id FROM check_records WHERE task_id=$1 AND record_date=$2::date',
      [taskId, today],
    );
    if (done) throw new BadRequestException('TA 今天已打卡，无需督促');

    return tx(async (c) => {
      const notification = (
        await c.query(
          `INSERT INTO notifications(couple_id,from_member_id,to_member_id,type,task_id,content)
           VALUES($1,$2,$3,'remind',$4,$5) RETURNING *`,
          [
            session.coupleId,
            session.memberId,
            task.executor_id,
            task.id,
            `该打卡了：${task.title}，快去完成吧`,
          ],
        )
      ).rows[0];
      return notification;
    });
  }

  async notifications(session: Session) {
    return query(
      `SELECT n.*, m.nickname AS from_name, t.title AS task_title
       FROM notifications n
       LEFT JOIN members m ON m.id = n.from_member_id
       LEFT JOIN check_tasks t ON t.id = n.task_id
       WHERE n.couple_id=$1 AND n.to_member_id=$2
       ORDER BY n.created_at DESC LIMIT 100`,
      [session.coupleId, session.memberId],
    );
  }

  async readNotification(session: Session, id: string) {
    const r = await query(
      `UPDATE notifications SET read_status=true
       WHERE id=$1 AND couple_id=$2 AND to_member_id=$3 RETURNING id`,
      [id, session.coupleId, session.memberId],
    );
    if (!r.length) throw new NotFoundException('消息不存在');
    return { ok: true };
  }
}
