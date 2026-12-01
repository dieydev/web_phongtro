const modelPricing = require('../models/pricing.model');
const { OK } = require('../core/success.response');
const { BadRequestError } = require('../core/error.response');

const DEFAULT_PRICES = [
    { typeNews: 'vip', days: 3, price: 50000 },
    { typeNews: 'vip', days: 7, price: 315000 },
    { typeNews: 'vip', days: 30, price: 1200000 },
    { typeNews: 'normal', days: 3, price: 10000 },
    { typeNews: 'normal', days: 7, price: 60000 },
    { typeNews: 'normal', days: 30, price: 1000000 },
];

async function ensureSeedPricing() {
    const count = await modelPricing.countDocuments();
    if (count === 0) {
        await modelPricing.insertMany(DEFAULT_PRICES);
    }
    return modelPricing.find().sort({ typeNews: -1, days: 1 });
}

class controllerPricing {
    async getPricing(req, res) {
        const list = await ensureSeedPricing();
        return new OK({
            message: 'Lấy bảng giá dịch vụ thành công',
            metadata: list,
        }).send(res);
    }

    async updatePricing(req, res) {
        const { items } = req.body;
        if (!Array.isArray(items) || items.length === 0) {
            throw new BadRequestError('Dữ liệu bảng giá không hợp lệ');
        }

        for (const item of items) {
            if (!['vip', 'normal'].includes(item.typeNews) || ![3, 7, 30].includes(Number(item.days))) {
                throw new BadRequestError('Gói dịch vụ không hợp lệ');
            }
            const price = Number(item.price);
            if (isNaN(price) || price < 0) {
                throw new BadRequestError('Giá gói dịch vụ phải lớn hơn hoặc bằng 0');
            }
            await modelPricing.findOneAndUpdate(
                { typeNews: item.typeNews, days: Number(item.days) },
                { price },
                { upsert: true, new: true },
            );
        }

        const updated = await modelPricing.find().sort({ typeNews: -1, days: 1 });
        return new OK({
            message: 'Cập nhật bảng giá gói dịch vụ thành công',
            metadata: updated,
        }).send(res);
    }
}

module.exports = new controllerPricing();
module.exports.ensureSeedPricing = ensureSeedPricing;

