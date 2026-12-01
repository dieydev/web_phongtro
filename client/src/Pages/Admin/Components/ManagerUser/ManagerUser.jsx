import {
    Table,
    Card,
    Row,
    Col,
    Statistic,
    Select,
    Tag,
    Segmented,
    Button,
    Space,
    Modal,
    Descriptions,
    Image,
    Input,
    Alert,
    Popconfirm,
    message,
} from 'antd';
import {
    UserOutlined,
    UserAddOutlined,
    DollarOutlined,
    CheckOutlined,
    CloseOutlined,
    IdcardOutlined,
    LockOutlined,
    UnlockOutlined,
    WarningOutlined,
    StopOutlined,
    ExclamationCircleOutlined,
} from '@ant-design/icons';
import classNames from 'classnames/bind';
import styles from './ManagerUser.module.scss';
import { useEffect, useState } from 'react';
import {
    requestGetUsers,
    requestAdminUpdateUserRole,
    requestApproveLandlord,
    requestAdminToggleUserLock,
    requestAdminWarnUser,
    requestAdminRevokeLandlord,
} from '../../../../config/request';

const cx = classNames.bind(styles);

function ManagerUser({ defaultRoleFilter = 'all' }) {
    const [userData, setUserData] = useState([]);
    const [roleFilter, setRoleFilter] = useState(defaultRoleFilter);
    const [loading, setLoading] = useState(false);
    const [viewingUser, setViewingUser] = useState(null);
    const [kycReason, setKycReason] = useState('');
    const [actionModal, setActionModal] = useState(null); // { type: 'lock'|'warn'|'revoke', user }
    const [actionReason, setActionReason] = useState('');
    const [stats, setStats] = useState({
        totalUsers: 0,
        newUsers: 0,
        totalRevenue: 0,
    });

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await requestGetUsers();
            const data = res.metadata || [];
            setUserData(data);

            const now = new Date();
            const thirtyDaysAgo = new Date(now.setDate(now.getDate() - 30));

            setStats({
                totalUsers: data.length,
                newUsers: data.filter((item) => new Date(item.user.createdAt) > thirtyDaysAgo).length,
                totalRevenue: data.reduce((sum, item) => sum + (item.totalSpent || 0), 0),
            });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        setRoleFilter(defaultRoleFilter);
    }, [defaultRoleFilter]);

    useEffect(() => {
        fetchData();
    }, []);

    const filteredUsers =
        roleFilter === 'all'
            ? userData
            : userData.filter((item) => {
                const r = item.user?.isAdmin ? 'admin' : item.user?.role || 'user';
                return r === roleFilter;
            });

    const handleRoleChange = async (userId, newRole) => {
        try {
            await requestAdminUpdateUserRole({ userId, role: newRole });
            message.success('Đã cập nhật vai trò người dùng');
            fetchData();
        } catch (error) {
            message.error(error?.response?.data?.message || 'Cập nhật vai trò thất bại');
        }
    };

    const handleApproveLandlord = async (userId, action, reason = '') => {
        try {
            const res = await requestApproveLandlord({ userId, action, reason });
            message.success(res.message);
            setViewingUser(null);
            setKycReason('');
            fetchData();
        } catch (error) {
            message.error(error?.response?.data?.message || 'Xử lý yêu cầu thất bại');
        }
    };

    const handleUnlock = async (userId) => {
        try {
            const res = await requestAdminToggleUserLock({ userId, locked: false });
            message.success(res.message);
            fetchData();
        } catch (error) {
            message.error(error?.response?.data?.message || 'Mở khóa thất bại');
        }
    };

    const handleConfirmAction = async () => {
        if (!actionModal) return;
        const { type, user } = actionModal;
        try {
            if (type === 'lock') {
                const res = await requestAdminToggleUserLock({ userId: user._id, locked: true, reason: actionReason });
                message.success(res.message);
            } else if (type === 'warn') {
                const res = await requestAdminWarnUser({ userId: user._id, message: actionReason });
                message.success(res.message);
            } else if (type === 'revoke') {
                const res = await requestAdminRevokeLandlord({ userId: user._id, reason: actionReason });
                message.success(res.message);
            }
            setActionModal(null);
            setActionReason('');
            fetchData();
        } catch (error) {
            message.error(error?.response?.data?.message || 'Thao tác thất bại');
        }
    };

    const columns = [
        {
            title: 'Họ và tên',
            key: 'fullName',
            render: (_, record) => (
                <div>
                    <div style={{ fontWeight: 600 }}>{record.user?.fullName}</div>
                    <Space size={4} wrap style={{ marginTop: 4 }}>
                        {record.user?.isLocked && (
                            <Tag color="red" icon={<LockOutlined />}>
                                Đang khóa
                            </Tag>
                        )}
                        {record.user?.warnings?.length > 0 && (
                            <Tag color="orange" icon={<WarningOutlined />}>
                                {record.user.warnings.length} cảnh báo
                            </Tag>
                        )}
                        {record.duplicateCccd && (
                            <Tag color="volcano" icon={<ExclamationCircleOutlined />}>
                                Trùng CCCD!
                            </Tag>
                        )}
                    </Space>
                </div>
            ),
        },
        {
            title: 'Email / Tài khoản',
            dataIndex: ['user', 'email'],
            key: 'email',
        },
        {
            title: 'Số điện thoại',
            dataIndex: ['user', 'phone'],
            key: 'phone',
        },
        {
            title: 'Vai trò',
            key: 'role',
            render: (_, record) => {
                const currentRole = record.user?.isAdmin ? 'admin' : record.user?.role || 'user';
                return (
                    <Select
                        value={currentRole}
                        size="small"
                        style={{ width: 135 }}
                        onChange={(val) => handleRoleChange(record.user._id, val)}
                        options={[
                            { value: 'user', label: <Tag color="blue">Người thuê</Tag> },
                            { value: 'landlord', label: <Tag color="gold">Chủ trọ</Tag> },
                            { value: 'admin', label: <Tag color="red">Admin</Tag> },
                        ]}
                    />
                );
            },
        },
        {
            title: 'Hồ sơ Chủ trọ (KYC)',
            key: 'landlordStatus',
            render: (_, record) => {
                const status = record.user?.landlordStatus;
                const hasProfile = Boolean(record.user?.cccdFront || record.user?.cccdBack || (status && status !== 'none'));
                const statusTagMap = {
                    pending: { color: 'orange', text: 'Chờ duyệt CCCD' },
                    need_more_info: { color: 'purple', text: 'Chờ bổ sung hồ sơ' },
                    approved: { color: 'green', text: 'Đã duyệt' },
                    rejected: { color: 'red', text: 'Đã từ chối' },
                    revoked: { color: 'volcano', text: 'Đã thu hồi quyền' },
                };
                const cfg = statusTagMap[status] || { color: 'default', text: '-' };

                return (
                    <Space direction="vertical" size={4}>
                        <Tag color={cfg.color}>{cfg.text}</Tag>
                        {hasProfile && (
                            <Space size="small" wrap>
                                <Button
                                    size="small"
                                    icon={<IdcardOutlined />}
                                    onClick={() => {
                                        setViewingUser({ ...record.user, duplicateCccd: record.duplicateCccd });
                                        setKycReason('');
                                    }}
                                >
                                    Hồ sơ CCCD
                                </Button>
                                {status === 'pending' && (
                                    <Button
                                        size="small"
                                        type="primary"
                                        style={{ backgroundColor: '#52c41a', borderColor: '#52c41a' }}
                                        icon={<CheckOutlined />}
                                        onClick={() => handleApproveLandlord(record.user._id, 'approve')}
                                    >
                                        Duyệt
                                    </Button>
                                )}
                            </Space>
                        )}
                    </Space>
                );
            },
        },
        {
            title: 'Số bài đăng',
            dataIndex: 'totalPost',
            key: 'totalPost',
        },
        {
            title: 'Quản trị tài khoản',
            key: 'controls',
            render: (_, record) => {
                const isTargetAdmin = record.user?.isAdmin || record.user?.role === 'admin';
                if (isTargetAdmin) return <Tag>Quản trị viên</Tag>;
                return (
                    <Space size={4} wrap>
                        {record.user?.isLocked ? (
                            <Popconfirm title="Mở khóa tài khoản này?" onConfirm={() => handleUnlock(record.user._id)} okText="Mở khóa" cancelText="Hủy">
                                <Button size="small" icon={<UnlockOutlined />}>
                                    Mở khóa
                                </Button>
                            </Popconfirm>
                        ) : (
                            <Button
                                size="small"
                                danger
                                icon={<LockOutlined />}
                                onClick={() => {
                                    setActionModal({ type: 'lock', user: record.user });
                                    setActionReason('');
                                }}
                            >
                                Khóa
                            </Button>
                        )}
                        <Button
                            size="small"
                            icon={<WarningOutlined />}
                            onClick={() => {
                                setActionModal({ type: 'warn', user: record.user });
                                setActionReason('');
                            }}
                        >
                            Cảnh báo
                        </Button>
                        {record.user?.role === 'landlord' && (
                            <Button
                                size="small"
                                danger
                                icon={<StopOutlined />}
                                onClick={() => {
                                    setActionModal({ type: 'revoke', user: record.user });
                                    setActionReason('');
                                }}
                            >
                                Thu hồi quyền
                            </Button>
                        )}
                    </Space>
                );
            },
        },
    ];

    return (
        <div className={cx('manager-user')}>
            <Row gutter={[16, 16]}>
                <Col xs={24} md={8}>
                    <Card>
                        <Statistic title="Tổng số người dùng" value={stats.totalUsers} prefix={<UserOutlined />} />
                    </Card>
                </Col>
                <Col xs={24} md={8}>
                    <Card>
                        <Statistic
                            title="Người dùng mới"
                            value={stats.newUsers}
                            prefix={<UserAddOutlined />}
                            valueStyle={{ color: '#3f8600' }}
                        />
                    </Card>
                </Col>

                <Col xs={24} md={8}>
                    <Card>
                        <Statistic
                            title="Giá trị phòng đăng hoạt động"
                            value={stats.totalRevenue}
                            prefix={<DollarOutlined />}
                            formatter={(value) => `${Number(value || 0).toLocaleString('vi-VN')} VNĐ`}
                            valueStyle={{ color: '#cf1322' }}
                        />
                    </Card>
                </Col>
            </Row>

            <Card
                style={{ marginTop: 16 }}
                title="Danh sách tài khoản"
                extra={
                    <Segmented
                        value={roleFilter}
                        onChange={setRoleFilter}
                        options={[
                            { label: `Tất cả (${userData.length})`, value: 'all' },
                            { label: 'Chủ trọ', value: 'landlord' },
                            { label: 'Người thuê', value: 'user' },
                            { label: 'Admin', value: 'admin' },
                        ]}
                    />
                }
            >
                <Table
                    columns={columns}
                    dataSource={filteredUsers}
                    loading={loading}
                    pagination={{ pageSize: 10 }}
                    rowKey={(record) => record.user._id}
                    scroll={{ x: 'max-content' }}
                />
            </Card>

            <Modal
                title="Hồ sơ xác minh Chủ trọ (CCCD)"
                open={Boolean(viewingUser)}
                onCancel={() => setViewingUser(null)}
                width={760}
                footer={[
                    <Button key="close" onClick={() => setViewingUser(null)}>
                        Đóng
                    </Button>,
                    viewingUser && (
                        <Button
                            key="need_more_info"
                            onClick={() => handleApproveLandlord(viewingUser._id, 'need_more_info', kycReason)}
                        >
                            Yêu cầu bổ sung hồ sơ
                        </Button>
                    ),
                    viewingUser && (
                        <Button
                            key="reject"
                            danger
                            icon={<CloseOutlined />}
                            onClick={() => handleApproveLandlord(viewingUser._id, 'reject', kycReason)}
                        >
                            Từ chối
                        </Button>
                    ),
                    viewingUser && (
                        <Button
                            key="approve"
                            type="primary"
                            style={{ backgroundColor: '#52c41a', borderColor: '#52c41a' }}
                            icon={<CheckOutlined />}
                            onClick={() => handleApproveLandlord(viewingUser._id, 'approve')}
                        >
                            Duyệt lên Chủ trọ
                        </Button>
                    ),
                ]}
            >
                {viewingUser && (
                    <div>
                        {viewingUser.duplicateCccd && (
                            <Alert
                                type="error"
                                showIcon
                                style={{ marginBottom: 14 }}
                                message="Cảnh báo trùng lặp CCCD!"
                                description={`Số CCCD ${viewingUser.cccdNumber} đã được sử dụng ở tài khoản khác trên hệ thống. Vui lòng kiểm tra kỹ trước khi duyệt!`}
                            />
                        )}
                        <Descriptions bordered column={2} style={{ marginBottom: 16 }}>
                            <Descriptions.Item label="Họ và tên">{viewingUser.fullName}</Descriptions.Item>
                            <Descriptions.Item label="Số điện thoại">{viewingUser.phone}</Descriptions.Item>
                            <Descriptions.Item label="Số CCCD">{viewingUser.cccdNumber || 'Chưa cung cấp'}</Descriptions.Item>
                            <Descriptions.Item label="Địa chỉ nhà trọ">{viewingUser.address || 'Chưa cung cấp'}</Descriptions.Item>
                            <Descriptions.Item label="Ghi chú" span={2}>
                                {viewingUser.landlordNote || 'Không có'}
                            </Descriptions.Item>
                        </Descriptions>
                        <Image.PreviewGroup>
                            <Row gutter={16} style={{ marginBottom: 16 }}>
                                <Col span={12}>
                                    <div style={{ fontWeight: 600, marginBottom: 8 }}>CCCD Mặt trước</div>
                                    {viewingUser.cccdFront ? (
                                        <Image
                                            src={viewingUser.cccdFront}
                                            alt="CCCD mặt trước"
                                            style={{ width: '100%', height: 200, objectFit: 'cover', borderRadius: 8 }}
                                        />
                                    ) : (
                                        <Tag>Chưa tải ảnh</Tag>
                                    )}
                                </Col>
                                <Col span={12}>
                                    <div style={{ fontWeight: 600, marginBottom: 8 }}>CCCD Mặt sau</div>
                                    {viewingUser.cccdBack ? (
                                        <Image
                                            src={viewingUser.cccdBack}
                                            alt="CCCD mặt sau"
                                            style={{ width: '100%', height: 200, objectFit: 'cover', borderRadius: 8 }}
                                        />
                                    ) : (
                                        <Tag>Chưa tải ảnh</Tag>
                                    )}
                                </Col>
                            </Row>
                        </Image.PreviewGroup>
                        <Input.TextArea
                            rows={2}
                            value={kycReason}
                            onChange={(e) => setKycReason(e.target.value)}
                            placeholder="Nhập lý do từ chối hoặc yêu cầu bổ sung hồ sơ (nếu có)..."
                        />
                    </div>
                )}
            </Modal>

            <Modal
                title={
                    actionModal?.type === 'lock'
                        ? `Khóa tài khoản: ${actionModal?.user?.fullName}`
                        : actionModal?.type === 'warn'
                            ? `Gửi cảnh báo tới: ${actionModal?.user?.fullName}`
                            : `Thu hồi quyền Chủ trọ: ${actionModal?.user?.fullName}`
                }
                open={Boolean(actionModal)}
                onCancel={() => setActionModal(null)}
                onOk={handleConfirmAction}
                okText="Xác nhận"
                okButtonProps={{ danger: actionModal?.type !== 'warn' }}
                cancelText="Hủy"
            >
                <Input.TextArea
                    rows={3}
                    value={actionReason}
                    onChange={(e) => setActionReason(e.target.value)}
                    placeholder="Nhập lý do / nội dung thông báo gửi tới người dùng..."
                />
            </Modal>
        </div>
    );
}

export default ManagerUser;
