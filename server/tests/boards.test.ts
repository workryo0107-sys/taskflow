import { afterAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/index.js";
import { prisma } from "../src/lib/prisma.js";

const app = createApp();

async function registerAndLogin(email: string): Promise<string> {
  const res = await request(app)
    .post("/api/auth/register")
    .send({ email, password: "password123", name: "Tester" });
  return res.body.token as string;
}

beforeEach(async () => {
  await prisma.card.deleteMany();
  await prisma.list.deleteMany();
  await prisma.board.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("Boards API", () => {
  it("rejects unauthenticated requests", async () => {
    const res = await request(app).get("/api/boards");
    expect(res.status).toBe(401);
  });

  it("creates a board with 3 default lists", async () => {
    const token = await registerAndLogin("owner@example.com");

    const res = await request(app)
      .post("/api/boards")
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Board A" });

    expect(res.status).toBe(201);
    expect(res.body.lists).toHaveLength(3);
    expect(res.body.lists.map((l: { title: string }) => l.title)).toEqual([
      "To Do",
      "In Progress",
      "Done",
    ]);
  });

  it("does not allow a user to access another user's board", async () => {
    const tokenA = await registerAndLogin("a@example.com");
    const tokenB = await registerAndLogin("b@example.com");

    const board = await request(app)
      .post("/api/boards")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ title: "Private Board" });

    const res = await request(app)
      .get(`/api/boards/${board.body.id}`)
      .set("Authorization", `Bearer ${tokenB}`);

    expect(res.status).toBe(404);
  });

  it("creates a card and moves it to a different list", async () => {
    const token = await registerAndLogin("mover@example.com");

    const board = await request(app)
      .post("/api/boards")
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Board B" });
    const [todoList, inProgressList] = board.body.lists;

    const card = await request(app)
      .post(`/api/boards/lists/${todoList.id}/cards`)
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Task 1" });
    expect(card.status).toBe(201);

    const moved = await request(app)
      .patch(`/api/boards/cards/${card.body.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ listId: inProgressList.id, position: 0 });

    expect(moved.status).toBe(200);
    expect(moved.body.listId).toBe(inProgressList.id);
  });

  it("deletes a card", async () => {
    const token = await registerAndLogin("deleter@example.com");
    const board = await request(app)
      .post("/api/boards")
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Board C" });
    const [todoList] = board.body.lists;

    const card = await request(app)
      .post(`/api/boards/lists/${todoList.id}/cards`)
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Throwaway task" });

    const res = await request(app)
      .delete(`/api/boards/cards/${card.body.id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(204);
  });
});
