import { FastifyInstance } from "fastify";

export async function alertsRoutes(app: FastifyInstance) {
  // GET /api/alerts
  app.get("/alerts", async (request) => {
    const { limit } = request.query as { limit?: number };
    return app.prisma.alert.findMany({
      orderBy: { createdAt: "desc" },
      take: limit ?? 50,
      include: { event: true },
    });
  });

  // GET /api/alerts/:id
  app.get("/alerts/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const alert = await app.prisma.alert.findUnique({
      where: { id },
      include: { event: true },
    });
    if (!alert) return reply.code(404).send({ error: "Alerta não encontrado." });
    return alert;
  });
}
