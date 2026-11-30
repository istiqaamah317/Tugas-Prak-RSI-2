
import { Router } from 'express';

import { AuditLogController } from '../controllers/auditLogController.ts';
import { authenticate } from '../middlewares/authenticate.ts';
import { authorize } from '../middlewares/authorize.ts';
import { validate } from '../middlewares/validate.ts';

import {
  auditLogIdParams,
  listAuditLogsQuery,
} from '../dtos/auditLogDto.ts';

const auditLogRouter = Router();
const auditLogController = new AuditLogController();

// GET /api/v1/audit-logs
auditLogRouter.get(
  '/',
  authenticate,
  authorize('admin'),
  validate({ query: listAuditLogsQuery }),
  (req, res) => {
    // #swagger.security = [{ "bearerAuth": [] }]
    // #swagger.responses[200] = { description: 'Daftar audit log' }
    // #swagger.responses[400] = { description: 'Parameter query tidak valid' }
    // #swagger.responses[401] = { description: 'Token tidak ditemukan atau tidak valid' }
    // #swagger.responses[403] = { description: 'Akses hanya untuk admin' }

    /*
      #swagger.parameters['page'] = {
        in: 'query',
        description: 'Nomor halaman (minimal 1)',
        type: 'integer',
        default: 1
      }

      #swagger.parameters['pageSize'] = {
        in: 'query',
        description: 'Jumlah data per halaman (1-100)',
        type: 'integer',
        default: 20
      }

      #swagger.parameters['action'] = {
        in: 'query',
        description: 'Filter berdasarkan action, maksimal 50 karakter',
        type: 'string'
      }

      #swagger.parameters['targetTable'] = {
        in: 'query',
        description: 'Filter berdasarkan tabel, maksimal 50 karakter',
        type: 'string'
      }

      #swagger.parameters['targetId'] = {
        in: 'query',
        description: 'Filter berdasarkan ID target, bilangan bulat positif',
        type: 'integer'
      }

      #swagger.parameters['userId'] = {
        in: 'query',
        description: 'Filter berdasarkan ID pengguna, bilangan bulat positif',
        type: 'integer'
      }

      #swagger.parameters['from'] = {
        in: 'query',
        description: 'Tanggal awal YYYY-MM-DD',
        type: 'string',
        format: 'date'
      }

      #swagger.parameters['to'] = {
        in: 'query',
        description: 'Tanggal akhir YYYY-MM-DD',
        type: 'string',
        format: 'date'
      }
    */

    return auditLogController.getLogs(req, res);
  }
);

// GET /api/v1/audit-logs/:id
auditLogRouter.get(
  '/:id',
  authenticate,
  authorize('admin'),
  validate({ params: auditLogIdParams }),
  (req, res) => {
    // #swagger.security = [{ "bearerAuth": [] }]
    // #swagger.responses[200] = { description: 'Detail audit log' }
    // #swagger.responses[400] = { description: 'ID tidak valid' }
    // #swagger.responses[401] = { description: 'Token tidak ditemukan atau tidak valid' }
    // #swagger.responses[403] = { description: 'Akses hanya untuk admin' }
    // #swagger.responses[404] = { description: 'Catatan audit tidak ditemukan' }

    return auditLogController.getLogById(req, res);
  }
);

export { auditLogRouter };
