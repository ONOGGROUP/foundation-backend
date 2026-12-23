import type { Response } from "express";

export interface ResponsePayload<T = undefined> {
  statusCode?: number;
  message: string;
  data?: T | undefined;
  extra?: Record<string, unknown> | undefined;
}

export const sendSuccess = <T = undefined>(
  res: Response,
  { statusCode = 200, message, data, extra }: ResponsePayload<T>
): Response => {
  const body: Record<string, unknown> = {
    success: true,
    message,
  };

  if (data !== undefined) {
    body.data = data;
  }

  if (extra) {
    Object.assign(body, extra);
  }

  return res.status(statusCode).json(body);
};

export const sendError = (
  res: Response,
  statusCode: number,
  message: string,
  details?: unknown
): Response => {
  const body: Record<string, unknown> = {
    success: false,
    message,
  };

  if (details !== undefined) {
    body.details = details;
  }

  return res.status(statusCode).json(body);
};
