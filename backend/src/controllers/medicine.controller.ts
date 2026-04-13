import { Request, Response } from 'express';
import prisma from '../db';
import { AuthRequest } from '../middleware/auth.middleware';

export const searchMedicines = async (req: Request, res: Response) => {
  try {
    const { query, category, sort } = req.query;

    let whereClause: any = {};
    
    if (query) {
      whereClause.OR = [
        { name: { contains: String(query), mode: 'insensitive' } },
        { brand: { contains: String(query), mode: 'insensitive' } },
        { salt: { contains: String(query), mode: 'insensitive' } }
      ];
    }

    if (category) {
      whereClause.category = String(category);
    }

    const medicines = await prisma.medicine.findMany({
      where: whereClause,
      include: {
        stocks: {
          include: {
            wholesaler: {
              select: { name: true, phone: true }
            }
          }
        }
      }
    });

    res.json(medicines);
  } catch (error) {
    res.status(500).json({ error: 'Server error fetching medicines' });
  }
};

export const addMedicine = async (req: Request, res: Response) => {
  try {
    const { name, brand, salt, category } = req.body;
    const medicine = await prisma.medicine.create({
      data: { name, brand, salt, category }
    });
    res.status(201).json(medicine);
  } catch (error) {
    res.status(500).json({ error: 'Error adding medicine' });
  }
};

export const updateStock = async (req: AuthRequest, res: Response) => {
  try {
    const wholesaler_id = req.user.user_id;
    const { medicine_id, price, discount, scheme, quantity } = req.body;

    const stock = await prisma.stock.upsert({
      where: {
        wholesaler_id_medicine_id: {
          wholesaler_id,
          medicine_id
        }
      },
      update: { price, discount, scheme, quantity },
      create: { wholesaler_id, medicine_id, price, discount, scheme, quantity }
    });

    res.json(stock);
  } catch (error) {
    res.status(500).json({ error: 'Error updating stock' });
  }
};
