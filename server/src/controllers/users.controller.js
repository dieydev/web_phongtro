const modelUser = require('../models/users.model');
const modelApiKey = require('../models/apiKey.model');
const modelRechargeUser = require('../models/RechargeUser.model');
const modelPost = require('../models/post.model');
const modelKeyWordSearch = require('../models/keyWordSearch.model');
const modelOtp = require('../models/otp.model');
const modelBalanceTransaction = require('../models/balanceTransaction.model');

const sendMailForgotPassword = require('../utils/SendMail/sendMailForgotPassword');
const { createAndEmitNotification } = require('../services/notificationService');
const { recordAuditLog } = require('../services/auditService');
const { BadRequestError } = require('../core/error.response');
const { createApiKey, createToken, createRefreshToken, verifyToken } = require('../services/tokenSevices');
const { Created, OK } = require('../core/success.response');

const bcrypt = require('bcrypt');
const CryptoJS = require('crypto-js');
const jwt = require('jsonwebtoken');
const otpGenerator = require('otp-generator');
const { jwtDecode } = require('jwt-decode');

const { AiSearchKeyword } = require('../utils/AISearch/AISearch');

const getCookieOptions = (httpOnly, maxAge) => ({
    httpOnly,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'Lax',
    ...(maxAge !== undefined ? { maxAge } : {}),
});

const setAuthCookies = (res, token, refreshToken) => {
    res.cookie('token', token, getCookieOptions(true, 15 * 60 * 1000));
    res.cookie('logged', 1, getCookieOptions(false, 7 * 24 * 60 * 60 * 1000));
    if (refreshToken) {
        res.cookie('refreshToken', refreshToken, getCookieOptions(true, 7 * 24 * 60 * 60 * 1000));
    }
};

class controllerUsers {
    async register(req, res) {
        const { fullName, email, password, phone, role } = req.body;

        if (!fullName || !email || !password || !phone) {
            throw new BadRequestError('Vui lòng nhập đày đủ thông tin');
        }
        const allowedRole = role === 'landlord' ? 'landlord' : 'user';
        const user = await modelUser.findOne({ email });
        if (user) {
            throw new BadRequestError('Người dùng đã tồn tại');
        } else {
            const saltRounds = 10;
            const salt = bcrypt.genSaltSync(saltRounds);
            const passwordHash = bcrypt.hashSync(password, salt);
            const newUser = await modelUser.create({
                fullName,
                email,
                password: passwordHash,
                typeLogin: 'email',
                phone,
                role: allowedRole,
                isAdmin: false,
            });
            await newUser.save();
            await createApiKey(newUser._id);
            const token = await createToken({ id: newUser._id });
            const refreshToken = await createRefreshToken({ id: newUser._id });
            setAuthCookies(res, token, refreshToken);
            new Created({ message: 'Đăng ký thành công', metadata: { token, refreshToken } }).send(res);
        }
    }
    async login(req, res) {
        const { email, password } = req.body;
        if (!email || !password) {
            throw new BadRequestError('Vui lòng nhập đầy đủ thông tin');
        }
        const user = await modelUser.findOne({ email });
        if (!user || user.isDeleted) {
            throw new BadRequestError('Tài khoản hoặc mật khẩu không chính xác');
        }
        if (user.isLocked) {
            throw new BadRequestError(`Tài khoản đang bị khóa${user.lockReason ? `: ${user.lockReason}` : ''}`);
        }
        if (user.lockUntil && new Date(user.lockUntil) > new Date()) {
            const minsLeft = Math.ceil((new Date(user.lockUntil) - new Date()) / 60000);
            throw new BadRequestError(`Đăng nhập sai quá nhiều lần. Vui lòng thử lại sau ${minsLeft} phút`);
        }
        if (user.typeLogin === 'google') {
            throw new BadRequestError('Tài khoản đăng nhập bằng google');
        }

        const checkPassword = bcrypt.compareSync(password, user.password);
        if (!checkPassword) {
            const nextAttempts = Number(user.failedLoginAttempts || 0) + 1;
            const lockFields =
                nextAttempts >= 5 ? { failedLoginAttempts: nextAttempts, lockUntil: new Date(Date.now() + 15 * 60 * 1000) } : { failedLoginAttempts: nextAttempts };
            await modelUser.findByIdAndUpdate(user._id, lockFields);
            throw new BadRequestError(
                nextAttempts >= 5
                    ? 'Bạn đã nhập sai mật khẩu 5 lần liên tiếp. Tài khoản tạm khóa 15 phút.'
                    : 'Tài khoản hoặc mật khẩu không chính xác',
            );
        }

        await modelUser.findByIdAndUpdate(user._id, { failedLoginAttempts: 0, lockUntil: null });

        // Xác thực hai lớp (2FA) cho tài khoản quản trị khi bật 2FA
        if ((user.isAdmin || user.role === 'admin') && user.twoFactorEnabled) {
            const otp = otpGenerator.generate(6, {
                digits: true,
                lowerCaseAlphabets: false,
                upperCaseAlphabets: false,
                specialChars: false,
            });
            const otpHash = await bcrypt.hash(otp, 10);
            await modelOtp.create({ email: user.email, otp: otpHash, type: 'admin2fa' });
            if (user.email.includes('@')) {
                sendMailForgotPassword(user.email, otp).catch((e) => console.error('Admin 2FA email error:', e.message));
            }
            const twoFactorToken = jwt.sign(
                { id: user._id, email: user.email, purpose: 'admin_2fa' },
                process.env.JWT_SECRET,
                { expiresIn: '5m' },
            );
            return new OK({
                message: 'Vui lòng nhập mã xác thực 2FA đã gửi tới email quản trị',
                metadata: { requires2FA: true, twoFactorToken },
            }).send(res);
        }

        await createApiKey(user._id);
        const token = await createToken({ id: user._id });
        const refreshToken = await createRefreshToken({ id: user._id });

        setAuthCookies(res, token, refreshToken);

        new OK({ message: 'Đăng nhập thành công', metadata: { token, refreshToken, isAdmin: user.isAdmin } }).send(res);
    }

