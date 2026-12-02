import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import { one, query, tx } from '../../common/db';
import { randomCode } from '../../common/crypto';
import { signSession, Session } from '../../common/auth';

@Injectable()
export class AuthService {
  /** 创建关系空间 + 第一位成员（owner） */
  async register(input: { nickname: string; password: string; relationSince?: string }) {
    const inviteCode = randomCode(10);
    return tx(async (c) => {
      const couple = (
        await c.query(
          'INSERT INTO couples(invite_code, relation_since) VALUES($1,$2) RETURNING id, invite_code',
          [inviteCode, input.relationSince || null],
        )
      ).rows[0];
      const hash = await bcrypt.hash(input.password, 10);
      const member = (
        await c.query(
          'INSERT INTO members(couple_id, password_hash, role, nickname) VALUES($1,$2,$3,$4) RETURNING id, nickname',
          [couple.id, hash, 'owner', input.nickname],
        )
      ).rows[0];
      return {
        token: signSession({ memberId: member.id, coupleId: couple.id, role: 'owner' }),
        inviteCode: couple.invite_code,
        member: { id: member.id, nickname: member.nickname, role: 'owner' },
      };
    });
  }

  /** 第二位成员用邀请码加入。强约束：一个关系空间最多两人。 */
  async join(input: { inviteCode: string; nickname: string; password: string }) {
    return tx(async (c) => {
      const couple = (
        await c.query('SELECT id FROM couples WHERE invite_code=$1', [input.inviteCode])
      ).rows[0];
      if (!couple) throw new BadRequestException('邀请码无效');
      const count = (
        await c.query('SELECT count(*)::int AS n FROM members WHERE couple_id=$1', [couple.id])
      ).rows[0].n as number;
      if (count >= 2) throw new BadRequestException('该关系空间已满（仅限双人）');
      const hash = await bcrypt.hash(input.password, 10);
      const member = (
        await c.query(
          'INSERT INTO members(couple_id, password_hash, role, nickname) VALUES($1,$2,$3,$4) RETURNING id, nickname',
          [couple.id, hash, 'partner', input.nickname],
        )
      ).rows[0];
      return {
        token: signSession({ memberId: member.id, coupleId: couple.id, role: 'partner' }),
        member: { id: member.id, nickname: member.nickname, role: 'partner' },
      };
    });
  }

  /**
   * 邀请链接落地页用的公开信息。
   * 只暴露邀请人昵称与人数，不返回任何日记/私密字段；持有邀请码即视为被邀请者。
   */
  async inviteInfo(inviteCode: string) {
    const couple = await one<{
      invite_code: string;
      relation_since: Date | string | null;
      member_count: number;
      from_nickname: string | null;
    }>(
      `SELECT c.invite_code, c.relation_since,
              (SELECT count(*)::int FROM members m WHERE m.couple_id = c.id) AS member_count,
              (SELECT m.nickname FROM members m WHERE m.couple_id = c.id ORDER BY m.created_at LIMIT 1) AS from_nickname
       FROM couples c WHERE c.invite_code = $1`,
      [inviteCode],
    );
    if (!couple) throw new BadRequestException('邀请码无效');
    const since = couple.relation_since
      ? new Date(couple.relation_since).toISOString().slice(0, 10)
      : null;
    return {
      inviteCode: couple.invite_code,
      from: couple.from_nickname || 'TA',
      relationSince: since,
      memberCount: couple.member_count,
      full: couple.member_count >= 2,
    };
  }

  async login(input: { nickname: string; password: string }) {
    const m = await one<{ id: string; couple_id: string; role: string; password_hash: string; nickname: string }>(
      'SELECT id, couple_id, role, password_hash, nickname FROM members WHERE nickname=$1 LIMIT 1',
      [input.nickname],
    );
    if (!m || !(await bcrypt.compare(input.password, m.password_hash))) {
      throw new UnauthorizedException('昵称或密码错误');
    }
    return {
      token: signSession({ memberId: m.id, coupleId: m.couple_id, role: m.role as Session['role'] }),
      member: { id: m.id, nickname: m.nickname, role: m.role },
    };
  }
}
