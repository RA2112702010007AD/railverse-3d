import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import type {
  UserAccountSettingsDTO,
  UserProfileDTO,
  UserRole,
} from '@railverse/shared';
import { env } from '../../config/env.js';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
  UnauthorizedError,
} from '../../errors/AppError.js';

export interface UserRecord {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  passwordHash: string;
  role: UserRole;
  isActive: boolean;
  settings: UserAccountSettingsDTO;
  createdAt: string;
}

class AuthService {
  private readonly usersByEmail = new Map<string, UserRecord>();
  private readonly usersById = new Map<string, UserRecord>();
  private readonly refreshTokens = new Map<string, { userId: string; expiresAt: number }>();

  constructor() {
    // Seed a demo traveler & admin user for local showcase
    const travelerHash = bcrypt.hashSync('Railverse@123', 10);
    const adminHash = bcrypt.hashSync('Admin@1234', 10);

    const demoTraveler: UserRecord = {
      id: 'usr-demo-traveler',
      fullName: 'Aarav Rathore',
      email: 'traveler@railverse.in',
      phone: '9876543210',
      passwordHash: travelerHash,
      role: 'USER',
      isActive: true,
      settings: {
        preferredClass: '3A',
        preferredBerth: 'LOWER',
        emailAlerts: true,
        smsAlerts: true,
      },
      createdAt: '2026-01-15T08:00:00.000Z',
    };
    const demoAdmin: UserRecord = {
      id: 'usr-demo-admin',
      fullName: 'Railverse Ops Admin',
      email: 'admin@railverse.in',
      phone: '9876500001',
      passwordHash: adminHash,
      role: 'ADMIN',
      isActive: true,
      settings: {
        preferredClass: '1A',
        preferredBerth: 'CABIN',
        emailAlerts: true,
        smsAlerts: false,
      },
      createdAt: '2026-01-01T08:00:00.000Z',
    };

    this.usersByEmail.set(demoTraveler.email, demoTraveler);
    this.usersById.set(demoTraveler.id, demoTraveler);
    this.usersByEmail.set(demoAdmin.email, demoAdmin);
    this.usersById.set(demoAdmin.id, demoAdmin);
  }

