import { Request, Response } from 'express';
import prisma from '../db';
import { AuthRequest } from '../middleware/auth.middleware';

export const placeOrder = async (req: AuthRequest, res: Response) => {
  try {
    const retailer_id = req.user.user_id;
    const { items, paymentMethod } = req.body; 
    // items: [{ medicine_id, wholesaler_id, quantity, price, discount, scheme }]

    // 1. Calculate Total Amount
    let total_amount = 0;
    for (const item of items) {
      const discountedPrice = item.price - (item.price * (item.discount / 100));
      total_amount += discountedPrice * item.quantity;
    }

    const advance_amount = total_amount * 0.5;

    // 2. Create the unified Order
    const order = await prisma.order.create({
      data: {
        retailer_id,
        total_amount,
        status: 'PENDING'
      }
    });

    // 3. Create Order Items
    const orderItemsData = items.map((item: any) => ({
      order_id: order.order_id,
      medicine_id: item.medicine_id,
      wholesaler_id: item.wholesaler_id,
      quantity: item.quantity,
      price_at_time: item.price,
      discount_at_time: item.discount,
      scheme_at_time: item.scheme
    }));

    await prisma.orderItem.createMany({ data: orderItemsData });

    // 4. Create Payment Intent (Simulated 50% advance)
    const payment = await prisma.payment.create({
      data: {
        order_id: order.order_id,
        user_id: retailer_id,
        amount: advance_amount,
        method: paymentMethod,
        status: 'COMPLETED' // MOCK: Auto Complete for simulation
      }
    });

    // 5. Update Order Status after advance payment
    await prisma.order.update({
      where: { order_id: order.order_id },
      data: { status: 'CONFIRMED' }
    });

    // 6. Notification Simulation
    const uniqueWholesalers = [...new Set(items.map((i: any) => i.wholesaler_id))];
    uniqueWholesalers.forEach(wid => {
      console.log(`\n--- WHATSAPP NOTIFICATION ---`);
      console.log(`To Wholesaler ID: ${wid}`);
      console.log(`New Order Received | Order ID: ${order.order_id}`);
      console.log(`Action Required: Accept or Reject`);
      console.log(`-----------------------------\n`);
    });

    res.status(201).json({ message: 'Order placed successfully', order, advance_paid: advance_amount });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error processing order' });
  }
};

export const getOrders = async (req: AuthRequest, res: Response) => {
  try {
    const { user_id, role } = req.user;

    let orders;
    if (role === 'RETAILER') {
      orders = await prisma.order.findMany({
        where: { retailer_id: user_id },
        include: { orderItems: { include: { medicine: true, wholesaler: { select: { name: true } } } } }
      });
    } else if (role === 'WHOLESALER') {
      orders = await prisma.order.findMany({
        where: {
          orderItems: { some: { wholesaler_id: user_id } }
        },
        include: { orderItems: { where: { wholesaler_id: user_id }, include: { medicine: true } } }
      });
    } else {
      orders = await prisma.order.findMany();
    }

    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: 'Server error fetching orders' });
  }
};

export const updateOrderStatus = async (req: AuthRequest, res: Response) => {
  try {
    const { order_id } = req.params;
    const { status } = req.body;

    const order = await prisma.order.update({
      where: { order_id },
      data: { status }
    });

    res.json(order);
  } catch (error) {
    res.status(500).json({ error: 'Server error updating order status' });
  }
};
