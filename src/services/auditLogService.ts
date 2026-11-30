
import {
  AuditLogRepository,
  type AuditLogFilters,
} from '../repositories/auditLogRepository.ts';

import type {
  AuditLogMetadata,
  AuditLogResponseDto,
} from '../dtos/auditLogDto.ts';

export class AuditLogService {
  constructor(
    private auditLogRepository: AuditLogRepository = new AuditLogRepository()
  ) {}

  // Mengubah metadata JSON dari database menjadi objek.
  private parseMetadata(value: string | null): AuditLogMetadata | null {
    if (!value) return null;

    try {
      const parsed: unknown = JSON.parse(value);

      if (
        parsed === null ||
        typeof parsed !== 'object' ||
        Array.isArray(parsed)
      ) {
        return null;
      }

      return parsed as AuditLogMetadata;
    } catch {
      return null;
    }
  }

  // Mengubah hasil query repository menjadi response DTO.
  private toDto(row: any): AuditLogResponseDto {
    return {
      id: row.id,
      userId: row.userId,
      userName: row.userName ?? null,
      userEmail: row.userEmail ?? null,
      action: row.action,
      targetTable: row.targetTable,
      targetId: row.targetId,
      metadata: this.parseMetadata(row.metadata),
      createdAt: row.createdAt,
    };
  }

  // Mengambil daftar audit beserta pagination.
  async getAllLogs(
    filters: AuditLogFilters = {
      page: 1,
      pageSize: 20,
    }
  ) {
    const result = await this.auditLogRepository.findPage(filters);

    return {
      items: result.items.map((row) => this.toDto(row)),
      pagination: {
        page: filters.page,
        pageSize: filters.pageSize,
        total: result.total,
        totalPages: Math.ceil(result.total / filters.pageSize),
      },
    };
  }

  // Mengambil satu audit berdasarkan ID.
  async getLogById(id: number): Promise<AuditLogResponseDto | null> {
    const row = await this.auditLogRepository.findById(id);

    if (!row) return null;

    return this.toDto(row);
  }
}
