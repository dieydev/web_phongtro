const axios = require('axios');
const crypto = require('crypto');
const { VNPay, ignoreLogger, ProductCode, VnpLocale, dateFormat } = require('vnpay');
const { v4: uuidv4 } = require('uuid');

const { BadRequestError } = require('../core/error.response');
const { OK } = require('../core/success.response');
const modelRechargeUser = require('../models/RechargeUser.model');
const modelBalanceTransaction = require('../models/balanceTransaction.model');
const { creditWallet } = require('../services/balanceService');

const getPaymentConfig = () => {
    const isProd = process.env.NODE_ENV === 'production';
    const serverUrl = process.env.SERVER_URL || 'http://localhost:3000';
    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';

    const momo = {
        partnerCode: process.env.MOMO_PARTNER_CODE || (isProd ? '' : 'MOMO'),
        accessKey: process.env.MOMO_ACCESS_KEY || (isProd ? '' : 'F8BBA842ECF85'),
        secretKey: process.env.MOMO_SECRET_KEY || (isProd ? '' : 'K951B6PE1waDMi640xX08PD3vg6EkVlz'),
        endpoint: process.env.MOMO_ENDPOINT || 'https://test-payment.momo.vn/v2/gateway/api/create',
    };

    const vnpay = {
        tmnCode: process.env.VNPAY_TMN_CODE || (isProd ? '' : '7BYTEV0Z'),
        secureSecret: process.env.VNPAY_SECURE_SECRET || (isProd ? '' : 'WSABRRQFYLGSYRCFCDGKAWUNAYHLSFZP'),
        vnpayHost: process.env.VNPAY_HOST || 'https://sandbox.vnpayment.vn',
        testMode: process.env.VNPAY_TEST_MODE ? process.env.VNPAY_TEST_MODE === 'true' : !isProd,
    };

    return { isProd, serverUrl, clientUrl, momo, vnpay };
};

class PaymentsController {
    async payments(req, res) {
        const { id } = req.user;
        const { typePayment, amountUser } = req.body;
        const amount = Number(amountUser);

        if (!typePayment || !['MOMO', 'VNPAY'].includes(typePayment)) {
            throw new BadRequestError('Phương thức thanh toán không hợp lệ');
        }
        if (isNaN(amount) || amount < 10000 || amount > 100000000) {
            throw new BadRequestError('Số tiền nạp phải từ 10.000 VNĐ đến 100.000.000 VNĐ');
        }

        const cfg = getPaymentConfig();

        if (typePayment === 'MOMO') {
            if (!cfg.momo.partnerCode || !cfg.momo.accessKey || !cfg.momo.secretKey) {
                throw new BadRequestError('Cấu hình cổng thanh toán MoMo chưa sẵn sàng');
            }
            const requestId = `${cfg.momo.partnerCode}${Date.now()}${Math.floor(Math.random() * 1000)}`;
            const orderId = requestId;
            const orderInfo = `nap tien ${id}`;
            const redirectUrl = `${cfg.serverUrl}/api/check-payment-momo`;
            const ipnUrl = `${cfg.serverUrl}/api/check-payment-momo`;
            const requestType = 'captureWallet';
            const extraData = '';

            const rawSignature =
                `accessKey=${cfg.momo.accessKey}&amount=${amount}&extraData=${extraData}&ipnUrl=${ipnUrl}` +
                `&orderId=${orderId}&orderInfo=${orderInfo}&partnerCode=${cfg.momo.partnerCode}` +
                `&redirectUrl=${redirectUrl}&requestId=${requestId}&requestType=${requestType}`;

            const signature = crypto.createHmac('sha256', cfg.momo.secretKey).update(rawSignature).digest('hex');

            const requestBody = JSON.stringify({
                partnerCode: cfg.momo.partnerCode,
                accessKey: cfg.momo.accessKey,
                requestId,
                amount,
                orderId,
                orderInfo,
                redirectUrl,
                ipnUrl,
                extraData,
                requestType,
                signature,
                lang: 'vi',
            });

            const response = await axios.post(cfg.momo.endpoint, requestBody, {
                headers: { 'Content-Type': 'application/json' },
            });
            return new OK({ message: 'Tạo giao dịch MoMo thành công', metadata: response.data }).send(res);
        }

        if (typePayment === 'VNPAY') {
            if (!cfg.vnpay.tmnCode || !cfg.vnpay.secureSecret) {
                throw new BadRequestError('Cấu hình cổng thanh toán VNPay chưa sẵn sàng');
            }
            const vnpay = new VNPay({
                tmnCode: cfg.vnpay.tmnCode,
                secureSecret: cfg.vnpay.secureSecret,
                vnpayHost: cfg.vnpay.vnpayHost,
                testMode: cfg.vnpay.testMode,
                hashAlgorithm: 'SHA512',
                loggerFn: ignoreLogger,
            });
            const uuid = uuidv4();
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            const vnpayResponse = await vnpay.buildPaymentUrl({
                vnp_Amount: amount,
                vnp_IpAddr: req.ip || '127.0.0.1',
                vnp_TxnRef: `${id}-${uuid}`,
                vnp_OrderInfo: `nap tien ${id}`,
                vnp_OrderType: ProductCode.Other,
                vnp_ReturnUrl: `${cfg.serverUrl}/api/check-payment-vnpay`,
                vnp_Locale: VnpLocale.VN,
                vnp_CreateDate: dateFormat(new Date()),
                vnp_ExpireDate: dateFormat(tomorrow),
            });
            return new OK({ message: 'Tạo liên kết thanh toán VNPay thành công', metadata: vnpayResponse }).send(res);
        }
    }

