import { afterAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/index.js";
import { prisma } from "../src/lib/prisma.js";

const app = createApp();

beforeEach(async () => {
  await prisma.card.deleteMany();
  await prisma.list.deleteMany();
  await prisma.board.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("POST /api/auth/register", () => {
  it("creates a new user and returns a token", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ email: "a@example.com", password: "password123", name: "Alice" });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe("a@example.com");
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it("rejects duplicate email registration", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({ email: "a@example.com", password: "password123", name: "Alice" });

    const res = await request(app)
      .post("/api/auth/register")
      .send({ email: "a@example.com", password: "password123", name: "Alice2" });

    expect(res.status).toBe(409);
  });

  it("rejects passwords shorter than 8 characters", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ email: "b@example.com", password: "short", name: "Bob" });

    expect(res.status).toBe(400);
  });
});

describe("POST /api/auth/login", () => {
  it("logs in with correct credentials", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({ email: "c@example.com", password: "password123", name: "Carol" });

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "c@example.com", password: "password123" });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  it("rejects an incorrect password", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({ email: "d@example.com", password: "password123", name: "Dave" });

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "d@example.com", password: "wrong-password" });

    expect(res.status).toBe(401);
  });
});
