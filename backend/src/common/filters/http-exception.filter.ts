import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const message =
      exception instanceof HttpException
        ? (exception.getResponse() as { message?: string })?.message ??
          exception.message
        : 'Internal server error';

    const error =
      exception instanceof HttpException
        ? exception.name.replace('Exception', '').toUpperCase()
        : 'INTERNAL_ERROR';

    response.status(status).json({
      success: false,
      error,
      message,
    });
  }
}
