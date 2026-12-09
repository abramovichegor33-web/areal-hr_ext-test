import * as Joi from 'joi';

export const positionSchema = Joi.object({
  name: Joi.string().trim().max(255).required().label('Наименование'),
});

export interface PositionDto {
  name: string;
}
