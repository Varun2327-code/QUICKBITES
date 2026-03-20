const Order = require('../models/Order');
const User = require('../models/User');
const axios = require('axios');

// Create new order
exports.createOrder = async (req, res) => {
  try {
    const {
      items,
      restaurantName,
      restaurantImage,
      restaurant,
      deliveryAddress,
      subtotal,
      deliveryFee,
      taxes,
      discount,
      total,
      paymentMethod,
      instructions,
      estimatedDeliveryTime,
      deliveryDistance,
      deliveryDuration
    } = req.body;

    const customerId = req.user._id;

    console.log('🔔 Creating order for customer:', customerId);
    console.log('📦 Restaurant ID:', restaurant);

    // Validation
    if (!items || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Order must contain at least one item'
      });
    }

    if (!restaurant) {
      return res.status(400).json({
        success: false,
        message: 'Restaurant ID is required'
      });
    }

    if (!deliveryAddress || !deliveryAddress.street || !deliveryAddress.city) {
      return res.status(400).json({
        success: false,
        message: 'Valid delivery address is required'
      });
    }

    // Generate unique order number
    const orderNumber = `ORD${Date.now()}${Math.floor(Math.random() * 1000)}`;

    // ✅ FIXED: Create order with STRING customization
    const order = new Order({
      customer: customerId,
      items: items.map(item => {
        // ✅ Ensure customization is STRING or empty string
        let customizationStr = '';
        if (item.customization) {
          if (Array.isArray(item.customization)) {
            customizationStr = item.customization.join(', ');
          } else if (typeof item.customization === 'object') {
            customizationStr = JSON.stringify(item.customization);
          } else {
            customizationStr = String(item.customization);
          }
        }

        return {
          menuItem: item.menuItem || null,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          image: item.image || 'placeholder.jpg',
          customization: customizationStr // ✅ Always STRING
        };
      }),
      restaurant: restaurant,
      restaurantName: restaurantName,
      restaurantImage: restaurantImage || 'placeholder.jpg',
      deliveryAddress: deliveryAddress,
      subtotal: subtotal || 0,
      deliveryFee: deliveryFee || 0,
      taxes: taxes || 0,
      discount: discount || 0,
      total: total || 0,
      paymentMethod: paymentMethod || 'COD',
      instructions: instructions || '',
      estimatedDeliveryTime: estimatedDeliveryTime || new Date(Date.now() + 30 * 60000),
      deliveryDistance: deliveryDistance || 0,
      deliveryDuration: deliveryDuration || 30,
      status: 'Pending',
      paymentStatus: paymentMethod === 'COD' ? 'Pending' : 'Paid',
      orderNumber: orderNumber
    });

    await order.save();
    console.log('✅ Order created successfully:', order._id);

    // Send order to Restaurant Backend
    const RESTAURANT_BACKEND_URL = process.env.RESTAURANT_BACKEND_URL || 'http://localhost:5001';

    try {
      await axios.post(`${RESTAURANT_BACKEND_URL}/api/orders/receive`, {
        orderId: order._id.toString(),
        orderNumber: orderNumber,
        customerId: customerId.toString(),
        customerName: req.user.name || 'Customer',
        customerPhone: req.user.phone || '',
        restaurantId: restaurant,
        items: items,
        deliveryAddress: deliveryAddress,
        subtotal: subtotal,
        deliveryFee: deliveryFee,
        taxes: taxes,
        total: total,
        paymentMethod: paymentMethod,
        instructions: instructions,
        orderTime: new Date()
      });

      console.log('✅ Order notification sent to restaurant backend');
    } catch (notifyError) {
      console.error('⚠️ Failed to notify restaurant:', notifyError.message);
    }

    res.status(201).json({
      success: true,
      message: 'Order placed successfully',
      data: order
    });
  } catch (error) {
    console.error('❌ Create order error:', error);
    
    let errorMessage = 'Error creating order';
    if (error.name === 'ValidationError') {
      errorMessage = Object.values(error.errors).map(e => e.message).join(', ');
    }
    
    res.status(500).json({
      success: false,
      message: errorMessage,
      error: error.message
    });
  }
};



// Get all orders for logged-in customer
exports.getMyOrders = async (req, res) => {
  try {
    const customerId = req.user.id;
    const { status, limit = 20, page = 1 } = req.query;

    const query = { customer: customerId };
    if (status && status !== 'All') {
      query.status = status;
    }

    const skip = (page - 1) * limit;
    const orders = await Order.find(query)
      .sort({ orderTime: -1 })
      .limit(parseInt(limit))
      .skip(skip);

    const total = await Order.countDocuments(query);

    res.status(200).json({
      success: true,
      data: orders,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Get orders error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching orders',
      error: error.message
    });
  }
};

// Get single order details
exports.getOrderById = async (req, res) => {
  try {
    const { orderId } = req.params;
    const customerId = req.user.id;

    const order = await Order.findOne({
      _id: orderId,
      customer: customerId
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    res.status(200).json({
      success: true,
      data: order
    });

  } catch (error) {
    console.error('Get order error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching order',
      error: error.message
    });
  }
};

// Cancel order
exports.cancelOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { reason } = req.body;
    const customerId = req.user.id;

    const order = await Order.findOne({
      _id: orderId,
      customer: customerId
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    if (['Delivered', 'Cancelled'].includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: 'This order cannot be cancelled'
      });
    }

    order.status = 'Cancelled';
    order.cancellationReason = reason || 'Cancelled by customer';
    order.cancelledAt = new Date();
    order.cancelledBy = 'Customer';

    await order.save();

    res.status(200).json({
      success: true,
      message: 'Order cancelled successfully',
      data: order
    });

  } catch (error) {
    console.error('Cancel order error:', error);
    res.status(500).json({
      success: false,
      message: 'Error cancelling order',
      error: error.message
    });
  }
};

// Add rating and review
exports.rateOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { rating, review } = req.body;
    const customerId = req.user.id;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be between 1 and 5'
      });
    }

    const order = await Order.findOne({
      _id: orderId,
      customer: customerId
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    if (order.status !== 'Delivered') {
      return res.status(400).json({
        success: false,
        message: 'Can only rate delivered orders'
      });
    }

    order.rating = rating;
    order.review = review || '';
    order.reviewDate = new Date();

    await order.save();

    res.status(200).json({
      success: true,
      message: 'Rating submitted successfully',
      data: order
    });

  } catch (error) {
    console.error('Rate order error:', error);
    res.status(500).json({
      success: false,
      message: 'Error submitting rating',
      error: error.message
    });
  }
};

// Update order status (called by restaurant backend)
exports.updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, acceptedAt, rejectedAt, rejectionReason } = req.body;

    const updateData = { status };
    if (acceptedAt) updateData.acceptedAt = acceptedAt;
    if (rejectedAt) updateData.rejectedAt = rejectedAt;
    if (rejectionReason) updateData.rejectionReason = rejectionReason;

    const order = await Order.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true }
    );

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    res.json({
      success: true,
      data: order,
      message: 'Order status updated successfully'
    });

  } catch (error) {
    console.error('updateOrderStatus error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update order status'
    });
  }
};

module.exports = {
  createOrder: exports.createOrder,
  getMyOrders: exports.getMyOrders,
  getOrderById: exports.getOrderById,
  cancelOrder: exports.cancelOrder,
  rateOrder: exports.rateOrder,
  updateOrderStatus: exports.updateOrderStatus
};
