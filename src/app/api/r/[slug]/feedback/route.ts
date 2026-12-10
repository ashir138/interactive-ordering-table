// Customer feedback submission — public, once per SERVED order.
// Appends a block to the per-restaurant hash chain.

import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { buildFeedbackBlock } from "@/lib/hash";
import { ok, fail } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: { slug: string } },
) {
  let body: unknown;
  try { body = await req.json(); } catch { return fail("Invalid JSON body"); }

  const { orderId, content } = body as Record<string, unknown>;

  if (!orderId || typeof orderId !== "string") return fail("orderId is required");
  if (!content || typeof content !== "string" || content.trim().length === 0)
    return fail("content is required");

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      feedback: true,
      outlet: { select: { restaurant: { select: { id: true, slug: true } } } },
    },
  });

  if (!order) return fail("Order not found", [], 404);
  if (order.outlet.restaurant.slug !== params.slug) return fail("Not found", [], 404);
  if (order.status !== "SERVED") return fail("Feedback can only be submitted for served orders", [], 400);
  if (order.feedback) return fail("Feedback already submitted for this order", [], 409);

  const restaurantId = order.outlet.restaurant.id;
  const trimmedContent = (content as string).trim().slice(0, 1000);

  const feedback = await prisma.$transaction(async (tx) => {
    const lastBlock = await tx.feedback.findFirst({
      where: { restaurantId },
      orderBy: { createdAt: "desc" },
    });
    const prevHash = lastBlock?.blockHash ?? "0";
    const { contentHash, timestamp, blockHash } = buildFeedbackBlock(trimmedContent, prevHash);

    return tx.feedback.create({
      data: {
        restaurantId,
        orderId,
        content: trimmedContent,
        contentHash,
        prevHash,
        timestamp: new Date(timestamp),
        blockHash,
      },
    });
  });

  return ok(feedback, 201);
}