    async verifyAdmin2FA(req, res) {
        const { twoFactorToken, otp } = req.body;
        if (!twoFactorToken || !otp) {
            throw new BadRequestError('Vui lòng nhập mã xác thực 2FA');
        }
        let decoded;
        try {
            decoded = jwt.verify(twoFactorToken, process.env.JWT_SECRET);
        } catch {
            throw new BadRequestError('Phiên xác thực 2FA đã hết hạn, vui lòng đăng nhập lại');
        }
        if (decoded?.purpose !== 'admin_2fa') {
            throw new BadRequestError('Token xác thực không hợp lệ');
        }

        const otpDoc = await modelOtp.findOne({ email: decoded.email, type: 'admin2fa' }).sort({ createdAt: -1 });
        if (!otpDoc || !(await bcrypt.compare(String(otp).trim(), otpDoc.otp))) {
            throw new BadRequestError('Mã xác thực 2FA không chính xác');
        }

        const user = await modelUser.findById(decoded.id);
        if (!user || user.isDeleted || user.isLocked) {
            throw new BadRequestError('Tài khoản không khả dụng');
        }
        await modelOtp.deleteMany({ email: decoded.email, type: 'admin2fa' });
        await createApiKey(user._id);
        const token = await createToken({ id: user._id });
        const refreshToken = await createRefreshToken({ id: user._id });
        setAuthCookies(res, token, refreshToken);

        await recordAuditLog({
            actorId: user._id,
            actorName: user.fullName,
            actorRole: 'admin',
            category: 'security',
            action: 'admin_2fa_login',
            targetType: 'user',
            targetId: user._id,
            details: 'Quản trị viên đăng nhập thành công qua xác thực 2 lớp (2FA)',
        });

        return new OK({
            message: 'Xác thực 2 lớp thành công',
            metadata: { token, refreshToken, isAdmin: user.isAdmin },
        }).send(res);
    }

    async toggleAdmin2FA(req, res) {
        const { id } = req.user;
        const { enabled } = req.body;
        const admin = await modelUser.findById(id);
        if (!admin) throw new BadRequestError('Không tìm thấy tài khoản');
        if (enabled && (!admin.email || !admin.email.includes('@'))) {
            throw new BadRequestError('Vui lòng cập nhật địa chỉ email hợp lệ trước khi bật xác thực 2 lớp (2FA)');
        }
        const updated = await modelUser.findByIdAndUpdate(id, { twoFactorEnabled: Boolean(enabled) }, { new: true }).select('-password');
        await recordAuditLog({
            actorId: id,
            actorName: admin.fullName,
            actorRole: 'admin',
            category: 'security',
            action: Boolean(enabled) ? 'enable_admin_2fa' : 'disable_admin_2fa',
            targetType: 'user',
            targetId: id,
            details: Boolean(enabled) ? 'Bật xác thực 2 lớp (2FA) cho Admin' : 'Tắt xác thực 2 lớp (2FA) cho Admin',
        });
        return new OK({
            message: Boolean(enabled) ? 'Đã bật xác thực 2 lớp (2FA)' : 'Đã tắt xác thực 2 lớp (2FA)',
            metadata: updated,
        }).send(res);
    }

    async loginGoogle(req, res) {
        const { credential } = req.body;
        if (!credential) {
            throw new BadRequestError('Thiếu thông tin xác thực Google');
        }
        const dataToken = jwtDecode(credential);
        const user = await modelUser.findOne({ email: dataToken.email });
        if (user) {
            if (user.isDeleted) throw new BadRequestError('Tài khoản đã bị xóa');
            if (user.isLocked) throw new BadRequestError(`Tài khoản đang bị khóa${user.lockReason ? `: ${user.lockReason}` : ''}`);
            await createApiKey(user._id);
            const token = await createToken({ id: user._id });
            const refreshToken = await createRefreshToken({ id: user._id });
            setAuthCookies(res, token, refreshToken);
            new OK({ message: 'Đăng nhập thành công', metadata: { token, refreshToken } }).send(res);
        } else {
            const newUser = await modelUser.create({
                fullName: dataToken.name,
                email: dataToken.email,
                typeLogin: 'google',
            });
            await newUser.save();
            await createApiKey(newUser._id);
            const token = await createToken({ id: newUser._id });
            const refreshToken = await createRefreshToken({ id: newUser._id });
            setAuthCookies(res, token, refreshToken);
            new OK({ message: 'Đăng nhập thành công', metadata: { token, refreshToken } }).send(res);
        }
    }

