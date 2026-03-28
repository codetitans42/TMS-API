import { Test } from "@nestjs/testing";
import { INestApplication } from "@nestjs/common";
import request from "supertest";

import { AppModule } from "../src/app.module";
import { loadEnv } from "../src/config/env";
import { PrismaService } from "../src/prisma/prisma.service";

describe("Health (e2e)", () => {
  let app: INestApplication;
  const prismaServiceMock = {
    $queryRaw: jest.fn().mockResolvedValue([{ ok: 1 }])
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule]
    })
      .overrideProvider(PrismaService)
      .useValue(prismaServiceMock)
      .compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix(loadEnv().apiPrefix);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("/api/health (GET)", async () => {
    await request(app.getHttpServer()).get("/api/health").expect(200);
  });
});
