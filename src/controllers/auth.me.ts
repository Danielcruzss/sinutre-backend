import {
  type Request,
  type Response,
} from "express";

import { prisma } from "../prisma";

export async function me(
  req: Request,
  res: Response,
) {
  try {
    const user = await prisma.user.findUnique({
      where: {
        id: req.userId,
      },
      select: {
        id: true,
        githubLogin: true,
        name: true,
        avatarUrl: true,

        weightLogs: {
          orderBy: {
            createdAt: "desc",
          },
          take: 1,
          select: {
            weight: true,
            height: true,
          },
        },

        healthData: {
          where: {
            isActive: true,
          },
          orderBy: {
            createdAt: "desc",
          },
          take: 1,
          select: {
            targetDietDaily: true,
          },
        },
      },
    });

    if (!user) {
      return res.status(404).json({
        error: "Usuário não encontrado.",
      });
    }

    const currentWeight =
      user.weightLogs[0] ?? null;

    const currentHealthData =
      user.healthData[0] ?? null;

    return res.json({
      id: user.id,
      githubLogin: user.githubLogin,
      name: user.name,
      avatarUrl: user.avatarUrl,
      weight: currentWeight?.weight ?? null,
      height: currentWeight?.height ?? null,
      caloriesGoal:
        currentHealthData?.targetDietDaily ??
        null,
    });
  } catch (error) {
    console.error(
      "Erro ao carregar usuário:",
      error,
    );

    return res.status(500).json({
      error:
        "Não foi possível carregar o usuário.",
    });
  }
}