    async authUser(req, res) {
        const user = req.user;
        const findUser = await modelUser.findOne({ _id: user.id }).select('-password');
        if (!findUser) {
            throw new BadRequestError('Tài khoản hoặc mật khẩu không chính xác');
        }
        const safeUser = findUser.toObject();
        if (safeUser.cccdNumber && safeUser.cccdNumber.length >= 6) {
            safeUser.cccdNumber = `${safeUser.cccdNumber.slice(0, 4)}******${safeUser.cccdNumber.slice(-2)}`;
        }
        const userString = JSON.stringify(safeUser);
        const auth = CryptoJS.AES.encrypt(userString, process.env.SECRET_CRYPTO).toString();
        new OK({ message: 'success', metadata: { auth } }).send(res);
    }

    async logout(req, res) {
        const user = req.user;
        await modelApiKey.deleteOne({ userId: user.id });
        res.clearCookie('token', getCookieOptions(true));
        res.clearCookie('refreshToken', getCookieOptions(true));
        res.clearCookie('logged', getCookieOptions(false));

        new OK({ message: 'Đăng xuất thành công' }).send(res);
    }

    async requestLandlord(req, res) {
        const { id } = req.user;
        const { fullName, phone, address, note, cccdNumber, cccdFront, cccdBack, isReverify } = req.body;
        if (!fullName || !phone || !address || !cccdNumber || !cccdFront || !cccdBack) {
            throw new BadRequestError('Vui lòng nhập đầy đủ thông tin và tải lên ảnh CCCD mặt trước, mặt sau');
        }
        const cleanCccd = String(cccdNumber).trim();
        if (!/^\d{12}$/.test(cleanCccd)) {
            throw new BadRequestError('Số CCCD phải gồm đúng 12 chữ số');
        }
        const user = await modelUser.findById(id);
        if (!user || user.isDeleted) {
            throw new BadRequestError('Không tìm thấy người dùng');
        }
        if ((user.role === 'admin' || user.isAdmin)) {
            throw new BadRequestError('Tài khoản Admin không sử dụng hồ sơ Chủ trọ');
        }
        if (user.role === 'landlord' && !isReverify) {
            throw new BadRequestError('Tài khoản của bạn đã có quyền Chủ trọ');
        }
        if (user.landlordStatus === 'pending') {
            throw new BadRequestError('Yêu cầu của bạn đang chờ Admin xét duyệt');
        }
        const updated = await modelUser.findByIdAndUpdate(
            id,
            {
                fullName,
                phone,
                address,
                landlordNote: note || '',
                landlordAdminReason: '',
                cccdNumber: cleanCccd,
                cccdFront,
                cccdBack,
                landlordStatus: 'pending',
            },
            { new: true },
        ).select('-password');
        if (global.io) {
            global.io.emit('newLandlordRequest', {
                userId: updated._id,
                fullName: updated.fullName,
                phone: updated.phone,
                address: updated.address,
            });
        }
        return new OK({
            message: isReverify
                ? 'Đã gửi yêu cầu xác minh lại thông tin định danh Chủ trọ!'
                : 'Đã gửi yêu cầu nâng cấp Chủ trọ, vui lòng chờ Admin xét duyệt!',
            metadata: updated,
        }).send(res);
    }

    async approveLandlord(req, res) {
        const { userId, approved, action, reason } = req.body;
        const user = await modelUser.findById(userId);
        if (!user) {
            throw new BadRequestError('Không tìm thấy người dùng');
        }
        const resolvedAction = action || (approved ? 'approve' : 'reject');
        if (!['approve', 'need_more_info', 'reject'].includes(resolvedAction)) {
            throw new BadRequestError('Trạng thái xét duyệt không hợp lệ');
        }

        let updateData = {};
        let notifTitle = '';
        let notifContent = '';
        let successMessage = '';

        if (resolvedAction === 'approve') {
            updateData = { role: 'landlord', landlordStatus: 'approved', landlordAdminReason: '' };
            notifTitle = 'Hồ sơ Chủ trọ đã được duyệt!';
            notifContent = 'Chúc mừng! Tài khoản của bạn đã được cấp quyền Chủ trọ và có thể nạp tiền, đăng tin ngay.';
            successMessage = 'Đã duyệt tài khoản lên Chủ trọ';
        } else if (resolvedAction === 'need_more_info') {
            updateData = { landlordStatus: 'need_more_info', landlordAdminReason: reason || 'Vui lòng bổ sung ảnh CCCD rõ nét và thông tin chính xác' };
            notifTitle = 'Yêu cầu bổ sung hồ sơ Chủ trọ';
            notifContent = `Admin yêu cầu bổ sung hồ sơ: ${updateData.landlordAdminReason}`;
            successMessage = 'Đã gửi yêu cầu bổ sung hồ sơ tới người dùng';
        } else {
            updateData = { landlordStatus: 'rejected', landlordAdminReason: reason || 'Hồ sơ không đạt yêu cầu xác minh' };
            notifTitle = 'Hồ sơ lên Chủ trọ bị từ chối';
            notifContent = `Hồ sơ của bạn bị từ chối: ${updateData.landlordAdminReason}`;
            successMessage = 'Đã từ chối yêu cầu lên Chủ trọ';
        }

        const updated = await modelUser.findByIdAndUpdate(userId, updateData, { new: true }).select('-password');
        await createAndEmitNotification({
            userId,
            title: notifTitle,
            content: notifContent,
            type: 'landlord',
            link: resolvedAction === 'approve' ? '/trang-ca-nhan?tab=posts' : '/trang-ca-nhan',
        });
        await recordAuditLog({
            actorId: req.user.id,
            actorName: req.currentUser?.fullName,
            actorRole: 'admin',
            category: 'moderation',
            action: `kyc_${resolvedAction}`,
            targetType: 'user',
            targetId: userId,
            details: `${user.fullName} (${user.email}) -> ${resolvedAction}${reason ? `: ${reason}` : ''}`,
        });
        return new OK({
            message: successMessage,
            metadata: updated,
        }).send(res);
    }

