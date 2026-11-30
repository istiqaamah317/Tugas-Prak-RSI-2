
import {
  and,
  count,
  desc,
  eq,
  sql,
} from 'drizzle-orm';

import { getDb } from '../db/index.ts';
import { auditLogs, users } from '../db/schema.ts';

export interface CreateAuditLogInput {
  userId: number;
  action: string;
  targetTable: string;
  targetId: number;
  metadata?: string | null;
}

export interface AuditLogFilters {
  page: number;
  pageSize: number;
  action?: string;
  targetTable?: string;
  targetId?: number;
  userId?: number;
  from?: string;
  to?: string;
}

export class AuditLogRepository {
  // Membentuk kondisi filter untuk query daftar audit.
  private buildWhere(filters: AuditLogFilters) {
    return and(
      filters.action !== undefined
        ? eq(auditLogs.action, filters.action)
        : undefined,

      filters.targetTable !== undefined
        ? eq(auditLogs.targetTable, filters.targetTable)
        : undefined,

      filters.targetId !== undefined
        ? eq(auditLogs.targetId, filters.targetId)
        : undefined,

      filters.userId !== undefined
        ? eq(auditLogs.userId, filters.userId)
        : undefined,

      filters.from !== undefined
        ? sql`${auditLogs.createdAt} >= CAST(${filters.from} AS date)`
        : undefined,

      filters.to !== undefined
        ? sql`${auditLogs.createdAt} < DATEADD(day, 1, CAST(${filters.to} AS date))`
        : undefined,
    );
  }

  // Mengambil daftar audit dengan JOIN USERS dan pagination database.
  async findPage(filters: AuditLogFilters) {
    const db = await getDb();
    const whereClause = this.buildWhere(filters);

    // Menghitung total data berdasarkan filter yang aktif.
    const [countResult] = await db
      .select({
        total: count(),
      })
      .from(auditLogs)
      .where(whereClause);

    const total = countResult?.total ?? 0;

    // Mengambil data sesuai halaman yang diminta.
    const items = await db
      .select({
        id: auditLogs.id,
        userId: auditLogs.userId,
        userName: users.name,
        userEmail: users.email,
        action: auditLogs.action,
        targetTable: auditLogs.targetTable,
        targetId: auditLogs.targetId,
        metadata: auditLogs.metadata,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .leftJoin(users, eq(auditLogs.userId, users.id))
      .where(whereClause)
      .orderBy(desc(auditLogs.createdAt), desc(auditLogs.id))
      .offset((filters.page - 1) * filters.pageSize)
      .fetch(filters.pageSize);

    return {
      items,
      total,
    };
  }

  // Mengambil satu audit berdasarkan ID.
  async findById(id: number) {
    const db = await getDb();

    const rows = await db
      .select({
        id: auditLogs.id,
        userId: auditLogs.userId,
        userName: users.name,
        userEmail: users.email,
        action: auditLogs.action,
        targetTable: auditLogs.targetTable,
        targetId: auditLogs.targetId,
        metadata: auditLogs.metadata,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .leftJoin(users, eq(auditLogs.userId, users.id))
      .where(eq(auditLogs.id, id))
      .orderBy(auditLogs.id)
      .offset(0)
      .fetch(1);

    return rows[0] ?? null;
  }

  // Dipertahankan sementara untuk service lama.
  async findAll() {
    const db = await getDb();
    return db.select().from(auditLogs);
  }

  // INSERT audit tanpa OUTPUT agar kompatibel dengan trigger SQL Server.
  async create(input: CreateAuditLogInput): Promise<void> {
    const db = await getDb();

    await db
      .insert(auditLogs)
      .values({
        userId: input.userId,
        action: input.action,
        targetTable: input.targetTable,
        targetId: input.targetId,
        metadata: input.metadata ?? null,
      });
  }
}
