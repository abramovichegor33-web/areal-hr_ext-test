import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../database/database.module';
import { DepartmentDto } from './department.schema';

@Injectable()
export class DepartmentsService {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async findAll(includeDeleted: boolean, organizationId?: number) {
    const { rows } = await this.pool.query(
      `SELECT d.*, o.name AS organization_name, p.name AS parent_name
       FROM departments d
       JOIN organizations o ON o.id = d.organization_id
       LEFT JOIN departments p ON p.id = d.parent_id
       WHERE ($1::boolean OR d.deleted_at IS NULL)
         AND ($2::int IS NULL OR d.organization_id = $2)
       ORDER BY d.id`,
      [includeDeleted, organizationId ?? null],
    );
    return rows;
  }

  async findOne(id: number) {
    const { rows } = await this.pool.query(
      `SELECT d.*, o.name AS organization_name, p.name AS parent_name
       FROM departments d
       JOIN organizations o ON o.id = d.organization_id
       LEFT JOIN departments p ON p.id = d.parent_id
       WHERE d.id = $1`,
      [id],
    );
    if (!rows[0]) throw new NotFoundException('Отдел не найден');
    return rows[0];
  }

  async create(dto: DepartmentDto) {
    await this.checkRelations(dto);
    const { rows } = await this.pool.query(
      `INSERT INTO departments (organization_id, parent_id, name, comment)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [dto.organization_id, dto.parent_id ?? null, dto.name, dto.comment || null],
    );
    return this.findOne(rows[0].id);
  }

  async update(id: number, dto: DepartmentDto) {
    const current = await this.getActive(id);
    await this.checkRelations(dto, id);

    // Нельзя перенести отдел в другую организацию, пока на него ссылаются дочерние отделы
    if (current.organization_id !== dto.organization_id && (await this.hasAnyChildren(id))) {
      throw new ConflictException('Нельзя сменить организацию: у отдела есть вложенные отделы');
    }

    await this.pool.query(
      `UPDATE departments
       SET organization_id = $1, parent_id = $2, name = $3, comment = $4, updated_at = now()
       WHERE id = $5`,
      [dto.organization_id, dto.parent_id ?? null, dto.name, dto.comment || null, id],
    );
    return this.findOne(id);
  }

  // Мягкое удаление
  async remove(id: number) {
    await this.getActive(id);
    if (await this.hasActiveChildren(id)) {
      throw new ConflictException('Нельзя удалить отдел: в нём есть вложенные отделы. Сначала удалите их.');
    }
    await this.pool.query(
      'UPDATE departments SET deleted_at = now(), updated_at = now() WHERE id = $1',
      [id],
    );
    return this.findOne(id);
  }

  private async getActive(id: number) {
    const department = await this.findOne(id);
    if (department.deleted_at) throw new ConflictException('Отдел уже удалён');
    return department;
  }

  private async hasActiveChildren(id: number) {
    const { rows } = await this.pool.query(
      'SELECT 1 FROM departments WHERE parent_id = $1 AND deleted_at IS NULL LIMIT 1',
      [id],
    );
    return rows.length > 0;
  }

  private async hasAnyChildren(id: number) {
    const { rows } = await this.pool.query(
      'SELECT 1 FROM departments WHERE parent_id = $1 LIMIT 1',
      [id],
    );
    return rows.length > 0;
  }

  // Проверяет организацию и родительский отдел
  private async checkRelations(dto: DepartmentDto, selfId?: number) {
    const { rows: orgs } = await this.pool.query(
      'SELECT deleted_at FROM organizations WHERE id = $1',
      [dto.organization_id],
    );
    if (!orgs[0]) throw new BadRequestException('Организация не найдена');
    if (orgs[0].deleted_at) throw new BadRequestException('Организация удалена');

    if (dto.parent_id == null) return;

    if (selfId !== undefined && dto.parent_id === selfId) {
      throw new BadRequestException('Отдел не может быть родителем самого себя');
    }

    const { rows: parents } = await this.pool.query(
      'SELECT organization_id, deleted_at FROM departments WHERE id = $1',
      [dto.parent_id],
    );
    const parent = parents[0];
    if (!parent) throw new BadRequestException('Родительский отдел не найден');
    if (parent.deleted_at) throw new BadRequestException('Родительский отдел удалён');
    if (parent.organization_id !== dto.organization_id) {
      throw new BadRequestException('Родительский отдел должен быть из той же организации');
    }

    // Защита от цикла: новый родитель не должен быть потомком редактируемого отдела
    if (selfId !== undefined) {
      const { rows: cycle } = await this.pool.query(
        `WITH RECURSIVE ancestors AS (
           SELECT id, parent_id FROM departments WHERE id = $1
           UNION
           SELECT d.id, d.parent_id FROM departments d JOIN ancestors a ON d.id = a.parent_id
         )
         SELECT 1 FROM ancestors WHERE id = $2`,
        [dto.parent_id, selfId],
      );
      if (cycle.length) {
        throw new BadRequestException('Нельзя сделать родителем свой вложенный отдел');
      }
    }
  }
}