    async adminUpdateUserRole(req, res) {
        const { userId, role } = req.body;
        if (!userId || !['user', 'landlord', 'admin'].includes(role)) {
            throw new BadRequestError('Thông tin vai trò không hợp lệ');
        }
        const beforeUser = await modelUser.findById(userId);
        if (!beforeUser) {
            throw new BadRequestError('Không tìm thấy người dùng');
        }
        if (String(userId) === String(req.user.id) && role !== 'admin') {
            throw new BadRequestError('Không thể tự hạ quyền Admin của chính mình');
        }
        const updated = await modelUser
            .findByIdAndUpdate(userId, { role, isAdmin: role === 'admin' }, { new: true })
            .select('-password');

        await recordAuditLog({
            actorId: req.user.id,
            actorName: req.currentUser?.fullName,
            actorRole: 'admin',
            category: 'role_change',
            action: 'update_user_role',
            targetType: 'user',
            targetId: userId,
            details: `Đổi quyền ${beforeUser.fullName}: ${beforeUser.role} -> ${role}`,
        });

        new OK({ message: 'Cập nhật vai trò thành công', metadata: updated }).send(res);
    }

    async toggleUserLock(req, res) {
        const { userId, locked, reason } = req.body;
        if (!userId) throw new BadRequestError('Thiếu userId');
        if (String(userId) === String(req.user.id)) throw new BadRequestError('Không thể tự khóa tài khoản của chính mình');

        const user = await modelUser.findById(userId);
        if (!user) throw new BadRequestError('Không tìm thấy người dùng');

        const updated = await modelUser
            .findByIdAndUpdate(
                userId,
                {
                    isLocked: Boolean(locked),
                    lockReason: Boolean(locked) ? reason || 'Vi phạm quy định hệ thống' : '',
                },
                { new: true },
            )
            .select('-password');

        await recordAuditLog({
            actorId: req.user.id,
            actorName: req.currentUser?.fullName,
            actorRole: 'admin',
            category: 'user_control',
            action: Boolean(locked) ? 'lock_user' : 'unlock_user',
            targetType: 'user',
            targetId: userId,
            details: `${Boolean(locked) ? 'Khóa' : 'Mở khóa'} tài khoản ${user.fullName}${reason ? ` (${reason})` : ''}`,
        });

        return new OK({
            message: Boolean(locked) ? 'Đã khóa tài khoản người dùng' : 'Đã mở khóa tài khoản người dùng',
            metadata: updated,
        }).send(res);
    }

    async warnUser(req, res) {
        const { userId, message: warnMsg } = req.body;
        if (!userId || !warnMsg?.trim()) throw new BadRequestError('Vui lòng nhập nội dung cảnh báo');
        const user = await modelUser.findById(userId);
        if (!user) throw new BadRequestError('Không tìm thấy người dùng');

        const updated = await modelUser
            .findByIdAndUpdate(
                userId,
                {
                    $push: {
                        warnings: {
                            message: warnMsg.trim(),
                            createdBy: req.user.id,
                            createdAt: new Date(),
                        },
                    },
                },
                { new: true },
            )
            .select('-password');

        await createAndEmitNotification({
            userId,
            title: 'Cảnh báo vi phạm từ Quản trị viên',
            content: warnMsg.trim(),
            type: 'system',
            link: '/trang-ca-nhan',
        });

        await recordAuditLog({
            actorId: req.user.id,
            actorName: req.currentUser?.fullName,
            actorRole: 'admin',
            category: 'user_control',
            action: 'warn_user',
            targetType: 'user',
            targetId: userId,
            details: `Cảnh báo ${user.fullName}: ${warnMsg.trim()}`,
        });

        return new OK({ message: 'Đã gửi cảnh báo tới tài khoản', metadata: updated }).send(res);
    }

    async revokeLandlord(req, res) {
        const { userId, reason } = req.body;
        if (!userId) throw new BadRequestError('Thiếu userId');
        const user = await modelUser.findById(userId);
        if (!user) throw new BadRequestError('Không tìm thấy người dùng');

        const updated = await modelUser
            .findByIdAndUpdate(
                userId,
                {
                    role: 'user',
                    isAdmin: false,
                    landlordStatus: 'revoked',
                    landlordAdminReason: reason || 'Thu hồi quyền đăng tin do vi phạm quy định',
                },
                { new: true },
            )
            .select('-password');

        await createAndEmitNotification({
            userId,
            title: 'Quyền đăng tin Chủ trọ đã bị thu hồi',
            content: `Tài khoản của bạn đã bị thu hồi quyền Chủ trọ: ${updated.landlordAdminReason}`,
            type: 'landlord',
            link: '/trang-ca-nhan',
        });

        await recordAuditLog({
            actorId: req.user.id,
            actorName: req.currentUser?.fullName,
            actorRole: 'admin',
            category: 'role_change',
            action: 'revoke_landlord',
            targetType: 'user',
            targetId: userId,
            details: `Thu hồi quyền Chủ trọ của ${user.fullName}: ${updated.landlordAdminReason}`,
        });

        return new OK({ message: 'Đã thu hồi quyền đăng tin của Chủ trọ', metadata: updated }).send(res);
    }

