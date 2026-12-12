import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { PublicUser, User, UserRole } from '../domain/entities';
import { BadRequestError, ConflictError, UnauthorizedError } from '../domain/errors';
import { UserRepository } from '../repositories/userRepository';

export interface RegisterRequest {
  name?: string;
  email?: string;
  password?: string;
  role?: UserRole;
}

export interface LoginRequest {
  email?: string;
  password?: string;
}

export interface AuthResponse {
  user: PublicUser;
  token: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Handles user registration, credential verification, and JWT issuance.
 */
export class AuthService {
  constructor(private readonly userRepository: UserRepository) {}

  async register(input: RegisterRequest): Promise<AuthResponse> {
    const name = input.name?.trim() ?? '';
    const email = input.email?.trim().toLowerCase() ?? '';
    const password = input.password ?? '';

    if (name.length < 2) {
      throw new BadRequestError('Name must be at least 2 characters long');
    }
    if (!EMAIL_REGEX.test(email)) {
      throw new BadRequestError('A valid email address is required');
    }
    if (password.length < 6) {
      throw new BadRequestError('Password must be at least 6 characters long');
    }

    const existing = this.userRepository.findByEmail(email);
    if (existing) {
      throw new ConflictError('A user with this email already exists');
    }

    const role: UserRole = input.role === 'admin' ? 'admin' : 'user';
    const passwordHash = await bcrypt.hash(password, 10);
    const user = this.userRepository.create({
      name,
      email,
      passwordHash,
      role,
    });

    return {
      user: this.toPublicUser(user),
      token: this.signToken(user),
    };
  }

  async login(input: LoginRequest): Promise<AuthResponse> {
    const email = input.email?.trim().toLowerCase() ?? '';
    const password = input.password ?? '';

    if (!email || !password) {
      throw new BadRequestError('Email and password are required');
    }

    const user = this.userRepository.findByEmail(email);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedError('Invalid email or password');
    }

    return {
      user: this.toPublicUser(user),
      token: this.signToken(user),
    };
  }

  private toPublicUser(user: User): PublicUser {
    const { passwordHash: _removed, ...publicUser } = user;
    return publicUser;
  }

  private signToken(user: User): string {
    return jwt.sign(
      {
        sub: user.id,
        email: user.email,
        role: user.role,
        name: user.name,
      },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'] }
    );
  }
}
