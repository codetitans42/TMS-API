import { Injectable, NestMiddleware } from "@nestjs/common";
import type { NextFunction, Request, Response } from "express";

import { camelCaseDeep } from "../utils/case-conversion.util";

@Injectable()
export class RequestCaseNormalizerMiddleware implements NestMiddleware {
  use(request: Request, _response: Response, next: NextFunction): void {
    if (request.body && typeof request.body === "object") {
      request.body = camelCaseDeep(request.body);
    }

    if (request.query && typeof request.query === "object") {
      request.query = camelCaseDeep(request.query);
    }

    next();
  }
}