    async blockUser(req, res) {
        const { id } = req.user;
        const { targetUserId } = req.body;
        if (!targetUserId || String(targetUserId) === String(id)) {
            throw new BadRequestError('Không thể chặn tài khoản này');
        }
        const updated = await modelUser
            .findByIdAndUpdate(id, { $addToSet: { blockedUsers: targetUserId } }, { new: true })
            .select('-password');
        return new OK({ message: 'Đã chặn người dùng này', metadata: updated }).send(res);
    }

    async unblockUser(req, res) {
        const { id } = req.user;
        const { targetUserId } = req.body;
        const updated = await modelUser
            .findByIdAndUpdate(id, { $pull: { blockedUsers: targetUserId } }, { new: true })
            .select('-password');
        return new OK({ message: 'Đã bỏ chặn người dùng', metadata: updated }).send(res);
    }

    async getBlockedUsers(req, res) {
        const { id } = req.user;
        const user = await modelUser.findById(id).populate('blockedUsers', 'fullName email avatar phone');
        return new OK({ message: 'Lấy danh sách đã chặn thành công', metadata: user?.blockedUsers || [] }).send(res);
    }

    async refreshToken(req, res) {
        const refreshToken = req.cookies.refreshToken;
        if (!refreshToken) {
            throw new BadRequestError('Vui lòng đăng nhập lại');
        }

        const decoded = await verifyToken(refreshToken);

        const user = await modelUser.findById(decoded.id);
        const token = await createToken({ id: user._id });
        setAuthCookies(res, token);

        new OK({ message: 'Refresh token thành công', metadata: { token } }).send(res);
    }

