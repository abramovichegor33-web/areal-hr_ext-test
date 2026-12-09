import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../database/database.module';
import { OrganizationDto } from './organization.schema';

@Injectable()
export class OrganizationsService {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async findAll(includeDeleted: boolean) {
    const { rows } = await this.pool.query(
      `SELECT * FROM organizations
       WHERE $1::boolean OR deleted_at IS NULL
       ORDER BY id`,
      [includeDeleted],
    );
    return rows;
  }

  async findOne(id: number) {
    const { rows } = await this.pool.query('SELECT * FROM organizations WHERE id = $1', [id]);
    if (!rows[0]) throw new NotFoundException('Организация не найдена');
    return rows[0];
  }

  async create(dto: OrganizationDto) {
    const { rows } = await this.pool.query(
      'INSERT INTO organizations (name, comment) VALUES ($1, $2) RETURNING *',
      [dto.name, dto.comment || null],
    );
    return rows[0];
  }

  async update(id: number, dto: OrganizationDto) {
    await this.getActive(id);
    const { rows } = await this.pool.query(
      `UPDATE organizations
       SET name = $1, comment = $2, updated_at = now()
       WHERE id = $3 RETURNING *`,
      [dto.name, dto.comment || null, id],
    );
    return rows[0];
  }

  // Мягкое удаление: запись остаётся в БД, ставится только deleted_at
  async remove(id: number) {
    await this.getActive(id);
    const { rows: deps } = await this.pool.query(
      'SELECT 1 FROM departments WHERE organization_id = $1 AND deleted_at IS NULL LIMIT 1',
      [id],
    );
    if (deps.length) {
      throw new ConflictException('Нельзя удалить организацию: в ней есть отделы. Сначала удалите их.');
    }
    const { rows } = await this.pool.query(
      'UPDATE organizations SET deleted_at = now(), updated_at = now() WHERE id = $1 RETURNING *',
      [id],
    );
    return rows[0];
  }

  private async getActive(id: number) {
    const org = await this.findOne(id);
    if (org.deleted_at) throw new ConflictException('Организация уже удалена');
    return org;
  }
}
