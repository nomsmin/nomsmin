import { prisma } from "@/lib/db";

// Checkout: the cart page sends the items and the total it calculated.
export async function POST(req: Request) {
  const { customerEmail, items, total } = await req.json();
  const customer = await prisma.customer.upsert({
    where: { email: customerEmail }, update: {}, create: { email: customerEmail },
  });
  const order = await prisma.order.create({ data: { customerId: customer.id, total } });
  return Response.json({ orderId: order.id, items });
}
