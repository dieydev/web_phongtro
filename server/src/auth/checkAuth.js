const { BadUserRequestError, BadUser2RequestError } = require('../core/error.response');
const { verifyToken } = require('../services/tokenSevices');
const modelUser = require('../models/users.model');

const asyncHandler = (fn) => {
    return (req, res, next) => {
        fn(req, res, next).catch(next);
    };
};

async function loadActiveUserFromRequest(req) {
    const token = req.cookies?.token;
    if (!token) throw new BadUserRequestError('Vui lòng đăng nhập');
    const decoded = await verifyToken(token);
    const findUser = await modelUser.findById(decoded.id);
    if (!findUser || findUser.isDeleted) {
        throw new BadUserRequestError('Tài khoản không tồn tại hoặc đã bị xóa');
    }
    if (findUser.isLocked) {
        throw new BadUser2RequestError(`Tài khoản đang bị khóa${findUser.lockReason ? `: ${findUser.lockReason}` : ''}`);
    }
    return { decoded, findUser };
}

const authUser = async (req, res, next) => {
    try {
        const { decoded, findUser } = await loadActiveUserFromRequest(req);
        req.user = decoded;
        req.currentUser = findUser;
        next();
    } catch (error) {
        next(error);
    }
};

const authAdmin = async (req, res, next) => {
    try {
        const { decoded, findUser } = await loadActiveUserFromRequest(req);
        if (!findUser.isAdmin && findUser.role !== 'admin') {
            throw new BadUser2RequestError('Bạn không có quyền truy cập');
        }
        req.user = decoded;
        req.currentUser = findUser;
        next();
    } catch (error) {
        next(error);
    }
};

const authLandlord = async (req, res, next) => {
    try {
        const { decoded, findUser } = await loadActiveUserFromRequest(req);
        if (findUser.role !== 'landlord' && findUser.role !== 'admin' && !findUser.isAdmin) {
            throw new BadUser2RequestError('Chỉ tài khoản Chủ trọ mới có quyền thực hiện thao tác này');
        }
        req.user = decoded;
        req.currentUser = findUser;
        next();
    } catch (error) {
        next(error);
    }
};

const authLandlordOnly = async (req, res, next) => {
    try {
        const { decoded, findUser } = await loadActiveUserFromRequest(req);
        if (findUser.role !== 'landlord') {
            throw new BadUser2RequestError('Chỉ tài khoản Chủ trọ mới được nạp tiền và đăng tin cho thuê');
        }
        req.user = decoded;
        req.currentUser = findUser;
        next();
    } catch (error) {
        next(error);
    }
};

const optionalAuthUser = async (req, res, next) => {
    try {
        const token = req.cookies?.token;
        if (token) {
            const decoded = await verifyToken(token);
            const findUser = await modelUser.findById(decoded.id);
            if (findUser && !findUser.isDeleted && !findUser.isLocked) {
                req.user = decoded;
                req.currentUser = findUser;
            }
        }
    } catch (error) {
        // Bỏ qua lỗi token đối với khách vãng lai
    }
    next();
};

module.exports = {
    asyncHandler,
    authUser,
    optionalAuthUser,
    authAdmin,
    authLandlord,
    authLandlordOnly,
};
