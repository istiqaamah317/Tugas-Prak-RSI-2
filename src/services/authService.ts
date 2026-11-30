
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { UserRepository } from '../repositories/userRepository.ts';
import { AuditLogRepository } from '../repositories/auditLogRepository.ts';
import { AppError } from '../errors.ts';
import type { RegisterInput, LoginInput } from '../dtos/authDto.ts';

const userRepository = new UserRepository();
const auditLogRepository = new AuditLogRepository();

type AuthAuditContext = {
  ipAddress: string;
  userAgent: string;
};

const toPublicUser = (u: {
  id: number;
  name: string;
  email: string;
  role: string;
}) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  role: u.role,
});

export class AuthService {
  // Mencatat audit autentikasi secara best-effort.
  // Kegagalan INSERT tidak boleh menggagalkan login/logout.
  private async writeAuthAudit(
    userId: number,
    role: string,
    action: 'LOGIN' | 'LOGOUT',
    result: 'success' | 'failure',
    context?: AuthAuditContext
  ) {
    if (!context) return;

    try {
      await auditLogRepository.create({
        userId,
        action,
        targetTable: 'USERS',
        targetId: userId,
        metadata: JSON.stringify({
          role,
          ip_address: context.ipAddress,
          user_agent: context.userAgent,
          result,
        }),
      });
    } catch (err) {
      console.error(`Gagal menyimpan audit ${action}:`, err);
    }
  }

  async register(input: RegisterInput) {
    const existing = await userRepository.findByEmail(input.email);
    if (existing) throw new AppError(409, 'Email sudah terdaftar');

    const passwordHash = await bcrypt.hash(input.password, 10);
    const user = await userRepository.create({
      name: input.name,
      email: input.email,
      passwordHash,
      role: 'customer',
    });

    return toPublicUser(user);
  }

  async login(input: LoginInput, context?: AuthAuditContext) {
    const user = await userRepository.findByEmail(input.email);

    // Email tidak ditemukan: tidak bisa dicatat karena user_id wajib valid.
    if (!user) {
      throw new AppError(401, 'Email atau password salah');
    }

    const ok = await bcrypt.compare(input.password, user.passwordHash);

    // Password salah: catat LOGIN dengan result failure.
    if (!ok) {
      await this.writeAuthAudit(
        user.id,
        user.role,
        'LOGIN',
        'failure',
        context
      );

      throw new AppError(401, 'Email atau password salah');
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error('JWT_SECRET belum diset di .env');

    const token = jwt.sign({ role: user.role }, secret, {
      subject: String(user.id),
      expiresIn: (process.env.JWT_EXPIRES_IN ?? '1h') as jwt.SignOptions['expiresIn'],
    });

    // Login berhasil: catat LOGIN dengan result success.
    await this.writeAuthAudit(
      user.id,
      user.role,
      'LOGIN',
      'success',
      context
    );

    return { token, user: toPublicUser(user) };
  }

  async logout(
    userId: number,
    role: string,
    context?: AuthAuditContext
  ) {
    await this.writeAuthAudit(
      userId,
      role,
      'LOGOUT',
      'success',
      context
    );
  }

  async me(userId: number) {
    const user = await userRepository.findById(userId);
    if (!user) throw new AppError(401, 'User tidak ditemukan');

    return toPublicUser(user);
  }
}
