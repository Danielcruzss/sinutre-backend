import {
  Router,
  type Request,
  type Response,
} from "express";

import { requireAuth } from "../middlewares/auth.middleware";
import { prisma } from "../prisma";

export const profileRoutes = Router();

interface ProfileInput {
  weight: number;
  height: number;
  caloriesGoal: number;
}

function parseNumber(value: unknown): number | null {
  if (
    value === undefined ||
    value === null ||
    value === ""
  ) {
    return null;
  }

  const parsedValue = Number(value);

  if (!Number.isFinite(parsedValue)) {
    return null;
  }

  return parsedValue;
}

function validateProfileInput(body: unknown): {
  data?: ProfileInput;
  errors: string[];
} {
  const input =
    typeof body === "object" && body !== null
      ? (body as Record<string, unknown>)
      : {};

  const weight = parseNumber(input.weight);
  const height = parseNumber(input.height);
  const caloriesGoal = parseNumber(
    input.caloriesGoal,
  );

  const errors: string[] = [];

  if (
    weight === null ||
    weight < 20 ||
    weight > 500
  ) {
    errors.push(
      "O peso deve estar entre 20 e 500 kg.",
    );
  }

  if (
    height === null ||
    height < 50 ||
    height > 250
  ) {
    errors.push(
      "A altura deve estar entre 50 e 250 cm.",
    );
  }

  if (
    caloriesGoal === null ||
    !Number.isInteger(caloriesGoal) ||
    caloriesGoal < 500 ||
    caloriesGoal > 10000
  ) {
    errors.push(
      "A meta calórica deve ser um número inteiro entre 500 e 10000 kcal.",
    );
  }

  if (errors.length > 0) {
    return { errors };
  }

  return {
    errors: [],
    data: {
      weight: weight!,
      height: height!,
      caloriesGoal: caloriesGoal!,
    },
  };
}

/*
 * CONSULTAR DADOS COMPLEMENTARES
 * GET /profile
 */
profileRoutes.get(
  "/",
  requireAuth,
  async (req, res) => {
    try {
      const userId = req.userId!;

      const [weightData, healthData] =
        await Promise.all([
          prisma.weightLog.findFirst({
            where: {
              userId,
            },
            orderBy: {
              createdAt: "desc",
            },
            select: {
              weight: true,
              height: true,
              createdAt: true,
            },
          }),

          prisma.healthData.findFirst({
            where: {
              userId,
              isActive: true,
            },
            orderBy: {
              createdAt: "desc",
            },
            select: {
              targetDietDaily: true,
              createdAt: true,
            },
          }),
        ]);

      return res.json({
        weight: weightData?.weight ?? null,
        height: weightData?.height ?? null,
        caloriesGoal:
          healthData?.targetDietDaily ?? null,
      });
    } catch (error) {
      console.error(
        "Erro ao carregar dados do usuário:",
        error,
      );

      return res.status(500).json({
        error:
          "Não foi possível carregar os dados do usuário.",
      });
    }
  },
);

/*
 * CADASTRAR OU ALTERAR DADOS COMPLEMENTARES
 * PUT /profile
 */
async function saveProfile(
  req: Request,
  res: Response,
) {
  try {
    const validation = validateProfileInput(
      req.body,
    );

    if (!validation.data) {
      return res.status(400).json({
        error: "Dados do usuário inválidos.",
        details: validation.errors,
      });
    }

    const {
      weight,
      height,
      caloriesGoal,
    } = validation.data;

    const userId = req.userId!;
    const now = new Date();

    await prisma.$transaction(
      async (transaction) => {
        /*
         * Cria um novo registro para manter
         * o histórico de peso e altura.
         */
        await transaction.weightLog.create({
          data: {
            weight,
            height,
            userId,
          },
        });

        /*
         * Desativa qualquer meta anterior.
         */
        await transaction.healthData.updateMany({
          where: {
            userId,
            isActive: true,
          },
          data: {
            isActive: false,
            closedAt: now,
          },
        });

        /*
         * Cria a nova meta como ativa.
         */
        await transaction.healthData.create({
          data: {
            targetDietDaily: caloriesGoal,
            levelActivity: "NAO_ESPECIFICADO",
            isActive: true,
            userId,
          },
        });
      },
    );

    return res.json({
      weight,
      height,
      caloriesGoal,
      message:
        "Dados do usuário salvos com sucesso.",
    });
  } catch (error) {
    console.error(
      "Erro ao salvar dados do usuário:",
      error,
    );

    return res.status(500).json({
      error:
        "Não foi possível salvar os dados do usuário.",
    });
  }
}

profileRoutes.put(
  "/",
  requireAuth,
  saveProfile,
);

profileRoutes.patch(
  "/",
  requireAuth,
  saveProfile,
);
