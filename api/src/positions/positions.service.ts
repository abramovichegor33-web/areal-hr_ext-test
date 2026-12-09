import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../database/database.module';
import { PositionDto } from './position.schema';

@Injectable()
export class PositionsService {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async findAll(includeDeleted: boolean) {
    const { rows } = await this.pool.query(
      `SELECT * FROM positions
       WHERE $1::boolean OR deleted_at IS NULL
       ORDER BY id`,
      [includeDeleted],
    );
    return rows;
  }

  async findOne(id: number) {
    const { rows } = await this.pool.query('SELECT * FROM positions WHERE id = $1', [id]);
    if (!rows[0]) throw new NotFoundException('Должность не найдена');
    return rows[0];
  }

  async create(dto: PositionDto) {
    const { rows } = await this.pool.query('INSERT INTO positions (name) VALUES ($1) RETURNING *', [dto.name]);
    return rows[0];
  }

  async update(id: number, dto: PositionDto) {
    await this.getActive(id);
    const { rows } = await this.pool.query(
      'UPDATE positions SET name = $1, updated_at = now() WHERE id = $2 RETURNING *',
      [dto.name, id],
    );
    return rows[0];
  }

  // Мягкое удаление
  async remove(id: number) {
    await this.getActive(id);
    const { rows } = await this.pool.query(
      'UPDATE positions SET deleted_at = now(), updated_at = now() WHERE id = $1 RETURNING *',
      [id],
    );
    return rows[0];
  }

  private async getActive(id: number) {
    const position = await this.findOne(id);
    if (position.deleted_at) throw new ConflictException('Должность уже удалена');
    return position;
  }
}
