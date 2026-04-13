import { Request, Response } from 'express';
import prisma from '../db';
import { hashPassword, comparePassword } from '../utils/hash';
import { generateToken } from '../utils/token';

export const register = async (req: Request, res: Response) => {
  try {
    const { name, role, phone, email, password } = req.body;

    const existingUser = await prisma.user.findFirst({
      where: { OR: [{ email }, { phone }] }
    });

    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    const hashedPassword = await hashPassword(password);

    const user = await prisma.user.create({
      data: {
        name,
        role,
        phone,
        email,
        password: hashedPassword
      }
    });

    const token = generateToken({ user_id: user.user_id, role: user.role });

    res.status(201).json({ token, user: { user_id: user.user_id, name: user.name, role: user.role } });
  } catch (error) {
    res.status(500).json({ error: 'Server error during registration' });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    const isMatch = await comparePassword(password, user.password);

    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    const token = generateToken({ user_id: user.user_id, role: user.role });

    res.json({ token, user: { user_id: user.user_id, name: user.name, role: user.role } });
  } catch (error) {
    res.status(500).json({ error: 'Server error during login' });
  }
};
