import * as Joi from 'joi';

export const departmentSchema = Joi.object({
  organization_id: Joi.number().integer().positive().required().label('Организация'),
  parent_id: Joi.number().integer().positive().allow(null).label('Родительский отдел'),
  name: Joi.string().trim().max(255).required().label('Наименование'),
  comment: Joi.string().trim().allow('', null).label('Комментарий'),
});

export interface DepartmentDto {
  organization_id: number;
  parent_id?: number | null;
  name: string;
  comment?: string | null;
}
