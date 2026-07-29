import {
  Router,
  type Request,
  type Response,
} from 'express';

import { requireAuth } from '../middlewares/auth.middleware';
import { prisma } from '../prisma';

export const foodRouter = Router();

interface FoodInput {
  name: string;
  caloriesPer100g: number;
  carbsPer100g: number;
  proteinPer100g: number;
  fatPer100g: number;
}

function parseRequiredNumber(
  value: unknown,
): number | null {
  if (
    value === undefined ||
    value === null ||
    value === ''
  ) {
    return null;
  }

  const parsedValue = Number(value);

  if (!Number.isFinite(parsedValue)) {
    return null;
  }

  return parsedValue;
}

function validateFoodInput(body: unknown): {
  data?: FoodInput;
  errors: string[];
} {
  const input =
    typeof body === 'object' && body !== null
      ? (body as Record<string, unknown>)
      : {};

  const errors: string[] = [];

  const name =
    typeof input.name === 'string'
      ? input.name.trim()
      : '';

  const caloriesPer100g = parseRequiredNumber(
    input.caloriesPer100g,
  );

  const carbsPer100g = parseRequiredNumber(
    input.carbsPer100g,
  );

  const proteinPer100g = parseRequiredNumber(
    input.proteinPer100g,
  );

  const fatPer100g = parseRequiredNumber(
    input.fatPer100g,
  );

  if (name.length < 2) {
    errors.push(
      'O nome do alimento deve possuir pelo menos 2 caracteres.',
    );
  }

  if (name.length > 100) {
    errors.push(
      'O nome do alimento deve possuir no máximo 100 caracteres.',
    );
  }

  if (
    caloriesPer100g === null ||
    caloriesPer100g < 0 ||
    caloriesPer100g > 1000
  ) {
    errors.push(
      'As calorias devem estar entre 0 e 1000 kcal por 100 g.',
    );
  }

  if (
    carbsPer100g === null ||
    carbsPer100g < 0 ||
    carbsPer100g > 100
  ) {
    errors.push(
      'Os carboidratos devem estar entre 0 e 100 g por 100 g.',
    );
  }

  if (
    proteinPer100g === null ||
    proteinPer100g < 0 ||
    proteinPer100g > 100
  ) {
    errors.push(
      'As proteínas devem estar entre 0 e 100 g por 100 g.',
    );
  }

  if (
    fatPer100g === null ||
    fatPer100g < 0 ||
    fatPer100g > 100
  ) {
    errors.push(
      'As gorduras devem estar entre 0 e 100 g por 100 g.',
    );
  }

  if (errors.length > 0) {
    return { errors };
  }

  return {
    errors: [],
    data: {
      name,
      caloriesPer100g: caloriesPer100g!,
      carbsPer100g: carbsPer100g!,
      proteinPer100g: proteinPer100g!,
      fatPer100g: fatPer100g!,
    },
  };
}

function parseFoodId(
  rawId: string,
): number | null {
  const foodId = Number(rawId);

  if (
    !Number.isInteger(foodId) ||
    foodId <= 0
  ) {
    return null;
  }

  return foodId;
}

foodRouter.get(
  '/',
  requireAuth,
  async (req, res) => {
    try {
      const search = String(
        req.query.search ?? '',
      ).trim();

      const foods = await prisma.food.findMany({
        where: {
          userId: req.userId!,
          name: {
            contains: search,
          },
        },
        take: 50,
        orderBy: {
          name: 'asc',
        },
      });

      return res.json(foods);
    } catch (error) {
      console.error(
        'Erro ao listar alimentos:',
        error,
      );

      return res.status(500).json({
        error:
          'Não foi possível carregar os alimentos.',
      });
    }
  },
);

foodRouter.post(
  '/',
  requireAuth,
  async (req, res) => {
    try {
      const validation = validateFoodInput(
        req.body,
      );

      if (!validation.data) {
        return res.status(400).json({
          error: 'Dados do alimento inválidos.',
          details: validation.errors,
        });
      }

      const food = await prisma.food.create({
        data: {
          ...validation.data,
          userId: req.userId!,
        },
      });

      return res.status(201).json(food);
    } catch (error) {
      console.error(
        'Erro ao cadastrar alimento:',
        error,
      );

      return res.status(500).json({
        error:
          'Não foi possível cadastrar o alimento.',
      });
    }
  },
);

async function updateFood(
  req: Request,
  res: Response,
) {
  try {
    const foodId = parseFoodId(req.params.id);

    if (!foodId) {
      return res.status(400).json({
        error: 'ID do alimento inválido.',
      });
    }

    const validation = validateFoodInput(
      req.body,
    );

    if (!validation.data) {
      return res.status(400).json({
        error: 'Dados do alimento inválidos.',
        details: validation.errors,
      });
    }

    const existingFood =
      await prisma.food.findFirst({
        where: {
          id: foodId,
          userId: req.userId!,
        },
      });

    if (!existingFood) {
      return res.status(404).json({
        error: 'Alimento não encontrado.',
      });
    }

    const updatedFood =
      await prisma.food.update({
        where: {
          id: foodId,
        },
        data: validation.data,
      });

    return res.json(updatedFood);
  } catch (error) {
    console.error(
      'Erro ao alterar alimento:',
      error,
    );

    return res.status(500).json({
      error:
        'Não foi possível alterar o alimento.',
    });
  }
}

foodRouter.put(
  '/:id',
  requireAuth,
  updateFood,
);

foodRouter.patch(
  '/:id',
  requireAuth,
  updateFood,
);

foodRouter.delete(
  '/:id',
  requireAuth,
  async (req, res) => {
    try {
      const foodId = parseFoodId(req.params.id);

      if (!foodId) {
        return res.status(400).json({
          error: 'ID do alimento inválido.',
        });
      }

      const existingFood =
        await prisma.food.findFirst({
          where: {
            id: foodId,
            userId: req.userId!,
          },
        });

      if (!existingFood) {
        return res.status(404).json({
          error: 'Alimento não encontrado.',
        });
      }

      const mealRelations =
        await prisma.mealFood.count({
          where: {
            foodId,
          },
        });

      if (mealRelations > 0) {
        return res.status(409).json({
          error:
            'Este alimento está sendo utilizado em uma refeição e não pode ser excluído.',
        });
      }

      await prisma.food.delete({
        where: {
          id: foodId,
        },
      });

      return res.status(204).send();
    } catch (error) {
      console.error(
        'Erro ao excluir alimento:',
        error,
      );

      return res.status(500).json({
        error:
          'Não foi possível excluir o alimento.',
      });
    }
  },
);
