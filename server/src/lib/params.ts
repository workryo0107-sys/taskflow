import type { Request } from "express";

export function param(req: Request, name: string): string {
  const value = req.params[name];
  if (typeof value !== "string") {
    throw new Error(`ルートパラメータ "${name}" がありません`);
  }
  return value;
}
