import * as Joi from 'joi';

export const organizationSchema = Joi.object({
  name: Joi.string().trim().max(255).required().label('Наименование'),
  comment: Joi.string().trim().allow('', null).label('Комментарий'),
});

export interface OrganizationDto {
  name: string;
  comment?: string | null;
}
