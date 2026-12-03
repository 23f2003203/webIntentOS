const Workflow = require('../models/Workflow');
const Product = require('../models/Product');
const Flight = require('../models/Flight');
const Hotel = require('../models/Hotel');
const User = require('../models/User');
const Approval = require('../models/Approval');
const { compiledWorkflowGraph, updateStepStatus, syncWorkflow } = require('./graph');
const { createApprovalRequest, validateApprovalForExecution } = require('../services/approvalService');
const { getOrCreateWallet } = require('../services/walletService');
const { invokeTool } = require('../tools/registry');
const { createConfirmedOrder } = require('../tools/shoppingTools');
const { createConfirmedFlightBooking } = require('../tools/flightTools');
const { createConfirmedHotelBooking } = require('../tools/hotelTools');
const verificationService = require('../services/verificationService');
const { recordAudit } = require('../services/auditService');
const { createNotification } = require('../services/notificationService');
const { emitToUser } = require('../services/socketService');
const { generateReferenceId } = require('../utils/idempotency');

async function startIntentWorkflow({ userId, rawIntent, clarificationContext = {} }) {
  const user = await User.findById(userId).lean();
  const workflow = await Workflow.create({
    userId,
    name: rawIntent.length > 50 ? `${rawIntent.slice(0, 50)}...` : rawIntent,
    originalIntent: rawIntent,
    status: 'Created',
    currentStep: 'Intent Received',
    startedAt: new Date(),
  });

  await recordAudit({
    userId,
    workflowId: workflow._id,
    agent: 'Supervisor',
    action: 'INTENT_SUBMITTED',
    status: 'INFO',
    description: `User submitted intent: "${rawIntent}"`,
  });

  await compiledWorkflowGraph.invoke(
    {
      workflowId: workflow._id.toString(),
      userId: userId.toString(),
      rawIntent,
      userSettings: user?.settings || {},
      clarificationContext,
    },
    { configurable: { thread_id: workflow._id.toString() } }
  );

  return Workflow.findById(workflow._id).lean();
}

async function resumeWithClarification({ userId, workflowId, clarificationContext }) {
  const workflow = await Workflow.findOne({ _id: workflowId, userId });
  if (!workflow) {
    const err = new Error('Workflow not found');
    err.statusCode = 404;
    throw err;
  }

  const user = await User.findById(userId).lean();
  workflow.version += 1;
  await workflow.save();

  await compiledWorkflowGraph.invoke(
    {
      workflowId: workflow._id.toString(),
      userId: userId.toString(),
      rawIntent: workflow.originalIntent,
      userSettings: user?.settings || {},
      clarificationContext,
    },
    { configurable: { thread_id: `${workflow._id.toString()}_v${workflow.version}` } }
  );

  return Workflow.findById(workflow._id).lean();
}