    async checkPaymentMomo(req, res) {
        const cfg = getPaymentConfig();
        const query = req.method === 'POST' ? req.body : req.query;
        const {
            partnerCode,
            orderId,
            requestId,
            amount,
            orderInfo,
            orderType,
            transId,
            resultCode,
            message: momoMessage,
            payType,
            responseTime,
            extraData = '',
            signature,
        } = query || {};

        try {
            // Xác thực chữ ký MoMo
            const rawSignature =
                `accessKey=${cfg.momo.accessKey}&amount=${amount}&extraData=${extraData}` +
                `&message=${momoMessage || ''}&orderId=${orderId}&orderInfo=${orderInfo}` +
                `&orderType=${orderType || ''}&partnerCode=${partnerCode || cfg.momo.partnerCode}` +
                `&payType=${payType || ''}&requestId=${requestId}&responseTime=${responseTime || ''}` +
                `&resultCode=${resultCode}&transId=${transId || ''}`;
            const expectedSig = crypto.createHmac('sha256', cfg.momo.secretKey).update(rawSignature).digest('hex');

            if (!signature || signature !== expectedSig) {
                return res.redirect(`${cfg.clientUrl}/trang-ca-nhan?payment_status=failed`);
            }

            if (String(resultCode) === '0') {
                const txRef = `MOMO-${orderId || transId}`;
                const existing = await modelRechargeUser.findOne({ transactionRef: txRef });
                if (existing) {
                    return res.redirect(`${cfg.clientUrl}/trang-ca-nhan?payment_status=success`);
                }

                const userId = String(orderInfo || '').split(' ')[2];
                const numAmount = Number(amount);
                if (userId && numAmount > 0) {
                    const recharge = await modelRechargeUser.create({
                        userId,
                        amount: numAmount,
                        typePayment: 'MOMO',
                        status: 'success',
                        transactionRef: txRef,
                        gatewayVerified: true,
                        reconcileStatus: 'matched',
                    });
                    await creditWallet({
                        userId,
                        amount: numAmount,
                        rechargeId: recharge._id,
                        type: 'recharge',
                        description: `Nạp tiền qua MoMo (${txRef})`,
                    });

                    const socket = global.usersMap?.get(userId.toString());
                    if (socket) {
                        socket.emit('new-payment', {
                            userId,
                            amount: numAmount,
                            date: new Date(),
                            typePayment: 'MOMO',
                        });
                    }
                    return res.redirect(`${cfg.clientUrl}/trang-ca-nhan?payment_status=success`);
                }
            }
        } catch (err) {
            console.error('MoMo callback error:', err.message);
        }
        return res.redirect(`${cfg.clientUrl}/trang-ca-nhan?payment_status=failed`);
    }

    async checkPaymentVnpay(req, res) {
        const cfg = getPaymentConfig();
        try {
            const vnpay = new VNPay({
                tmnCode: cfg.vnpay.tmnCode,
                secureSecret: cfg.vnpay.secureSecret,
                vnpayHost: cfg.vnpay.vnpayHost,
                testMode: cfg.vnpay.testMode,
                hashAlgorithm: 'SHA512',
                loggerFn: ignoreLogger,
            });

            const verify = vnpay.verifyReturnUrl(req.query);
            if (!verify?.isVerified) {
                return res.redirect(`${cfg.clientUrl}/trang-ca-nhan?payment_status=failed`);
            }

            const { vnp_ResponseCode, vnp_OrderInfo, vnp_Amount, vnp_TxnRef } = req.query;
            if (vnp_ResponseCode === '00') {
                const txRef = `VNPAY-${vnp_TxnRef}`;
                const existing = await modelRechargeUser.findOne({ transactionRef: txRef });
                if (existing) {
                    return res.redirect(`${cfg.clientUrl}/trang-ca-nhan?payment_status=success`);
                }

                const userId = String(vnp_OrderInfo || '').split(' ')[2];
                const numAmount = Number(vnp_Amount) / 100;
                if (userId && numAmount > 0) {
                    const recharge = await modelRechargeUser.create({
                        userId,
                        amount: numAmount,
                        typePayment: 'VNPAY',
                        status: 'success',
                        transactionRef: txRef,
                        gatewayVerified: true,
                        reconcileStatus: 'matched',
                    });
                    await creditWallet({
                        userId,
                        amount: numAmount,
                        rechargeId: recharge._id,
                        type: 'recharge',
                        description: `Nạp tiền qua VNPay (${txRef})`,
                    });

                    const socket = global.usersMap?.get(userId.toString());
                    if (socket) {
                        socket.emit('new-payment', {
                            userId,
                            amount: numAmount,
                            date: new Date(),
                            typePayment: 'VNPAY',
                        });
                    }
                    return res.redirect(`${cfg.clientUrl}/trang-ca-nhan?payment_status=success`);
                }
            }
        } catch (err) {
            console.error('VNPay callback error:', err.message);
        }
        return res.redirect(`${cfg.clientUrl}/trang-ca-nhan?payment_status=failed`);
    }

    async getBalanceTransactions(req, res) {
        const { id } = req.user;
        const list = await modelBalanceTransaction
            .find({ userId: id })
            .populate('postId', 'title typeNews')
            .sort({ createdAt: -1 })
            .limit(100);

        return new OK({
            message: 'Lấy lịch sử biến động số dư thành công',
            metadata: list,
        }).send(res);
    }
}

module.exports = new PaymentsController();
