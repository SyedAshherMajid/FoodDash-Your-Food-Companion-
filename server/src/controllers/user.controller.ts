import { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import { AppError } from '../utils/AppError';
import { User } from '../models/User';
import { Order } from '../models/Order';
import { Restaurant } from '../models/Restaurant';
import { Transaction } from '../models/Transaction';

export const getProfile = catchAsync(async (req: Request, res: Response) => {
  const user = await User.findById(req.user?.id);
  
  if (!user) {
    throw new AppError('User not found', 404);
  }

  res.status(200).json({
    success: true,
    data: user,
  });
});

export const updateProfile = catchAsync(async (req: Request, res: Response) => {
  const updatedUser = await User.findByIdAndUpdate(
    req.user?.id,
    req.body,
    { new: true, runValidators: true }
  );

  res.status(200).json({
    success: true,
    data: updatedUser,
  });
});

export const addAddress = catchAsync(async (req: Request, res: Response) => {
  const user = await User.findById(req.user?.id);
  if (!user) throw new AppError('User not found', 404);

  if (req.body.isDefault) {
    user.addresses.forEach((addr: any) => { addr.isDefault = false; });
  } else if (user.addresses.length === 0) {
    req.body.isDefault = true;
  }

  user.addresses.push(req.body);
  await user.save();

  res.status(200).json({
    success: true,
    data: user.addresses,
  });
});

export const getAllUsers = catchAsync(async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const skip = (page - 1) * limit;
  const search = req.query.search as string;

  const filter: Record<string, any> = {};
  if (req.query.role) filter.role = req.query.role;
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort('-createdAt').skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: users,
    total,
    page,
    pages: Math.ceil(total / limit),
  });
});

export const adminUpdateUser = catchAsync(async (req: Request, res: Response) => {
  const allowedFields = ['role', 'isActive'];
  const updates: Record<string, any> = {};
  allowedFields.forEach(field => {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  });

  const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });

  if (!user) throw new AppError('User not found', 404);

  res.status(200).json({ success: true, data: user });
});

export const toggleFavourite = catchAsync(async (req: Request, res: Response) => {
  const { restaurantId } = req.params;
  const user = await User.findById(req.user?.id);
  
  if (!user) throw new AppError('User not found', 404);

  const index = user.favourites.indexOf(restaurantId as any);
  if (index > -1) {
    user.favourites.splice(index, 1);
  } else {
    user.favourites.push(restaurantId as any);
  }

  await user.save();

  res.status(200).json({
    success: true,
    data: user.favourites,
  });
});

export const getAdminStats = catchAsync(async (_req: Request, res: Response) => {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

  const [
    totalUsers, totalRestaurants, totalOrders,
    monthOrders, lastMonthOrders,
    revenueAgg, monthRevenueAgg,
    pendingWithdrawals, usersByRole,
  ] = await Promise.all([
    User.countDocuments(),
    Restaurant.countDocuments(),
    Order.countDocuments(),
    Order.countDocuments({ createdAt: { $gte: startOfMonth } }),
    Order.countDocuments({ createdAt: { $gte: startOfLastMonth, $lte: endOfLastMonth } }),
    Order.aggregate([{ $match: { status: 'delivered' } }, { $group: { _id: null, total: { $sum: '$total' } } }]),
    Order.aggregate([{ $match: { status: 'delivered', createdAt: { $gte: startOfMonth } } }, { $group: { _id: null, total: { $sum: '$total' } } }]),
    Transaction.countDocuments({ type: 'debit', status: 'pending' }),
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
  ]);

  // Last 6 months revenue
  const monthlyRevenue = await Promise.all(
    Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
      const end = new Date(d.getFullYear(), d.getMonth() + 1, 0);
      return Order.aggregate([
        { $match: { status: 'delivered', createdAt: { $gte: d, $lte: end } } },
        { $group: { _id: null, total: { $sum: '$total' } } },
      ]).then(r => ({
        month: d.toLocaleString('default', { month: 'short' }),
        revenue: r[0]?.total || 0,
        orders: 0,
      }));
    })
  );
  // Monthly order counts
  await Promise.all(
    Array.from({ length: 6 }, async (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
      const end = new Date(d.getFullYear(), d.getMonth() + 1, 0);
      monthlyRevenue[i].orders = await Order.countDocuments({ createdAt: { $gte: d, $lte: end } });
    })
  );

  res.status(200).json({
    success: true,
    data: {
      totalUsers, totalRestaurants, totalOrders, monthOrders, lastMonthOrders,
      totalRevenue: revenueAgg[0]?.total || 0,
      monthRevenue: monthRevenueAgg[0]?.total || 0,
      pendingWithdrawals, usersByRole, monthlyRevenue,
    },
  });
});