async function requestWorkflowSelectionApproval({ userId, workflowId, type, itemId, options = {} }) {
  const workflow = await Workflow.findOne({ _id: workflowId, userId });
  if (!workflow) {
    const err = new Error('Workflow not found');
    err.statusCode = 404;
    throw err;
  }

  if (type === 'ADD_TO_CART') {
    const product = await Product.findById(itemId).lean();
    if (!product) throw new Error('Product not found');
    const quantity = Number(options.quantity) || 1;
    return createApprovalRequest({
      userId,
      workflowId,
      category: 'IMPORTANT_DECISION',
      agentName: 'Shopping Agent',
      actionType: 'ADD_TO_CART',
      title: `Add ${product.name} to Cart`,
      description: `Confirm adding ${quantity}x ${product.name} (₹${product.price.toLocaleString('en-IN')}) to your shopping cart.`,
      exactParameters: { productId: product._id.toString(), quantity, unitPrice: product.price },
      itemSummary: `${product.name} (${product.brand})`,
      providerOrMerchant: 'WebIntentOS Store (Simulated)',
      amount: product.price * quantity,
      riskLevel: 'LOW',
    });
  }

  if (type === 'SELECT_FLIGHT') {
    const flight = await Flight.findById(itemId).lean();
    if (!flight) throw new Error('Flight not found');
    const passengers = Number(options.passengers) || workflow.parsedIntent?.entities?.passengers || 2;
    const travelDate = options.travelDate || workflow.parsedIntent?.entities?.travelDate || 'Next Available';
    const totalFlightCost = flight.price * passengers;

    return createApprovalRequest({
      userId,
      workflowId,
      category: 'IMPORTANT_DECISION',
      agentName: 'Flight Agent',
      actionType: 'SELECT_FLIGHT',
      title: `Select Flight ${flight.airline} (${flight.flightNumber})`,
      description: `Confirm selecting ${flight.airline} ${flight.flightNumber} (${flight.fromCity} → ${flight.toCity}, ${flight.departureTime}-${flight.arrivalTime}) for ${passengers} passenger(s).`,
      exactParameters: {
        flightId: flight._id.toString(),
        airline: flight.airline,
        flightNumber: flight.flightNumber,
        fromCity: flight.fromCity,
        toCity: flight.toCity,
        passengers,
        travelDate,
        fareType: flight.fareType,
        baggageAllowance: flight.baggageAllowance,
        unitPrice: flight.price,
        totalFlightCost,
      },
      itemSummary: `${flight.airline} ${flight.flightNumber} • ${flight.fromCode}→${flight.toCode} • ${passengers} pax`,
      providerOrMerchant: `${flight.airline} (Simulated)`,
      amount: totalFlightCost,
      riskLevel: 'MEDIUM',
    });
  }

  if (type === 'SELECT_HOTEL') {
    const hotel = await Hotel.findById(itemId).lean();
    if (!hotel) throw new Error('Hotel not found');
    const nights = Number(options.nights) || workflow.parsedIntent?.entities?.nights || 3;
    const guests = Number(options.guests) || workflow.parsedIntent?.entities?.guests || 2;
    const roomType = options.roomType || hotel.roomTypes?.[0]?.name || 'Standard Room';
    const nightRate = hotel.roomTypes?.find((r) => r.name === roomType)?.pricePerNight || hotel.pricePerNight;
    const totalHotelCost = nightRate * nights;

    return createApprovalRequest({
      userId,
      workflowId,
      category: 'IMPORTANT_DECISION',
      agentName: 'Hotel Agent',
      actionType: 'SELECT_HOTEL',
      title: `Select Hotel ${hotel.name}`,
      description: `Confirm selecting ${hotel.name} (${roomType}) for ${nights} night(s), ${guests} guest(s). ${hotel.cancellationPolicy}.`,
      exactParameters: {
        hotelId: hotel._id.toString(),
        hotelName: hotel.name,
        city: hotel.city,
        nights,
        guests,
        roomType,
        nightRate,
        totalHotelCost,
        cancellationPolicy: hotel.cancellationPolicy,
      },
      itemSummary: `${hotel.name} • ${nights} nights • ${roomType}`,
      providerOrMerchant: `${hotel.name}`,
      amount: totalHotelCost,
      riskLevel: 'MEDIUM',
    });
  }

  const err = new Error(`Unsupported selection approval type: ${type}`);
  err.statusCode = 400;
  throw err;
}

