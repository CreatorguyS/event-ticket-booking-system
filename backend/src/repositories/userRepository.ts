import { DatabaseSync } from 'node:sqlite';
import { User, UserRole } from '../domain/entities';

export interface CreateUserInput {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
}

/**
 * Data access layer for user persistence in SQLite.
 */
export class UserRepository {
  constructor(private readonly db: DatabaseSync) {}

  findByEmail(email: string): User | undefined {
    const stmt = this.db.prepare(
      'SELECT id, name, email, passwordHash, role, createdAt FROM users WHERE email = ?'
    );
    return stmt.get(email.toLowerCase()) as User | undefined;
  }

  findById(id: number): User | undefined {
    const stmt = this.db.prepare(
      'SELECT id, name, email, passwordHash, role, createdAt FROM users WHERE id = ?'
    );
    return stmt.get(id) as User | undefined;
  }

  create(input: CreateUserInput): User {
    const stmt = this.db.prepare(
      'INSERT INTO users (name, email, passwordHash, role) VALUES (?, ?, ?, ?)'
    );
    const result = stmt.run(
      input.name.trim(),
      input.email.toLowerCase().trim(),
      input.passwordHash,
      input.role
    );
    const created = this.findById(Number(result.lastInsertRowid));
    if (!created) {
      throw new Error('Failed to retrieve newly created user');
    }
    return created;
  }
}
