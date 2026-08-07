import type { Response } from "express";
import { ZodError } from "zod";
import { AppError } from "../shared/errors.js";

export interface ApiResponse<T = unknown> {
  data: T | null;
  meta?: Record<string, unknown>;
  error: string | null;
}

export function sendSuccess<T>(
  res: Response,
  data: T,
  statusCode = 200,
  meta?: Record<string, unknown>,
): void {
  const body: ApiResponse<T> = { data, error: null };
  if (meta) body.meta = meta;
  res.status(statusCode).json(body);
}

export function sendError(res: Response, statusCode: number, message: string, code?: string): void {
  res.status(statusCode).json({ data: null, error: message, code: code ?? "ERROR" });
}

export function errorHandler(err: unknown, res: Response): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).type("application/problem+json").json({
      type: `about:blank#${err.code ?? "ERROR"}`,
      title: err.message,
      status: err.statusCode,
      detail: err.details ?? err.message,
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).type("application/problem+json").json({
      type: "about:blank#VALIDATION_ERROR",
      title: "Validation failed",
      status: 400,
      detail: err.flatten(),
    });
    return;
  }

  console.error(err);
  res.status(500).type("application/problem+json").json({
    type: "about:blank#INTERNAL_ERROR",
    title: "Internal server error",
    status: 500,
    detail: "An unexpected error occurred",
  });
}
