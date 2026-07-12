import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { authenticate, type AuthenticatedRequest } from "../middleware/auth.js";
import { HttpError } from "../middleware/errorHandler.js";
import { param } from "../lib/params.js";

export const boardsRouter = Router();
boardsRouter.use(authenticate);

const DEFAULT_LIST_TITLES = ["To Do", "In Progress", "Done"];

async function assertBoardOwner(boardId: string, userId: string) {
  const board = await prisma.board.findUnique({ where: { id: boardId } });
  if (!board || board.ownerId !== userId) {
    throw new HttpError(404, "ボードが見つかりません");
  }
  return board;
}

async function assertListOwner(listId: string, userId: string) {
  const list = await prisma.list.findUnique({ where: { id: listId }, include: { board: true } });
  if (!list || list.board.ownerId !== userId) {
    throw new HttpError(404, "リストが見つかりません");
  }
  return list;
}

// --- Boards ---

boardsRouter.get("/", async (req: AuthenticatedRequest, res) => {
  const boards = await prisma.board.findMany({
    where: { ownerId: req.userId },
    orderBy: { createdAt: "desc" },
  });
  res.json(boards);
});

const createBoardSchema = z.object({ title: z.string().min(1).max(80) });

boardsRouter.post("/", async (req: AuthenticatedRequest, res) => {
  const { title } = createBoardSchema.parse(req.body);

  const board = await prisma.board.create({
    data: {
      title,
      ownerId: req.userId!,
      lists: {
        create: DEFAULT_LIST_TITLES.map((listTitle, position) => ({
          title: listTitle,
          position,
        })),
      },
    },
    include: { lists: { orderBy: { position: "asc" } } },
  });

  res.status(201).json(board);
});

boardsRouter.get("/:id", async (req: AuthenticatedRequest, res) => {
  const boardId = param(req, "id");
  await assertBoardOwner(boardId, req.userId!);

  const board = await prisma.board.findUnique({
    where: { id: boardId },
    include: {
      lists: {
        orderBy: { position: "asc" },
        include: { cards: { orderBy: { position: "asc" } } },
      },
    },
  });
  res.json(board);
});

boardsRouter.delete("/:id", async (req: AuthenticatedRequest, res) => {
  const boardId = param(req, "id");
  await assertBoardOwner(boardId, req.userId!);
  await prisma.board.delete({ where: { id: boardId } });
  res.status(204).send();
});

// --- Lists ---

const createListSchema = z.object({ title: z.string().min(1).max(80) });

boardsRouter.post("/:boardId/lists", async (req: AuthenticatedRequest, res) => {
  const boardId = param(req, "boardId");
  await assertBoardOwner(boardId, req.userId!);
  const { title } = createListSchema.parse(req.body);

  const count = await prisma.list.count({ where: { boardId } });
  const list = await prisma.list.create({
    data: { title, boardId, position: count },
  });
  res.status(201).json(list);
});

const updateListSchema = z.object({
  title: z.string().min(1).max(80).optional(),
  position: z.number().int().min(0).optional(),
});

boardsRouter.patch("/lists/:id", async (req: AuthenticatedRequest, res) => {
  const listId = param(req, "id");
  await assertListOwner(listId, req.userId!);
  const data = updateListSchema.parse(req.body);
  const list = await prisma.list.update({ where: { id: listId }, data });
  res.json(list);
});

boardsRouter.delete("/lists/:id", async (req: AuthenticatedRequest, res) => {
  const listId = param(req, "id");
  await assertListOwner(listId, req.userId!);
  await prisma.list.delete({ where: { id: listId } });
  res.status(204).send();
});

// --- Cards ---

const createCardSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
});

boardsRouter.post("/lists/:listId/cards", async (req: AuthenticatedRequest, res) => {
  const listId = param(req, "listId");
  await assertListOwner(listId, req.userId!);
  const { title, description } = createCardSchema.parse(req.body);

  const count = await prisma.card.count({ where: { listId } });
  const card = await prisma.card.create({
    data: { title, description, listId, position: count },
  });
  res.status(201).json(card);
});

const updateCardSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).nullable().optional(),
  position: z.number().int().min(0).optional(),
  listId: z.string().optional(),
});

async function findOwnedCard(cardId: string, userId: string) {
  const card = await prisma.card.findUnique({
    where: { id: cardId },
    include: { list: { include: { board: true } } },
  });
  if (!card || card.list.board.ownerId !== userId) {
    throw new HttpError(404, "カードが見つかりません");
  }
  return card;
}

boardsRouter.patch("/cards/:id", async (req: AuthenticatedRequest, res) => {
  const cardId = param(req, "id");
  await findOwnedCard(cardId, req.userId!);

  const data = updateCardSchema.parse(req.body);
  if (data.listId) {
    await assertListOwner(data.listId, req.userId!);
  }

  const updated = await prisma.card.update({ where: { id: cardId }, data });
  res.json(updated);
});

boardsRouter.delete("/cards/:id", async (req: AuthenticatedRequest, res) => {
  const cardId = param(req, "id");
  await findOwnedCard(cardId, req.userId!);
  await prisma.card.delete({ where: { id: cardId } });
  res.status(204).send();
});
