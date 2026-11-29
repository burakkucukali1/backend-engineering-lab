import { describe, it, expect } from "vitest";
import request from "supertest";
import express from "express";

import { createContainer } from "../../src/container.js";
import { MockCacheService } from "../helpers/mock-cache.service.js";

const container = createContainer(new MockCacheService());

const app = express();

app.use(express.json());

app.use("/users", container.userRoutes);
app.use("/auth", container.authRoutes);
app.use("/admin", container.adminRoutes);
app.use("/categories", container.categoryRoutes);
app.use("/products", container.productRoutes);
app.use("/cart", container.cartRoutes);
app.use("/orders", container.orderRoutes);

describe("Catalog HTTP Integration", () => {
  describe("GET /categories", () => {
    it("should return categories", async () => {
      const response = await request(app).get("/categories");

      expect(response.status).toBe(200);
    });
  });

  describe("GET /products", () => {
    it("should return products", async () => {
      const response = await request(app).get("/products");

      expect(response.status).toBe(200);
    });
  });

  describe("POST /categories", () => {
    it("should reject unauthenticated requests", async () => {
      const response = await request(app)
        .post("/categories")
        .send({ name: "Test Category" });

      expect(response.status).toBe(401);
    });
  });

  describe("POST /products", () => {
    it("should reject unauthenticated requests", async () => {
      const response = await request(app).post("/products").send({
        name: "Test Product",
        description: "Test Description",
        sku: "TEST-001",
        price: 100,
        stock: 10,
        categoryId: 1,
      });

      expect(response.status).toBe(401);
    });
  });
});
