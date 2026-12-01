import { Layout, Menu, Avatar, Typography, Row, Col, Tag, Card, Alert, Button, Modal, Form, Input, message } from 'antd';
import {
    UserOutlined,
    FileTextOutlined,
    DollarCircleOutlined,
    LockOutlined,
    ShopOutlined,
    UploadOutlined,
    HeartOutlined,
    CalendarOutlined,
    FlagOutlined,
    SafetyCertificateOutlined,
} from '@ant-design/icons';
import { useSearchParams } from 'react-router-dom';
import Header from '../../Components/Header/Header';
import { useState, useEffect, useRef } from 'react';
import PersonalInfo from './Components/PersonalInfo/PersonalInfo';
import ManagerPost from './Components/ManagerPost/ManagerPost';
import { useStore } from '../../hooks/useStore';
import { requestBecomeLandlord, requestUploadCccd } from '../../config/request';
import RechargeUser from './Components/RechargeUser/RechargeUser';
import ChangePassword from './Components/ChangePassword/ChangePassword';
import SavedPosts from './Components/SavedPosts/SavedPosts';
import BookingManager from './Components/BookingManager/BookingManager';
import MyReports from './Components/MyReports/MyReports';
import AccountSecurity from './Components/AccountSecurity/AccountSecurity';

import userNotFound from '../../assets/images/img_default.svg';

const { Sider, Content } = Layout;
const { Title, Text } = Typography;

