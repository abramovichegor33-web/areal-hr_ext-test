import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import * as Joi from 'joi';

const messages = {
  'any.required': 'Поле «{#label}» обязательно',
  'string.empty': 'Поле «{#label}» не должно быть пустым',
  'string.base': 'Поле «{#label}» должно быть строкой',
  'string.max': 'Поле «{#label}» не длиннее {#limit} символов',
  'number.base': 'Поле «{#label}» должно быть числом',
  'number.integer': 'Поле «{#label}» должно быть целым числом',
  'number.positive': 'Поле «{#label}» должно быть положительным числом',
};

// Проверяет тело запроса по схеме Joi и убирает лишние поля
@Injectable()
export class JoiValidationPipe implements PipeTransform {
  constructor(private readonly schema: Joi.ObjectSchema) {}

  transform(value: unknown) {
    const { error, value: result } = this.schema.validate(value, {
      abortEarly: false,
      stripUnknown: true,
      messages,
      errors: { wrap: { label: false } },
    });
    if (error) {
      throw new BadRequestException(error.details.map((d) => d.message));
    }
    return result;
  }
}