    async getAdminStats(req, res) {
        try {
            // Get total users count
            const totalUsers = await modelUser.countDocuments();

            // Get new users in the last 30 days
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
            const newUsers = await modelUser.countDocuments({
                createdAt: { $gte: thirtyDaysAgo },
            });

            // Calculate user growth percentage
            const previousPeriodUsers = await modelUser.countDocuments({
                createdAt: {
                    $gte: new Date(thirtyDaysAgo.getTime() - 30 * 24 * 60 * 60 * 1000),
                    $lt: thirtyDaysAgo,
                },
            });
            const userGrowth = previousPeriodUsers > 0 ? ((newUsers / previousPeriodUsers) * 100).toFixed(1) : 100;

            // Get total posts count
            const totalPosts = await modelPost.countDocuments();

            // Get active posts count
            const activePosts = await modelPost.countDocuments({ status: 'active' });

            // Get new posts in the last 30 days
            const newPosts = await modelPost.countDocuments({
                createdAt: { $gte: thirtyDaysAgo },
            });

            // Calculate post growth percentage
            const previousPeriodPosts = await modelPost.countDocuments({
                createdAt: {
                    $gte: new Date(thirtyDaysAgo.getTime() - 30 * 24 * 60 * 60 * 1000),
                    $lt: thirtyDaysAgo,
                },
            });
            const postGrowth = previousPeriodPosts > 0 ? ((newPosts / previousPeriodPosts) * 100).toFixed(1) : 100;

            // Get total transactions and revenue
            const totalTransactions = await modelRechargeUser.countDocuments();
            const totalRevenue = await modelRechargeUser.aggregate([
                { $match: { status: 'success' } },
                { $group: { _id: null, total: { $sum: '$amount' } } },
            ]);

            // Get transactions in the last 30 days
            const recentTransactions = await modelRechargeUser.countDocuments({
                createdAt: { $gte: thirtyDaysAgo },
            });

            // Calculate transaction growth percentage
            const previousPeriodTransactions = await modelRechargeUser.countDocuments({
                createdAt: {
                    $gte: new Date(thirtyDaysAgo.getTime() - 30 * 24 * 60 * 60 * 1000),
                    $lt: thirtyDaysAgo,
                },
            });
            const transactionGrowth =
                previousPeriodTransactions > 0
                    ? ((recentTransactions / previousPeriodTransactions) * 100).toFixed(1)
                    : 100;

            // Get revenue in the last 30 days
            const recentRevenue = await modelRechargeUser.aggregate([
                {
                    $match: {
                        createdAt: { $gte: thirtyDaysAgo },
                        status: 'success',
                    },
                },
                { $group: { _id: null, total: { $sum: '$amount' } } },
            ]);

            // Calculate revenue growth percentage
            const previousPeriodRevenue = await modelRechargeUser.aggregate([
                {
                    $match: {
                        createdAt: {
                            $gte: new Date(thirtyDaysAgo.getTime() - 30 * 24 * 60 * 60 * 1000),
                            $lt: thirtyDaysAgo,
                        },
                        status: 'success',
                    },
                },
                { $group: { _id: null, total: { $sum: '$amount' } } },
            ]);

            const revenueGrowth =
                previousPeriodRevenue.length > 0 && previousPeriodRevenue[0].total > 0
                    ? (
                          ((recentRevenue.length > 0 ? recentRevenue[0].total : 0) / previousPeriodRevenue[0].total) *
                          100
                      ).toFixed(1)
                    : 100;

            // Get posts data for the last 7 days
            const last7DaysArray = Array.from({ length: 7 }, (_, i) => {
                const date = new Date();
                date.setDate(date.getDate() - i);
                return date.toISOString().split('T')[0];
            }).reverse();

            const last7Days = new Date();
            last7Days.setDate(last7Days.getDate() - 7);

            const postsData = await modelPost.aggregate([
                {
                    $match: {
                        createdAt: { $gte: last7Days },
                    },
                },
                {
                    $group: {
                        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
                        posts: { $sum: 1 },
                    },
                },
                { $sort: { _id: 1 } },
            ]);

            // Map posts data to ensure all 7 days are included
            const formattedPostsData = last7DaysArray.map((date) => {
                const dayData = postsData.find((item) => item._id === date);
                return {
                    date: date,
                    posts: dayData ? dayData.posts : 0,
                };
            });

            // Get recent transactions
            const recentTransactionsList = await modelRechargeUser
                .find()
                .sort({ createdAt: -1 })
                .limit(5)
                .populate('userId', 'fullName');

            const formattedRecentTransactions = recentTransactionsList.map((transaction) => ({
                _id: transaction._id.toString(),
                userId: transaction.userId._id || transaction.userId,
                username: transaction.userId.fullName || 'Unknown User',
                amount: transaction.amount,
                typePayment: transaction.typePayment,
                status: transaction.status,
                createdAt: transaction.createdAt,
            }));

            // Get top users by post count
            const topUsers = await modelPost.aggregate([
                {
                    $group: {
                        _id: '$userId',
                        posts: { $sum: 1 },
                    },
                },
                { $sort: { posts: -1 } },
                { $limit: 5 },
            ]);

            const topUsersWithDetails = await Promise.all(
                topUsers.map(async (user) => {
                    const userDetails = await modelUser.findById(user._id);
                    return {
                        id: user._id,
                        name: userDetails ? userDetails.fullName : 'Unknown User',
                        posts: user.posts,
                        avatar: userDetails ? userDetails.avatar : null,
                    };
                }),
            );

            // Revenue last 7 days
            const revenue7DaysAgg = await modelRechargeUser.aggregate([
                {
                    $match: {
                        status: 'success',
                        createdAt: { $gte: last7Days },
                    },
                },
                {
                    $group: {
                        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
                        revenue: { $sum: '$amount' },
                    },
                },
                { $sort: { _id: 1 } },
            ]);

            const formattedRevenueData = last7DaysArray.map((date) => {
                const dayData = revenue7DaysAgg.find((item) => item._id === date);
                return {
                    date,
                    revenue: dayData ? dayData.revenue : 0,
                };
            });

            // Posts by category
            const categoryLabels = {
                'phong-tro': 'Phòng trọ',
                'nha-nguyen-can': 'Nhà nguyên căn',
                'can-ho-chung-cu': 'Căn hộ chung cư',
                'can-ho-mini': 'Căn hộ mini',
            };
            const postsByCategoryAgg = await modelPost.aggregate([
                { $group: { _id: '$category', value: { $sum: 1 } } },
            ]);
            const postsByCategory = postsByCategoryAgg.map((item) => ({
                type: categoryLabels[item._id] || item._id || 'Khác',
                value: item.value,
            }));

            // Payment methods distribution
            const paymentMethodsAgg = await modelRechargeUser.aggregate([
                { $group: { _id: '$typePayment', value: { $sum: 1 } } },
            ]);
            const paymentMethods = paymentMethodsAgg.map((item) => ({
                type: (item._id || 'Khác').toUpperCase(),
                value: item.value,
            }));

            // Mục 5: Phân biệt Tổng tiền nạp, Số dư chưa sử dụng, Số dư tạm giữ, Phí dịch vụ / Doanh thu thực thu, Hoàn tiền
            const balanceAgg = await modelUser.aggregate([
                { $match: { isDeleted: { $ne: true } } },
                {
                    $group: {
                        _id: null,
                        totalUnusedBalance: { $sum: '$balance' },
                        totalHeldBalance: { $sum: { $ifNull: ['$heldBalance', 0] } },
                    },
                },
            ]);
            const feeAgg = await modelBalanceTransaction.aggregate([
                { $match: { type: { $in: ['post_fee', 'renew_fee', 'vip_fee'] } } },
                { $group: { _id: null, total: { $sum: '$amount' } } },
            ]);
            const refundAgg = await modelBalanceTransaction.aggregate([
                { $match: { type: 'refund' } },
                { $group: { _id: null, total: { $sum: '$amount' } } },
            ]);

            const totalRecharged = totalRevenue.length > 0 ? totalRevenue[0].total : 0;
            const totalUnusedBalance = balanceAgg.length > 0 ? balanceAgg[0].totalUnusedBalance : 0;
            const totalHeldBalance = balanceAgg.length > 0 ? balanceAgg[0].totalHeldBalance : 0;
            const totalServiceFee = feeAgg.length > 0 ? feeAgg[0].total : 0;
            const totalRefunded = refundAgg.length > 0 ? refundAgg[0].total : 0;

            new OK({
                message: 'Lấy thống kê thành công',
                metadata: {
                    // User statistics
                    totalUsers,
                    newUsers,
                    userGrowth: parseFloat(userGrowth),

                    // Post statistics
                    totalPosts,
                    activePosts,
                    newPosts,
                    postGrowth: parseFloat(postGrowth),

                    // Transaction statistics
                    totalTransactions,
                    totalRevenue: totalRecharged,
                    totalRecharged,
                    totalUnusedBalance,
                    totalHeldBalance,
                    totalServiceFee,
                    totalRefunded,
                    recentTransactions,
                    transactionGrowth: parseFloat(transactionGrowth),

                    // Revenue statistics
                    recentRevenue: recentRevenue.length > 0 ? recentRevenue[0].total : 0,
                    revenueGrowth: parseFloat(revenueGrowth),

                    // Charts data
                    postsData: formattedPostsData,
                    revenueData: formattedRevenueData,
                    postsByCategory,
                    paymentMethods,

                    // Recent transactions
                    recentTransactions: formattedRecentTransactions,

                    // Top users
                    topUsers: topUsersWithDetails,
                },
            }).send(res);
        } catch (error) {
            console.error('Error in getAdminStats:', error);
            throw new BadRequestError('Lỗi khi lấy thống kê');
        }
    }

