
import { z } from 'zod';

export interface AuditLogMetadata {
  role?: string;
  ip_address?: string;
  user_agent?: string;
  result?: string;
  [key: string]: unknown;
}

export interface AuditLogResponseDto {
  id: number;
  userId: number;
  userName: string | null;
  userEmail: string | null;
  action: string;
  targetTable: string;
  targetId: number;
  metadata: AuditLogMetadata | null;
  createdAt: Date | null;
}

// Validasi ID untuk endpoint detail audit.
export const auditLogIdParams = z.object({
  id: z.coerce
    .number({ error: 'id harus berupa angka' })
    .int('id harus bilangan bulat')
    .positive('id harus lebih dari 0'),
});

// Memastikan tanggal benar-benar ada di kalender.
const isValidCalendarDate = (value: string): boolean => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (year < 1 || month < 1 || month > 12 || day < 1) {
    return false;
  }

  const isLeapYear =
    year % 400 === 0 || (year % 4 === 0 && year % 100 !== 0);

  const daysPerMonth = [
    31,
    isLeapYear ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];

  return day <= daysPerMonth[month - 1];
};

const calendarDate = z.string().refine(
  isValidCalendarDate,
  'harus berupa tanggal kalender valid dengan format YYYY-MM-DD'
);

// Validasi seluruh parameter GET audit log.
export const listAuditLogsQuery = z
  .object({
    page: z.coerce
      .number({ error: 'page harus berupa angka' })
      .int('page harus bilangan bulat')
      .min(1, 'page minimal 1')
      .default(1),

    pageSize: z.coerce
      .number({ error: 'pageSize harus berupa angka' })
      .int('pageSize harus bilangan bulat')
      .min(1, 'pageSize minimal 1')
      .max(100, 'pageSize maksimal 100')
      .default(20),

    action: z
      .string()
      .max(50, 'action maksimal 50 karakter')
      .optional(),

    targetTable: z
      .string()
      .max(50, 'targetTable maksimal 50 karakter')
      .optional(),

    targetId: z.coerce
      .number({ error: 'targetId harus berupa angka' })
      .int('targetId harus bilangan bulat')
      .positive('targetId harus lebih dari 0')
      .optional(),

    userId: z.coerce
      .number({ error: 'userId harus berupa angka' })
      .int('userId harus bilangan bulat')
      .positive('userId harus lebih dari 0')
      .optional(),

    from: calendarDate.optional(),

    to: calendarDate.optional(),
  })
  .strict()
  .superRefine((query, ctx) => {
    if (query.from && query.to && query.from > query.to) {
      ctx.addIssue({
        code: 'custom',
        path: ['from'],
        message: 'from tidak boleh lebih besar dari to',
      });
    }
  });

export type ListAuditLogsQuery = z.infer<typeof listAuditLogsQuery>;
export type AuditLogIdParams = z.infer<typeof auditLogIdParams>;