async function prepareTravelPaymentApproval({ userId, workflowId }) {
  const workflow = await Workflow.findOne({ _id: workflowId, userId });
  if (!workflow) {
    const err = new Error('Workflow not found');
    err.statusCode = 404;
    throw err;
  }

  const flightSel = workflow.selections?.flight || null;
  const hotelSel = workflow.selections?.hotel || null;

  if (!flightSel && !hotelSel) {
    const err = new Error('Please select and approve at least a flight or hotel first.');
    err.statusCode = 400;
    throw err;
  }

  const flightCost = flightSel ? Number(flightSel.totalFlightCost) : 0;
  const hotelCost = hotelSel ? Number(hotelSel.totalHotelCost) : 0;
  const totalAmount = flightCost + hotelCost;

  const wallet = await getOrCreateWallet(userId);

  let steps = updateStepStatus(workflow.steps, 'payment_authorization', 'Awaiting Approval', {
    totalAmount,
    walletBalance: wallet.balance,
    sufficient: wallet.balance >= totalAmount,
  });

  await syncWorkflow(workflowId, userId, {
    steps,
    currentStep: 'Payment Authorization',
    status: 'Awaiting Approval',
  });

  const summaryParts = [];
  if (flightSel) summaryParts.push(`Flight ${flightSel.flightNumber} (₹${flightCost.toLocaleString('en-IN')})`);
  if (hotelSel) summaryParts.push(`Hotel ${hotelSel.hotelName} (₹${hotelCost.toLocaleString('en-IN')})`);

  const approval = await createApprovalRequest({
    userId,
    workflowId,
    category: 'CONSEQUENTIAL_ACTION',
    agentName: 'Payment Agent',
    actionType: 'EXECUTE_PAYMENT',
    title: `Authorize Simulated Payment of ₹${totalAmount.toLocaleString('en-IN')}`,
    description: `Confirm simulated Demo Wallet debit and booking confirmation for: ${summaryParts.join(' + ')}.`,
    exactParameters: {
      paymentType: 'TRAVEL_PACKAGE',
      flightSelection: flightSel,
      hotelSelection: hotelSel,
      totalAmount,
      insufficientBalance: wallet.balance < totalAmount,
      shortfall: wallet.balance < totalAmount ? totalAmount - wallet.balance : 0,
    },
    itemSummary: summaryParts.join(' + '),
    providerOrMerchant: 'WebIntentOS Demo Wallet & Simulated Travel Desk',
    amount: totalAmount,
    riskLevel: 'HIGH',
  });

  if (wallet.balance < totalAmount) {
    await createNotification({
      userId,
      workflowId,
      type: 'PAYMENT_FAILED',
      title: 'Insufficient Demo Wallet Balance',
      message: `Payment of ₹${totalAmount.toLocaleString('en-IN')} exceeds your Demo Wallet balance (₹${wallet.balance.toLocaleString('en-IN')}). Add demo funds to authorize.`,
    });
  }

  return approval;
}

