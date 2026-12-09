import 'reflect-metadata';
import * as path from 'path';
import * as dotenv from 'dotenv';
// .env лежит в корне репозитория
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  app.enableCors();
  const port = Number(process.env.API_PORT) || 3000;
  await app.listen(port);
  console.log(`API запущен: http://localhost:${port}/api`);
}
bootstrap();
