const express = require('express');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const MenuItem = require('../models/MenuItem');

const router = express.Router();

// Helper to calculate total amount based on menu item prices and quantities
async function calculateTotalAmount(items) {
  const ids = items.map((it) => it.menuItem);

  const menuItems = await MenuItem.find({ _id: { $in: ids } }).lean();
  const priceMap = new Map(menuItems.map((m) => [m._id.toString(), m.price]));

  let total = 0;
  for (const { menuItem, quantity } of items) {
    const price = priceMap.get(menuItem.toString());
    if (typeof price !== 'number') continue;
    total += price * quantity;
  }

  return total;
}

// POST /api/orders - create a new order
router.post('/', async (req, res) => {
  try {
    const { userId, items, paymentMethod } = req.body;

    if (!userId || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'userId and items are required' });
    }

    const normalizedItems = items.map((it) => ({
      menuItem: new mongoose.Types.ObjectId(it.menuItem),
      quantity: it.quantity,
    }));

    const totalAmount = await calculateTotalAmount(normalizedItems);

    if (totalAmount <= 0) {
      return res.status(400).json({ message: 'Total amount must be greater than 0' });
    }

    const order = new Order({
      userId: new mongoose.Types.ObjectId(userId),
      items: normalizedItems,
      totalAmount,
      status: 'Pending',
      paymentMethod: paymentMethod || 'wallet',
    });

    const saved = await order.save();
    const populated = await saved.populate('items.menuItem');

    // Emit newOrder event via Socket.io
    const io = req.app.get('io');
    if (io) {
      io.emit('newOrder', populated);
    }

    res.status(201).json(populated);
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({ message: 'Failed to create order' });
  }
});

// GET /api/orders/active - fetch all non-completed orders
router.get('/active', async (req, res) => {
  try {
    const orders = await Order.find({ status: { $ne: 'Completed' } })
      .populate('items.menuItem')
      .sort({ createdAt: -1 });

    res.json(orders);
  } catch (error) {
    console.error('Error fetching active orders:', error);
    res.status(500).json({ message: 'Failed to fetch active orders' });
  }
});

// PUT /api/orders/:id/status - update order status
router.put('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const allowedStatuses = ['Pending', 'Cooking', 'Ready', 'Completed'];
    if (!status || !allowedStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const updated = await Order.findByIdAndUpdate(
      id,
      { status },
      { new: true },
    ).populate('items.menuItem');

    if (!updated) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Emit orderStatusUpdated event
    const io = req.app.get('io');
    if (io) {
      io.emit('orderStatusUpdated', updated);
    }

    res.json(updated);
  } catch (error) {
    console.error('Error updating order status:', error);
    res.status(500).json({ message: 'Failed to update order status' });
  }
});

// GET /api/orders/:userId - get order history for a specific student
router.get('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const orders = await Order.find({ userId })
      .populate('items.menuItem')
      .sort({ createdAt: -1 });

    res.json(orders);
  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(500).json({ message: 'Failed to fetch orders' });
  }
});

module.exports = router;

