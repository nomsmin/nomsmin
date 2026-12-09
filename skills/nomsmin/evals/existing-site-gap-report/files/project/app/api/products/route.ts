import { prisma } from "@/lib/db";

export async function GET() {
  return Response.json(await prisma.product.findMany());
}

export async function POST(req: Request) {
  const body = await req.json();
  const product = await prisma.product.create({
    data: { name: body.name, description: body.description ?? "", price: parseFloat(body.price), stock: Number(body.stock ?? 0) },
  });
  return Response.json(product);
}
