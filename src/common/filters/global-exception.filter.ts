import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import type { Response } from "express";

import { snakeCaseDeep } from "../utils/case-conversion.util";

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const { statusCode, message, details } = this.mapException(exception);

    response.status(statusCode).json(
      snakeCaseDeep({
        success: false,
        error: message,
        details
      })
    );
  }

  private mapException(exception: unknown): {
    statusCode: number;
    message: string;
    details?: unknown;
  } {
    if (exception instanceof HttpException) {
      const payload = exception.getResponse();

      if (typeof payload === "string") {
        return {
          statusCode: exception.getStatus(),
          message: payload
        };
      }

      const value = payload as Record<string, unknown>;

      return {
        statusCode: exception.getStatus(),
        message: typeof value.message === "string" ? value.message : exception.message,
        details: Array.isArray(value.message) ? value.message : value.details
      };
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      if (exception.code === "P2002") {
        return {
          statusCode: HttpStatus.CONFLICT,
          message: "A record with the same unique field already exists.",
          details: exception.meta
        };
      }

      if (exception.code === "P2025") {
        return {
          statusCode: HttpStatus.NOT_FOUND,
          message: "The requested record does not exist."
        };
      }
    }

    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: "Unexpected server error."
    };
  }
}
