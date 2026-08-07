import type { Prisma } from "@prisma/client";
import { prisma } from "./client.js";

export type TransactionClient = Prisma.TransactionClient;

export class UnitOfWork {
  async transaction<T>(fn: (tx: TransactionClient) => Promise<T>): Promise<T> {
    return prisma.$transaction(fn);
  }
}

export const unitOfWork = new UnitOfWork();