async function executeApprovedAction({ userId, approvalId }) {
  const { approval, workflow } = await validateApprovalForExecution(userId, approvalId);

  if (approval.status === 'Executed') {
    return { approval, workflow, alreadyExecuted: true };
  }

  approval.status = 'Approved';
  approval.decidedAt = new Date();
  await approval.save();

  await recordAudit({
    userId,
    workflowId: workflow._id,
    agent: approval.agentName,
    action: `APPROVAL_GRANTED_${approval.actionType}`,
    status: 'INFO',
    description: `User approved: ${approval.title}`,
    metadata: { approvalId: approval._id, amount: approval.amount },
  });

  try {
    let executionResult = null;
    let steps = [...workflow.steps];

    if (approval.actionType === 'ADD_TO_CART') {
      const { productId, quantity } = approval.exactParameters;
      await invokeTool('add_to_cart', { userId, productId, quantity }, { approved: true });
      const verification = await verificationService.verifyCartItem(userId, productId, quantity);
      if (!verification.verified) {
        throw new Error(`Verification failed: ${verification.reason}`);
      }

      steps = updateStepStatus(steps, 'user_approval', 'Completed', { approvedAction: 'ADD_TO_CART' });
      steps = updateStepStatus(steps, 'execution', 'Completed', verification.details);
      steps = updateStepStatus(steps, 'verification', 'Completed', { verified: true, ...verification.details });
      steps = updateStepStatus(steps, 'completed', 'Completed', { message: 'Cart updated and verified' });

      await syncWorkflow(workflow._id, userId, {
        steps,
        status: 'Completed',
        currentStep: 'Completed',
        completedAt: new Date(),
        finalResult: {
          type: 'CART_UPDATED',
          verification: verification.details,
          summary: `Verified ${approval.itemSummary} is now in your Shopping Cart.`,
        },
      });

      executionResult = { verified: true, cart: verification.details };
    } else if (approval.actionType === 'SELECT_FLIGHT') {
      const selections = { ...(workflow.selections || {}), flight: approval.exactParameters };
      await syncWorkflow(workflow._id, userId, { selections });

      // Check if workflow also needs hotel selection or can prepare payment
      const needsHotel = workflow.selectedAgents.includes('Hotel Agent') && !selections.hotel;
      if (!needsHotel) {
        const paymentApproval = await prepareTravelPaymentApproval({ userId, workflowId: workflow._id });
        executionResult = { selectedFlight: approval.exactParameters, nextApprovalId: paymentApproval._id };
      } else {
        executionResult = {
          selectedFlight: approval.exactParameters,
          nextStep: 'Please select your preferred hotel to calculate total trip cost.',
        };
      }
    } else if (approval.actionType === 'SELECT_HOTEL') {
      const selections = { ...(workflow.selections || {}), hotel: approval.exactParameters };
      await syncWorkflow(workflow._id, userId, { selections });

      const needsFlight = workflow.selectedAgents.includes('Flight Agent') && !selections.flight;
      if (!needsFlight) {
        const paymentApproval = await prepareTravelPaymentApproval({ userId, workflowId: workflow._id });
        executionResult = { selectedHotel: approval.exactParameters, nextApprovalId: paymentApproval._id };
      } else {
        executionResult = {
          selectedHotel: approval.exactParameters,
          nextStep: 'Please select your preferred flight to calculate total trip cost.',
        };
      }
    } else if (approval.actionType === 'EXECUTE_PAYMENT') {
      const { paymentType, flightSelection, hotelSelection, items, totalAmount } = approval.exactParameters;
      const idempotencyKey = `approval_pay_${approval._id.toString()}`;
      const referenceId = generateReferenceId('PAY');

      const { wallet, transaction } = await invokeTool(
        'execute_simulated_payment',
        {
          userId,
          amount: Number(totalAmount || approval.amount),
          description: approval.itemSummary || approval.title,
          referenceId,
          workflowId: workflow._id,
          idempotencyKey,
          metadata: { approvalId: approval._id.toString(), paymentType },
        },
        { approved: true }
      );

      const paymentVerification = await verificationService.verifyPayment(
        userId,
        transaction.transactionId,
        Number(totalAmount || approval.amount)
      );
      if (!paymentVerification.verified) {
        throw new Error(`Payment verification failed: ${paymentVerification.reason}`);
      }

      const createdRecords = [];

      if (flightSelection) {
        const flightBooking = await createConfirmedFlightBooking({
          userId,
          workflowId: workflow._id,
          flightId: flightSelection.flightId,
          passengers: flightSelection.passengers,
          travelDate: flightSelection.travelDate,
          fareType: flightSelection.fareType,
          totalAmount: flightSelection.totalFlightCost,
          paymentTransactionId: transaction.transactionId,
        });
        const fv = await verificationService.verifyBooking(userId, flightBooking._id, transaction.transactionId);
        if (!fv.verified) throw new Error(`Flight booking verification failed: ${fv.reason}`);
        createdRecords.push({ kind: 'FLIGHT_BOOKING', ...fv.details, details: flightBooking.details });
      }

      if (hotelSelection) {
        const hotelBooking = await createConfirmedHotelBooking({
          userId,
          workflowId: workflow._id,
          hotelId: hotelSelection.hotelId,
          nights: hotelSelection.nights,
          guests: hotelSelection.guests,
          roomType: hotelSelection.roomType,
          totalAmount: hotelSelection.totalHotelCost,
          paymentTransactionId: transaction.transactionId,
        });
        const hv = await verificationService.verifyBooking(userId, hotelBooking._id, transaction.transactionId);
        if (!hv.verified) throw new Error(`Hotel booking verification failed: ${hv.reason}`);
        createdRecords.push({ kind: 'HOTEL_BOOKING', ...hv.details, details: hotelBooking.details });
      }

      if (paymentType === 'CART_ORDER' && Array.isArray(items)) {
        const order = await createConfirmedOrder({
          userId,
          workflowId: workflow._id,
          items,
          totalAmount: Number(totalAmount),
          paymentTransactionId: transaction.transactionId,
        });
        const ov = await verificationService.verifyOrder(userId, order._id, transaction.transactionId);
        if (!ov.verified) throw new Error(`Order verification failed: ${ov.reason}`);
        createdRecords.push({ kind: 'ORDER', ...ov.details });
      }

      steps = updateStepStatus(steps, 'user_approval', 'Completed', { approved: true });
      steps = updateStepStatus(steps, 'payment_authorization', 'Completed', {
        transactionId: transaction.transactionId,
        amount: transaction.amount,
      });
      steps = updateStepStatus(steps, 'execution', 'Completed', { recordsCreated: createdRecords.length });
      steps = updateStepStatus(steps, 'verification', 'Completed', {
        paymentVerified: true,
        recordsVerified: createdRecords.length,
        remainingWalletBalance: wallet.balance,
      });
      steps = updateStepStatus(steps, 'completed', 'Completed', { summary: 'All transactions and bookings verified' });

      await syncWorkflow(workflow._id, userId, {
        steps,
        status: 'Completed',
        currentStep: 'Completed',
        completedAt: new Date(),
        finalResult: {
          type: paymentType || 'PAYMENT_CONFIRMED',
          transactionId: transaction.transactionId,
          amountPaid: transaction.amount,
          remainingWalletBalance: wallet.balance,
          bookingsAndOrders: createdRecords,
          isSimulated: true,
        },
      });

      await createNotification({
        userId,
        workflowId: workflow._id,
        type: 'PAYMENT_SUCCESS',
        title: 'Simulated Payment Verified',
        message: `Paid ₹${transaction.amount.toLocaleString('en-IN')} (${transaction.transactionId}). Remaining balance: ₹${wallet.balance.toLocaleString('en-IN')}.`,
      });

      executionResult = {
        transactionId: transaction.transactionId,
        remainingWalletBalance: wallet.balance,
        createdRecords,
      };
    }

    approval.status = 'Executed';
    approval.executedAt = new Date();
    approval.executionResult = executionResult;
    await approval.save();

    emitToUser(userId, 'approval:update', approval);

    return {
      approval,
      workflow: await Workflow.findById(workflow._id).lean(),
      executionResult,
    };
  } catch (err) {
    approval.status = 'Failed';
    approval.executionResult = { error: err.message };
    await approval.save();

    emitToUser(userId, 'approval:update', approval);

    await recordAudit({
      userId,
      workflowId: workflow._id,
      agent: approval.agentName,
      action: `EXECUTION_FAILED_${approval.actionType}`,
      status: 'FAILED',
      description: err.message,
      metadata: { approvalId: approval._id },
    });

    if (err.code === 'INSUFFICIENT_BALANCE') {
      await createNotification({
        userId,
        workflowId: workflow._id,
        type: 'PAYMENT_FAILED',
        title: 'Payment Failed — Insufficient Balance',
        message: err.message,
      });
    }

    throw err;
  }
}

async function rejectApproval({ userId, approvalId, reason = 'Rejected by user' }) {
  const { approval, workflow } = await validateApprovalForExecution(userId, approvalId);

  approval.status = 'Rejected';
  approval.decidedAt = new Date();
  approval.rejectionReason = reason;
  await approval.save();

  const steps = updateStepStatus(workflow.steps, 'user_approval', 'Failed', null, `Rejected: ${reason}`);
  await syncWorkflow(workflow._id, userId, {
    steps,
    status: 'Paused',
    currentStep: 'Approval Rejected (Paused)',
  });

  await recordAudit({
    userId,
    workflowId: workflow._id,
    agent: approval.agentName,
    action: `APPROVAL_REJECTED_${approval.actionType}`,
    status: 'INFO',
    description: `User rejected ${approval.title}: ${reason}`,
    metadata: { approvalId: approval._id },
  });

  emitToUser(userId, 'approval:update', approval);
  return { approval, workflow: await Workflow.findById(workflow._id).lean() };
}

module.exports = {
  startIntentWorkflow,
  resumeWithClarification,
  requestWorkflowSelectionApproval,
  prepareTravelPaymentApproval,
  executeApprovedAction,
  rejectApproval,
};