    async changePassword(req, res) {
        const { id } = req.user;
        const { oldPassword, newPassword, confirmPassword } = req.body;
        if (!oldPassword || !newPassword || !confirmPassword) {
            throw new BadRequestError('Vui lòng nhập đày đủ thông tin');
        }

        if (newPassword !== confirmPassword) {
            throw new BadRequestError('Mật khẩu không khớp');
        }

        const user = await modelUser.findById(id);
        if (!user) {
            throw new BadRequestError('Không tìm thấy người dùng');
        }

        const isMatch = await bcrypt.compare(oldPassword, user.password);
        if (!isMatch) {
            throw new BadRequestError('Mật khẩu cũ không chính xác');
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(newPassword, salt);

        user.password = hashedPassword;
        await user.save();
        new OK({ message: 'Đổi mật khẩu thành công' }).send(res);
    }

    async getRechargeUser(req, res) {
        const { id } = req.user;
        const rechargeUser = await modelRechargeUser.find({ userId: id });
        new OK({ message: 'Lấy thông tin nạp tiền thành công', metadata: rechargeUser }).send(res);
    }

    async updateUser(req, res) {
        const { id } = req.user;
        const { fullName, phone, email, address, avatar } = req.body;
        const user = await modelUser.findByIdAndUpdate(id, { fullName, phone, email, address, avatar }, { new: true });
        new OK({ message: 'Cập nhật thông tin thành công', metadata: user }).send(res);
    }

    async getUsers(req, res) {
        const dataUser = await modelUser.find({ isDeleted: { $ne: true } }).select('-password');
        const cccdCounts = {};
        dataUser.forEach((u) => {
            if (u.cccdNumber) {
                cccdCounts[u.cccdNumber] = (cccdCounts[u.cccdNumber] || 0) + 1;
            }
        });

        const data = await Promise.all(
            dataUser.map(async (user) => {
                const post = await modelPost.find({ userId: user._id, status: 'active', isDeleted: { $ne: true } });
                const totalPost = post.length;
                const totalSpent = post.reduce((sum, p) => sum + p.price, 0);
                const duplicateCccd = Boolean(user.cccdNumber && cccdCounts[user.cccdNumber] > 1);
                return { user, totalPost, totalSpent, duplicateCccd };
            }),
        );

        new OK({ message: 'Lấy danh sách người dùng thành công', metadata: data }).send(res);
    }

    async getRechargeStats(req, res) {
        try {
            // Get total transactions and revenue
            const totalTransactions = await modelRechargeUser.countDocuments();
            const totalRevenue = await modelRechargeUser.aggregate([
                { $match: { status: 'success' } },
                { $group: { _id: null, total: { $sum: '$amount' } } },
            ]);

            // Get recent transactions (last 7 days)
            const sevenDaysAgo = new Date();
            sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

            const recentTransactions = await modelRechargeUser.countDocuments({
                createdAt: { $gte: sevenDaysAgo },
            });

            // Get previous period transactions (7-14 days ago)
            const fourteenDaysAgo = new Date();
            fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);
            const previousPeriodTransactions = await modelRechargeUser.countDocuments({
                createdAt: {
                    $gte: fourteenDaysAgo,
                    $lt: sevenDaysAgo,
                },
            });

            // Calculate transaction growth
            const transactionGrowth =
                previousPeriodTransactions > 0
                    ? ((recentTransactions / previousPeriodTransactions) * 100 - 100).toFixed(1)
                    : 100;

            // Get recent revenue (last 7 days)
            const recentRevenue = await modelRechargeUser.aggregate([
                {
                    $match: {
                        createdAt: { $gte: sevenDaysAgo },
                        status: 'success',
                    },
                },
                { $group: { _id: null, total: { $sum: '$amount' } } },
            ]);

            // Get previous period revenue (7-14 days ago)
            const previousPeriodRevenue = await modelRechargeUser.aggregate([
                {
                    $match: {
                        createdAt: {
                            $gte: fourteenDaysAgo,
                            $lt: sevenDaysAgo,
                        },
                        status: 'success',
                    },
                },
                { $group: { _id: null, total: { $sum: '$amount' } } },
            ]);

            // Calculate revenue growth
            const revenueGrowth =
                previousPeriodRevenue.length > 0 && previousPeriodRevenue[0].total > 0
                    ? (
                          ((recentRevenue.length > 0 ? recentRevenue[0].total : 0) / previousPeriodRevenue[0].total) *
                              100 -
                          100
                      ).toFixed(1)
                    : 100;

            // Get recent transactions list with user details
            const recentTransactionsList = await modelRechargeUser
                .find()
                .sort({ createdAt: -1 })
                .limit(50)
                .populate('userId', 'fullName');

            const formattedTransactions = recentTransactionsList.map((transaction) => ({
                key: transaction._id.toString(),
                _id: transaction._id.toString(),
                username: transaction.userId?.fullName || 'Unknown User',
                amount: transaction.amount,
                typePayment: transaction.typePayment,
                status: transaction.status,
                transactionRef: transaction.transactionRef || '',
                gatewayVerified: Boolean(transaction.gatewayVerified),
                reconcileStatus: transaction.reconcileStatus || 'pending',
                reconcileNote: transaction.reconcileNote || '',
                createdAt: transaction.createdAt,
            }));

            new OK({
                message: 'Lấy thống kê nạp tiền thành công',
                metadata: {
                    totalTransactions,
                    totalRevenue: totalRevenue.length > 0 ? totalRevenue[0].total : 0,
                    recentTransactions,
                    transactionGrowth: parseFloat(transactionGrowth),
                    recentRevenue: recentRevenue.length > 0 ? recentRevenue[0].total : 0,
                    revenueGrowth: parseFloat(revenueGrowth),
                    transactions: formattedTransactions,
                },
            }).send(res);
        } catch (error) {
            console.error('Error in getRechargeStats:', error);
            throw new BadRequestError('Lỗi khi lấy thống kê nạp tiền');
        }
    }