function InfoUser() {
    const [searchParams, setSearchParams] = useSearchParams();
    const initialTab = searchParams.get('tab') || 'personal';
    const [selectedMenu, setSelectedMenu] = useState(initialTab);
    const autoOpenCreate = searchParams.get('action') === 'create';

    useEffect(() => {
        const tabParam = searchParams.get('tab');
        if (tabParam) {
            setSelectedMenu(tabParam);
        }
    }, [searchParams]);

    useEffect(() => {
        const paymentStatus = searchParams.get('payment_status');
        if (paymentStatus === 'success') {
            message.success('Giao dịch nạp tiền thành công!');
            searchParams.delete('payment_status');
            setSearchParams(searchParams);
        } else if (paymentStatus === 'failed') {
            message.error('Giao dịch nạp tiền thất bại!');
            searchParams.delete('payment_status');
            setSearchParams(searchParams);
        }
    }, [searchParams, setSearchParams]);

    const { dataUser, fetchAuth } = useStore();
    // Mục 5: Chỉ tài khoản Chủ trọ mới được nạp tiền và đăng bài (Admin không tự đăng tin)
    const canPost = dataUser?.role === 'landlord';
    const [landlordModalOpen, setLandlordModalOpen] = useState(false);
    const [isReverifyMode, setIsReverifyMode] = useState(false);
    const [submittingLandlord, setSubmittingLandlord] = useState(false);
    const [cccdFront, setCccdFront] = useState('');
    const [cccdBack, setCccdBack] = useState('');
    const [uploadingSide, setUploadingSide] = useState('');
    const frontInputRef = useRef(null);
    const backInputRef = useRef(null);
    const [landlordForm] = Form.useForm();

    const handleOpenLandlordModal = (reverify = false) => {
        setIsReverifyMode(Boolean(reverify));
        landlordForm.setFieldsValue({
            fullName: dataUser?.fullName || '',
            phone: dataUser?.phone || '',
            address: dataUser?.address || '',
            cccdNumber: '',
            note: dataUser?.landlordNote || '',
        });
        setCccdFront(dataUser?.cccdFront || '');
        setCccdBack(dataUser?.cccdBack || '');
        setLandlordModalOpen(true);
    };

    const handleUploadCccd = async (e, side) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const formData = new FormData();
        formData.append('image', file);
        try {
            setUploadingSide(side);
            const res = await requestUploadCccd(formData);
            const url = res?.image;
            if (url) {
                if (side === 'front') setCccdFront(url);
                else setCccdBack(url);
                message.success(`Đã tải lên ảnh CCCD mặt ${side === 'front' ? 'trước' : 'sau'}`);
            }
        } catch (error) {
            message.error(error?.response?.data?.message || 'Tải ảnh lên thất bại');
        } finally {
            setUploadingSide('');
            e.target.value = '';
        }
    };

    const handleSubmitLandlordRequest = async () => {
        try {
            const values = await landlordForm.validateFields();
            if (!cccdFront || !cccdBack) {
                message.warning('Vui lòng tải lên đầy đủ ảnh CCCD mặt trước và mặt sau');
                return;
            }
            setSubmittingLandlord(true);
            const res = await requestBecomeLandlord({
                ...values,
                cccdFront,
                cccdBack,
                isReverify: isReverifyMode,
            });
            message.success(res.message);
            setLandlordModalOpen(false);
            await fetchAuth();
        } catch (error) {
            if (!error?.errorFields) {
                message.error(error?.response?.data?.message || 'Gửi yêu cầu thất bại');
            }
        } finally {
            setSubmittingLandlord(false);
        }
    };

    const roleLabel =
        dataUser?.isAdmin || dataUser?.role === 'admin'
            ? { text: 'Quản trị viên', color: 'red' }
            : dataUser?.role === 'landlord'
              ? { text: 'Chủ trọ', color: 'gold' }
              : { text: 'Người thuê trọ', color: 'blue' };

    const menuItems = [
        {
            key: 'personal',
            icon: <UserOutlined />,
            label: 'Thông tin cá nhân',
        },
        {
            key: 'favourites',
            icon: <HeartOutlined />,
            label: 'Tin đã lưu',
        },
        {
            key: 'my-bookings',
            icon: <CalendarOutlined />,
            label: 'Lịch xem phòng',
        },
        {
            key: 'my-reports',
            icon: <FlagOutlined />,
            label: 'Báo cáo của tôi',
        },
        {
            key: 'security-account',
            icon: <SafetyCertificateOutlined />,
            label: 'Chặn & Tài khoản',
        },
        {
            key: 'change-password',
            icon: <LockOutlined />,
            label: 'Đổi mật khẩu',
        },
        ...(canPost
            ? [
                  {
                      key: 'posts',
                      icon: <FileTextOutlined />,
                      label: 'Quản lý bài viết',
                  },
                  {
                      key: 'bookings',
                      icon: <CalendarOutlined />,
                      label: 'Lịch hẹn khách xem',
                  },
                  {
                      key: 'recharge',
                      icon: <DollarCircleOutlined />,
                      label: 'Nạp tiền',
                  },
              ]
            : []),
    ];

    const handleMenuClick = (e) => {
        setSelectedMenu(e.key);
    };

    return (
        <Layout style={{ minHeight: '100vh', maxWidth: '1200px', width: '92%', margin: '92px auto 40px' }}>
            <Header />
            <Layout
                style={{
                    marginTop: '20px',
                    borderRadius: '8px',
                    overflow: 'hidden',
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
                }}
            >
                <Sider
                    width={300}
                    theme="light"
                    style={{
                        padding: '20px 0',
                        borderRight: '1px solid #f0f0f0',
                        background: 'linear-gradient(to bottom, #f9f9f9, #ffffff)',
                    }}
                >
                    <div
                        style={{
                            textAlign: 'center',
                            background: 'linear-gradient(135deg, #991b2e 0%, #e51f40 100%)',
                            margin: '-20px -20px 20px -20px',
                            padding: '30px 20px',
                            color: 'white',
                            width: '107%',
                        }}
                    >
                        <Avatar
                            size={100}
                            src={dataUser?.avatar || userNotFound}
                            icon={<UserOutlined />}
                            style={{
                                border: '4px solid white',
                                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
                            }}
                        />
                        <Title level={4} style={{ marginTop: 16, marginBottom: 6, color: 'white' }}>
                            {dataUser.fullName}
                        </Title>
                        <Tag color={roleLabel.color} style={{ marginBottom: 8, fontWeight: 600 }}>
                            {roleLabel.text}
                        </Tag>
                        <Row>
                            <Col span={24}>
                                <Text style={{ color: 'rgba(255, 255, 255, 0.85)' }}>
                                    Số điện thoại {dataUser.phone}
                                </Text>
                            </Col>
                            <Col span={24}>
                                <Text style={{ color: 'rgba(255, 255, 255, 0.85)' }}>
                                    Số dư khả dụng: {Number(dataUser?.balance || 0).toLocaleString()} VNĐ
                                </Text>
                            </Col>
                            {Number(dataUser?.heldBalance || 0) > 0 && (
                                <Col span={24}>
                                    <Text style={{ color: '#fde68a', fontSize: 12 }}>
                                        Đang tạm giữ chờ duyệt: {Number(dataUser.heldBalance).toLocaleString()} VNĐ
                                    </Text>
                                </Col>
                            )}
                        </Row>
                    </div>
                    <Menu
                        mode="inline"
                        selectedKeys={[selectedMenu]}
                        items={menuItems}
                        onClick={handleMenuClick}
                        style={{
                            borderRight: 0,
                            fontSize: '16px',
                        }}
                    />
                </Sider>
                <Content style={{ padding: '24px', background: '#fff' }}>
                    {dataUser?.warnings?.length > 0 && (
                        <Alert
                            type="warning"
                            showIcon
                            style={{ marginBottom: 16 }}
                            message={`Tài khoản của bạn có ${dataUser.warnings.length} cảnh báo từ Quản trị viên`}
                            description={dataUser.warnings[dataUser.warnings.length - 1]?.message}
                        />
                    )}

                    {dataUser?._id && !dataUser?.isAdmin && dataUser?.role !== 'admin' && (
                        <>
                            {dataUser.landlordStatus === 'pending' && (
                                <Alert
                                    type="warning"
                                    showIcon
                                    style={{ marginBottom: 16 }}
                                    message="Hồ sơ xác minh Chủ trọ đang chờ Admin xét duyệt"
                                    description="Thông tin CCCD 2 mặt của bạn đã được gửi. Sau khi Admin phê duyệt, bạn sẽ có quyền nạp tiền và đăng tin."
                                />
                            )}

                            {!canPost && dataUser.landlordStatus !== 'pending' && (
                                <Alert
                                    type={
                                        dataUser.landlordStatus === 'rejected' || dataUser.landlordStatus === 'revoked'
                                            ? 'error'
                                            : dataUser.landlordStatus === 'need_more_info'
                                              ? 'warning'
                                              : 'info'
                                    }
                                    showIcon
                                    style={{ marginBottom: 16 }}
                                    message={
                                        dataUser.landlordStatus === 'need_more_info'
                                            ? 'Admin yêu cầu bổ sung hồ sơ Chủ trọ'
                                            : dataUser.landlordStatus === 'rejected'
                                              ? 'Yêu cầu lên Chủ trọ trước đó bị từ chối'
                                              : dataUser.landlordStatus === 'revoked'
                                                ? 'Quyền đăng tin Chủ trọ đã bị thu hồi'
                                                : 'Bạn đang dùng tài khoản Người thuê trọ (tìm kiếm, nhắn tin, đặt lịch miễn phí)'
                                    }
                                    description={
                                        dataUser.landlordAdminReason
                                            ? `Lý do / Yêu cầu từ Admin: ${dataUser.landlordAdminReason}`
                                            : 'Để đăng tin cho thuê phòng, vui lòng gửi thông tin xác minh CCCD 2 mặt để Admin xét duyệt.'
                                    }
                                    action={
                                        <Button
                                            type="primary"
                                            icon={<ShopOutlined />}
                                            onClick={() => handleOpenLandlordModal(false)}
                                            style={{ background: '#e51f40', borderColor: '#e51f40' }}
                                        >
                                            {dataUser.landlordStatus === 'need_more_info'
                                                ? 'Bổ sung & gửi lại hồ sơ'
                                                : dataUser.landlordStatus === 'rejected' || dataUser.landlordStatus === 'revoked'
                                                  ? 'Gửi lại hồ sơ xác minh'
                                                  : 'Đăng ký làm Chủ trọ'}
                                        </Button>
                                    }
                                />
                            )}

                            {canPost && dataUser.landlordStatus !== 'pending' && (
                                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 10 }}>
                                    <Button size="small" icon={<ShopOutlined />} onClick={() => handleOpenLandlordModal(true)}>
                                        Xác minh lại thông tin định danh CCCD
                                    </Button>
                                </div>
                            )}

                            <Modal
                                title={isReverifyMode ? 'Xác minh lại định danh Chủ trọ (CCCD)' : 'Đăng ký / Bổ sung hồ sơ xác minh Chủ trọ'}
                                open={landlordModalOpen}
                                onCancel={() => setLandlordModalOpen(false)}
                                onOk={handleSubmitLandlordRequest}
                                okText="Gửi yêu cầu xét duyệt"
                                cancelText="Hủy"
                                confirmLoading={submittingLandlord}
                            >
                                <Form form={landlordForm} layout="vertical">
                                    <Form.Item
                                        label="Họ và tên chủ trọ"
                                        name="fullName"
                                        rules={[{ required: true, message: 'Vui lòng nhập họ tên' }]}
                                    >
                                        <Input placeholder="Nhập họ tên thật" />
                                    </Form.Item>
                                    <Form.Item
                                        label="Số điện thoại liên hệ"
                                        name="phone"
                                        rules={[{ required: true, message: 'Vui lòng nhập số điện thoại' }]}
                                    >
                                        <Input placeholder="Nhập số điện thoại" />
                                    </Form.Item>
                                    <Form.Item
                                        label="Số CCCD / CMND"
                                        name="cccdNumber"
                                        rules={[
                                            { required: true, message: 'Vui lòng nhập số CCCD' },
                                            { pattern: /^\d{12}$/, message: 'Số CCCD phải gồm đúng 12 chữ số' },
                                        ]}
                                    >
                                        <Input maxLength={12} placeholder="Nhập số CCCD 12 số" />
                                    </Form.Item>
                                    <Form.Item
                                        label="Địa chỉ khu trọ / nhà cho thuê"
                                        name="address"
                                        rules={[{ required: true, message: 'Vui lòng nhập địa chỉ nhà trọ' }]}
                                    >
                                        <Input placeholder="VD: 340 Huỳnh Văn Lũy, Phú Lợi, Thủ Dầu Một, Bình Dương" />
                                    </Form.Item>
                                    <Row gutter={12} style={{ marginBottom: 16 }}>
                                        <Col span={12}>
                                            <div style={{ marginBottom: 6, fontWeight: 500 }}>
                                                <span style={{ color: '#ff4d4f' }}>* </span>Ảnh CCCD mặt trước
                                            </div>
                                            <input
                                                ref={frontInputRef}
                                                type="file"
                                                accept="image/*"
                                                style={{ display: 'none' }}
                                                onChange={(e) => handleUploadCccd(e, 'front')}
                                            />
                                            <Button
                                                icon={<UploadOutlined />}
                                                loading={uploadingSide === 'front'}
                                                onClick={() => frontInputRef.current?.click()}
                                                block
                                            >
                                                {cccdFront ? 'Đổi ảnh mặt trước' : 'Tải ảnh mặt trước'}
                                            </Button>
                                            {cccdFront && (
                                                <img
                                                    src={cccdFront}
                                                    alt="CCCD mặt trước"
                                                    style={{ width: '100%', height: 110, objectFit: 'cover', marginTop: 8, borderRadius: 6, border: '1px solid #eee' }}
                                                />
                                            )}
                                        </Col>
                                        <Col span={12}>
                                            <div style={{ marginBottom: 6, fontWeight: 500 }}>
                                                <span style={{ color: '#ff4d4f' }}>* </span>Ảnh CCCD mặt sau
                                            </div>
                                            <input
                                                ref={backInputRef}
                                                type="file"
                                                accept="image/*"
                                                style={{ display: 'none' }}
                                                onChange={(e) => handleUploadCccd(e, 'back')}
                                            />
                                            <Button
                                                icon={<UploadOutlined />}
                                                loading={uploadingSide === 'back'}
                                                onClick={() => backInputRef.current?.click()}
                                                block
                                            >
                                                {cccdBack ? 'Đổi ảnh mặt sau' : 'Tải ảnh mặt sau'}
                                            </Button>
                                            {cccdBack && (
                                                <img
                                                    src={cccdBack}
                                                    alt="CCCD mặt sau"
                                                    style={{ width: '100%', height: 110, objectFit: 'cover', marginTop: 8, borderRadius: 6, border: '1px solid #eee' }}
                                                />
                                            )}
                                        </Col>
                                    </Row>
                                    <Form.Item label="Thông tin thêm (số lượng phòng, loại hình...)" name="note">
                                        <Input.TextArea rows={3} placeholder="VD: Dãy trọ 12 phòng khép kín gần ĐH Thủ Dầu Một" />
                                    </Form.Item>
                                </Form>
                            </Modal>
                        </>
                    )}
                    <Card
                        style={{
                            borderRadius: '8px',
                            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)',
                        }}
                        title={
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <Title level={3} style={{ margin: 0 }}>
                                    {selectedMenu === 'personal' && 'Thông tin cá nhân'}
                                    {selectedMenu === 'favourites' && 'Tin đã lưu'}
                                    {selectedMenu === 'my-bookings' && 'Lịch xem phòng của tôi'}
                                    {selectedMenu === 'my-reports' && 'Kết quả xử lý báo cáo của tôi'}
                                    {selectedMenu === 'security-account' && 'Người dùng đã chặn & Tài khoản'}
                                    {selectedMenu === 'posts' && 'Quản lý bài viết'}
                                    {selectedMenu === 'bookings' && 'Lịch hẹn khách xem phòng'}
                                    {selectedMenu === 'recharge' && 'Ví tiền, Biến động số dư & Hỗ trợ'}
                                    {selectedMenu === 'change-password' && 'Đổi mật khẩu'}
                                </Title>
                            </div>
                        }
                    >
                        {selectedMenu === 'personal' && <PersonalInfo />}
                        {selectedMenu === 'favourites' && <SavedPosts />}
                        {selectedMenu === 'my-bookings' && <BookingManager mode="tenant" />}
                        {selectedMenu === 'my-reports' && <MyReports />}
                        {selectedMenu === 'security-account' && <AccountSecurity />}
                        {selectedMenu === 'posts' && canPost && <ManagerPost autoOpenCreate={autoOpenCreate} />}
                        {selectedMenu === 'bookings' && canPost && <BookingManager mode="landlord" />}
                        {selectedMenu === 'recharge' && canPost && <RechargeUser />}
                        {selectedMenu === 'change-password' && <ChangePassword />}
                    </Card>
                </Content>
            </Layout>
        </Layout>
    );
}

export default InfoUser;
