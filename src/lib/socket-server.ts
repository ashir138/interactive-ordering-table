// Socket.io server singleton — SERVER-ONLY, do not import in Client Components.
// Initialized once from server.ts. API routes call getIO() to emit events.
//
// Room naming convention (restaurant-scoped to prevent cross-tenant leakage):
//   {restaurantId}:kitchen    — all kitchen/waiter staff for a restaurant
//   {restaurantId}:table-{id} — customer at a specific table
//   {restaurantId}:admin      — admin dashboard for a restaurant

import { Server as SocketIOServer } from "socket.io";
import type { Server as HTTPServer } from "http";

let io: SocketIOServer | null = null;
const g = global as unknown as { __socketIO?: SocketIOServer };

export function initSocketServer(httpServer: HTTPServer): SocketIOServer {
  if (g.__socketIO) {
    io = g.__socketIO;
    return io;
  }

  io = new SocketIOServer(httpServer, {
    cors: {
      origin: process.env.NEXT_PUBLIC_APP_URL ?? "*",
      methods: ["GET", "POST"],
    },
  });

  g.__socketIO = io;

  io.on("connection", (socket) => {
    // Customer table joins restaurant-scoped table room
    socket.on("join-table", ({ restaurantId, tableId }: { restaurantId: string; tableId: string }) => {
      socket.join(`${restaurantId}:table-${tableId}`);
    });

    // Kitchen staff joins restaurant-scoped kitchen room
    socket.on("join-kitchen", ({ restaurantId }: { restaurantId: string }) => {
      socket.join(`${restaurantId}:kitchen`);
    });

    // Admin joins restaurant-scoped admin room
    socket.on("join-admin", ({ restaurantId }: { restaurantId: string }) => {
      socket.join(`${restaurantId}:admin`);
    });

    socket.on("leave-table", ({ restaurantId, tableId }: { restaurantId: string; tableId: string }) => {
      socket.leave(`${restaurantId}:table-${tableId}`);
    });
  });

  console.log("[socket-server] Socket.io initialized");
  return io;
}

export function getIO(): SocketIOServer {
  const instance = io ?? g.__socketIO;
  if (!instance) {
    throw new Error("Socket.io not initialized. Did you start the app via server.ts?");
  }
  if (!io) io = instance;
  return instance;
}

// Helpers for consistent room name construction
export const rooms = {
  kitchen: (restaurantId: string) => `${restaurantId}:kitchen`,
  table: (restaurantId: string, tableId: string) => `${restaurantId}:table-${tableId}`,
  admin: (restaurantId: string) => `${restaurantId}:admin`,
};