    async searchKeyword(req, res) {
        const { keyword } = req.query;
        if (!keyword) {
            const hotSearch = await modelKeyWordSearch.find().sort({ count: -1 }).limit(5);
            return new OK({ message: 'Lấy từ khóa tìm kiếm thành công', metadata: hotSearch }).send(res);
        } else {
            const result = await AiSearchKeyword(keyword);
            return new OK({ message: 'Lấy từ khóa tìm kiếm thành công', metadata: result }).send(res);
        }
    }

    async addSearchKeyword(req, res) {
        const { title } = req.body;
        const keyWordSearch = await modelKeyWordSearch.findOne({ title });
        if (keyWordSearch) {
            keyWordSearch.count++;
            await keyWordSearch.save();
        } else {
            await modelKeyWordSearch.create({ title, count: 1 });
        }
        return new OK({ message: 'Thêm từ khóa tìm kiếm thành công' }).send(res);
    }

    async forgotPassword(req, res) {
        const { email } = req.body;
        if (!email) {
            throw new BadRequestError('Vui lòng nhập email');
        }

        const user = await modelUser.findOne({ email });
        if (!user) {
            throw new BadRequestError('Email không tồn tại');
        }

        const token = jwt.sign({ id: user._id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '15m' });
        const otp = await otpGenerator.generate(6, {
            digits: true,
            lowerCaseAlphabets: false,
            upperCaseAlphabets: false,
            specialChars: false,
        });

        const saltRounds = 10;

        bcrypt.hash(otp, saltRounds, async function (err, hash) {
            if (err) {
                console.error('Error hashing OTP:', err);
            } else {
                await modelOtp.create({
                    email: user.email,
                    otp: hash,
                    type: 'forgotPassword',
                });
                await sendMailForgotPassword(email, otp);

                return res
                    .setHeader('Set-Cookie', [
                        `tokenResetPassword=${token};  Secure; Max-Age=300; Path=/; SameSite=Strict`,
                    ])
                    .status(200)
                    .json({ message: 'Gửi thành công !!!' });
            }
        });
    }

    async resetPassword(req, res) {
        const token = req.cookies.tokenResetPassword;
        const { otp, password } = req.body;

        if (!token) {
            throw new BadRequestError('Vui lòng gửi yêu cầu quên mật khẩu');
        }

        const decode = jwt.verify(token, process.env.JWT_SECRET);
        if (!decode) {
            throw new BadRequestError('Sai mã OTP hoặc đã hết hạn, vui lòng lấy OTP mới');
        }

        const findOTP = await modelOtp.findOne({ email: decode.email }).sort({ createdAt: -1 });
        if (!findOTP) {
            throw new BadRequestError('Sai mã OTP hoặc đã hết hạn, vui lòng lấy OTP mới');
        }

        // So sánh OTP
        const isMatch = await bcrypt.compare(otp, findOTP.otp);
        if (!isMatch) {
            throw new BadRequestError('Sai mã OTP hoặc đã hết hạn, vui lòng lấy OTP mới');
        }

        // Hash mật khẩu mới
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        // Tìm người dùng
        const findUser = await modelUser.findOne({ email: decode.email });
        if (!findUser) {
            throw new BadRequestError('Người dùng không tồn tại');
        }

        // Cập nhật mật khẩu mới
        findUser.password = hashedPassword;
        await findUser.save();

        // Xóa OTP sau khi đặt lại mật khẩu thành công
        await modelOtp.deleteOne({ email: decode.email });
        res.clearCookie('tokenResetPassword');
        return new OK({ message: 'Đặt lại mật khẩu thành công' }).send(res);
    }
}

module.exports = new controllerUsers();
