import compression from "compression";
import helmet from "helmet";
import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";

import { AppModule } from "./app.module";
import { loadEnv } from "./config/env";
import { GlobalExceptionFilter } from "./common/filters/global-exception.filter";
import { ResponseEnvelopeInterceptor } from "./common/interceptors/response-envelope.interceptor";
import { SnakeCaseResponseInterceptor } from "./common/interceptors/snake-case-response.interceptor";
import { PrismaService } from "./prisma/prisma.service";

async function bootstrap(): Promise<void> {
  const env = loadEnv();
  const app = await NestFactory.create(AppModule, {
    cors: {
      origin: env.corsOrigin,
      credentials: true
    }
  });

  app.use(helmet());
  app.use(compression());
  app.setGlobalPrefix(env.apiPrefix);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true
    })
  );
  app.useGlobalFilters(new GlobalExceptionFilter());
  app.useGlobalInterceptors(
    new ResponseEnvelopeInterceptor(),
    new SnakeCaseResponseInterceptor()
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle("TMS API")
    .setDescription("Production-oriented API for the Travel Management System")
    .setVersion("1.0.0")
    .addServer(env.appBaseUrl)
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup("docs", app, document, {
    swaggerOptions: {
      persistAuthorization: true
    }
  });

  await app.get(PrismaService).enableShutdownHooks(app);
  await app.listen(env.port);
}

void bootstrap();
