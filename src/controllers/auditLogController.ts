
import type { Request, Response } from 'express';
import { AuditLogService } from '../services/auditLogService.ts';
import type {
  ListAuditLogsQuery,
  AuditLogIdParams,
} from '../dtos/auditLogDto.ts';

export class AuditLogController {
  constructor(
    private auditLogService: AuditLogService = new AuditLogService()
  ) {}

  private handleError(res: Response, error: unknown): Response {
    console.error('AuditLogController error:', error);

    return res.status(500).json({
      status: 'error',
      message: 'Terjadi kesalahan pada server',
    });
  }

  // GET /api/v1/audit-logs
  getLogs = async (_req: Request, res: Response): Promise<Response> => {
    try {
      const filters = res.locals.valid.query as ListAuditLogsQuery;

      const data = await this.auditLogService.getAllLogs(filters);

      return res.status(200).json({
        status: 'success',
        data,
      });
    } catch (error) {
      return this.handleError(res, error);
    }
  };

  // GET /api/v1/audit-logs/:id
  getLogById = async (_req: Request, res: Response): Promise<Response> => {
    try {
      const { id } = res.locals.valid.params as AuditLogIdParams;

      const log = await this.auditLogService.getLogById(id);

      if (!log) {
        return res.status(404).json({
          status: 'fail',
          message: 'Catatan audit tidak ditemukan',
        });
      }

      return res.status(200).json({
        status: 'success',
        data: log,
      });
    } catch (error) {
      return this.handleError(res, error);
    }
  };
}
