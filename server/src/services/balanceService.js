const modelUser = require('../models/users.model');
const modelBalanceTransaction = require('../models/balanceTransaction.model');
const { BadRequestError } = require('../core/error.response');

async function holdBalanceForPost({ userId, amount, postId = null, description }) {
    const numAmount = Number(amount || 0);
    if (numAmount <= 0) return null;

    const updated = await modelUser.findOneAndUpdate(
        { _id: userId, balance: { $gte: numAmount }, isDeleted: { $ne: true }, isLocked: { $ne: true } },
        { $inc: { balance: -numAmount, heldBalance: numAmount } },
        { new: true },
    );
    if (!updated) {
        throw new BadRequestError(`Số dư khả dụng không đủ (cần ${numAmount.toLocaleString('vi-VN')} VNĐ)`);
    }

    const balanceAfter = updated.balance;
    const heldAfter = updated.heldBalance || 0;
    await modelBalanceTransaction.create({
        userId,
        postId,
        type: 'hold',
        amount: numAmount,
        balanceBefore: balanceAfter + numAmount,
        balanceAfter,
        heldBefore: heldAfter - numAmount,
        heldAfter,
        description,
    });
    return updated;
}

async function commitHeldBalance({ userId, amount, postId = null, description }) {
    const numAmount = Number(amount || 0);
    if (numAmount <= 0) return null;

    const updated = await modelUser.findOneAndUpdate(
        { _id: userId, heldBalance: { $gte: numAmount } },
        { $inc: { heldBalance: -numAmount } },
        { new: true },
    );
    if (!updated) {
        throw new BadRequestError('Số dư tạm giữ không đủ để khấu trừ');
    }

    const heldAfter = updated.heldBalance || 0;
    await modelBalanceTransaction.create({
        userId,
        postId,
        type: 'post_fee',
        amount: numAmount,
        balanceBefore: updated.balance,
        balanceAfter: updated.balance,
        heldBefore: heldAfter + numAmount,
        heldAfter,
        description,
    });
    return updated;
}

async function releaseHeldBalance({ userId, amount, postId = null, description }) {
    const numAmount = Number(amount || 0);
    if (numAmount <= 0) return null;

    const current = await modelUser.findById(userId);
    if (!current) return null;
    const releasable = Math.min(numAmount, Number(current.heldBalance || 0));
    if (releasable <= 0) return current;

    const updated = await modelUser.findByIdAndUpdate(
        userId,
        { $inc: { balance: releasable, heldBalance: -releasable } },
        { new: true },
    );

    const balanceAfter = updated.balance;
    const heldAfter = updated.heldBalance || 0;
    await modelBalanceTransaction.create({
        userId,
        postId,
        type: 'release_hold',
        amount: releasable,
        balanceBefore: balanceAfter - releasable,
        balanceAfter,
        heldBefore: heldAfter + releasable,
        heldAfter,
        description,
    });
    return updated;
}

async function chargeWalletFee({ userId, amount, postId = null, type = 'renew_fee', description }) {
    const numAmount = Number(amount || 0);
    if (numAmount <= 0) return null;

    const updated = await modelUser.findOneAndUpdate(
        { _id: userId, balance: { $gte: numAmount }, isDeleted: { $ne: true }, isLocked: { $ne: true } },
        { $inc: { balance: -numAmount } },
        { new: true },
    );
    if (!updated) {
        throw new BadRequestError(`Số dư không đủ (cần ${numAmount.toLocaleString('vi-VN')} VNĐ)`);
    }

    const balanceAfter = updated.balance;
    await modelBalanceTransaction.create({
        userId,
        postId,
        type,
        amount: numAmount,
        balanceBefore: balanceAfter + numAmount,
        balanceAfter,
        heldBefore: updated.heldBalance || 0,
        heldAfter: updated.heldBalance || 0,
        description,
    });
    return updated;
}

async function creditWallet({ userId, amount, rechargeId = null, type = 'recharge', description }) {
    const numAmount = Number(amount || 0);
    if (numAmount <= 0) return null;

    const updated = await modelUser.findByIdAndUpdate(
        userId,
        { $inc: { balance: numAmount } },
        { new: true },
    );
    if (!updated) {
        throw new BadRequestError('Không tìm thấy người dùng để cộng tiền');
    }

    const balanceAfter = updated.balance;
    await modelBalanceTransaction.create({
        userId,
        rechargeId,
        type,
        amount: numAmount,
        balanceBefore: balanceAfter - numAmount,
        balanceAfter,
        heldBefore: updated.heldBalance || 0,
        heldAfter: updated.heldBalance || 0,
        description,
    });
    return updated;
}

module.exports = {
    holdBalanceForPost,
    commitHeldBalance,
    releaseHeldBalance,
    chargeWalletFee,
    creditWallet,
};