  public async register(input: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
  }) {
    if (this.usersByEmail.has(input.email)) {
      throw new ConflictError('An account with this email already exists');
    }
    const passwordHash = await bcrypt.hash(input.password, 10);
    const user: UserRecord = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      fullName: input.fullName,
      email: input.email,
      phone: input.phone,
      passwordHash,
      role: 'USER',
      isActive: true,
      settings: {
        preferredClass: '3A',
        preferredBerth: 'LOWER',
        emailAlerts: true,
        smsAlerts: true,
      },
      createdAt: new Date().toISOString(),
    };

    this.usersByEmail.set(user.email, user);
    this.usersById.set(user.id, user);
    return this.issueTokens(user);
  }

  public async login(input: { email: string; password: string }) {
    const user = this.usersByEmail.get(input.email);
    if (!user) throw new UnauthorizedError('Invalid email or password');
    if (!user.isActive) {
      throw new UnauthorizedError('This account has been deactivated by operations admin');
    }

    const matches = await bcrypt.compare(input.password, user.passwordHash);
    if (!matches) throw new UnauthorizedError('Invalid email or password');

    return this.issueTokens(user);
  }

  public refresh(refreshToken: string) {
    const tokenHash = this.hashToken(refreshToken);
    const stored = this.refreshTokens.get(tokenHash);
    if (!stored || stored.expiresAt < Date.now()) {
      throw new UnauthorizedError('Refresh token is invalid or expired');
    }

    const user = this.usersById.get(stored.userId);
    if (!user || !user.isActive) {
      throw new UnauthorizedError('User no longer active');
    }

    // Rotate refresh token
    this.refreshTokens.delete(tokenHash);
    return this.issueTokens(user);
  }

  public logout(refreshToken?: string): void {
    if (!refreshToken) return;
    this.refreshTokens.delete(this.hashToken(refreshToken));
  }

  public getAuthoritativeUser(userId: string): { role: UserRole; isActive: boolean } | null {
    const user = this.usersById.get(userId);
    if (!user) return null;
    return { role: user.role, isActive: user.isActive };
  }

  public getProfile(userId: string): UserProfileDTO {
    const user = this.usersById.get(userId);
    if (!user) throw new UnauthorizedError('User not found');
    return {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      role: user.role,
      isActive: user.isActive,
      settings: { ...user.settings },
      createdAt: user.createdAt,
    };
  }

  public updateProfile(
    userId: string,
    patch: {
      fullName?: string;
      phone?: string;
      preferredClass?: UserAccountSettingsDTO['preferredClass'];
      preferredBerth?: UserAccountSettingsDTO['preferredBerth'];
      emailAlerts?: boolean;
      smsAlerts?: boolean;
    }
  ): UserProfileDTO {
    const user = this.usersById.get(userId);
    if (!user) throw new UnauthorizedError('User not found');

    if (patch.fullName !== undefined) user.fullName = patch.fullName;
    if (patch.phone !== undefined) user.phone = patch.phone;
    if (patch.preferredClass !== undefined) user.settings.preferredClass = patch.preferredClass;
    if (patch.preferredBerth !== undefined) user.settings.preferredBerth = patch.preferredBerth;
    if (patch.emailAlerts !== undefined) user.settings.emailAlerts = patch.emailAlerts;
    if (patch.smsAlerts !== undefined) user.settings.smsAlerts = patch.smsAlerts;

    return this.getProfile(userId);
  }

  public async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<void> {
    const user = this.usersById.get(userId);
    if (!user) throw new UnauthorizedError('User not found');

    const ok = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!ok) {
      throw new BadRequestError('Current password does not match');
    }
    user.passwordHash = await bcrypt.hash(newPassword, 10);
  }

  /**
   * Returns sanitized user directory for Admins ONLY (never leaks password hashes or full phone numbers).
   */
  public listSanitizedUsers(bookingCountByUser: Map<string, number>) {
    return Array.from(this.usersById.values()).map((u) => ({
      id: u.id,
      fullName: u.fullName,
      email: u.email,
      maskedPhone: u.phone ? `******${u.phone.slice(-4)}` : undefined,
      role: u.role,
      isActive: u.isActive,
      bookingCount: bookingCountByUser.get(u.id) ?? 0,
      createdAt: u.createdAt,
    }));
  }

  public updateUserByAdmin(
    targetUserId: string,
    actingAdminId: string,
    patch: { role?: UserRole; isActive?: boolean }
  ) {
    const target = this.usersById.get(targetUserId);
    if (!target) throw new NotFoundError(`User ${targetUserId}`);

    if (target.id === actingAdminId && patch.isActive === false) {
      throw new BadRequestError('Administrators cannot deactivate their own active session');
    }
    if (target.id === actingAdminId && patch.role === 'USER') {
      throw new BadRequestError('Administrators cannot demote themselves');
    }

    if (patch.role !== undefined) target.role = patch.role;
    if (patch.isActive !== undefined) target.isActive = patch.isActive;

    return {
      id: target.id,
      fullName: target.fullName,
      email: target.email,
      maskedPhone: target.phone ? `******${target.phone.slice(-4)}` : undefined,
      role: target.role,
      isActive: target.isActive,
      createdAt: target.createdAt,
    };
  }

  private issueTokens(user: UserRecord) {
    const accessToken = jwt.sign(
      { sub: user.id, email: user.email, role: user.role },
      env.JWT_ACCESS_SECRET,
      { expiresIn: env.JWT_ACCESS_EXPIRES_IN } as SignOptions
    );

    const rawRefresh = crypto.randomBytes(32).toString('hex');
    this.refreshTokens.set(this.hashToken(rawRefresh), {
      userId: user.id,
      expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });

    return {
      accessToken,
      refreshToken: rawRefresh,
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    };
  }

  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }
}

export const authService = new AuthService();
