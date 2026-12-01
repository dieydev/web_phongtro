import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
    Card,
    Typography,
    Button,
    Table,
    Space,
    Popconfirm,
    message,
    Row,
    Col,
    Statistic,
    Tag,
    Modal,
    Form,
    Input,
    InputNumber,
    Select,
    Divider,
} from 'antd';
import { Resizable } from 'react-resizable';
import 'react-resizable/css/styles.css';
import {
    FileTextOutlined,
    PlusOutlined,
    EditOutlined,
    DeleteOutlined,
    UploadOutlined,
    SwapOutlined,
    ClockCircleOutlined,
    CrownOutlined,
    EyeOutlined,
    DownloadOutlined,
} from '@ant-design/icons';
import classNames from 'classnames/bind';
import styles from './ManagerPost.module.scss';
import { exportToCsv } from '../../../../utils/exportCsv';
import AddPostForm from './AddPostForm'; // Import the form component
import {
    requestCancelPendingPost,
    requestDeletePost,
    requestGetPostByUserId,
    requestGetPricing,
    requestRenewPost,
    requestSubmitDraftPost,
    requestTogglePostVisibility,
    requestToggleRoomStatus,
    requestUpdateAvailableRooms,
    requestUpdatePost,
    requestUpgradeVipPost,
    requestUploadImages,
} from '../../../../config/request';
import { useStore } from '../../../../hooks/useStore';
import dayjs from 'dayjs';

const cx = classNames.bind(styles);
const { Title, Text } = Typography;

// Category mapping for display
const categoryMap = {
    'phong-tro': 'Phòng trọ',
    'nha-nguyen-can': 'Nhà nguyên căn',
    'can-ho-chung-cu': 'Căn hộ chung cư',
    'can-ho-mini': 'Căn hộ mini',
};

// NEW Checkbox options list (used for consistency)

const ResizableTitle = (props) => {
    const { onResize, width, ...restProps } = props;

    if (!width) {
        return <th {...restProps} />;
    }

    return (
        <Resizable
            width={width}
            height={0}
            handle={
                <span
                    className="react-resizable-handle"
                    onClick={(e) => {
                        e.stopPropagation();
                    }}
                />
            }
            onResize={onResize}
            draggableOpts={{ enableUserSelectHack: false }}
        >
            <th {...restProps} />
        </Resizable>
    );
};

function ManagerPost({ autoOpenCreate = false }) {
    const [posts, setPosts] = useState([]); // Initialize with fake data
    const [isFormVisible, setIsFormVisible] = useState(autoOpenCreate);
    const [editingPost, setEditingPost] = useState(null); // null for adding, post object for editing
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editImages, setEditImages] = useState([]);
    const [uploading, setUploading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [renewingPost, setRenewingPost] = useState(null);
    const [renewDays, setRenewDays] = useState(7);
    const [renewLoading, setRenewLoading] = useState(false);
    const [upgradingPost, setUpgradingPost] = useState(null);
    const [upgradeDays, setUpgradeDays] = useState(7);
    const [upgradeLoading, setUpgradeLoading] = useState(false);
    const [pricingList, setPricingList] = useState([]);
    const [editForm] = Form.useForm();
    const fileInputRef = useRef(null);

    const { dataUser, fetchAuth } = useStore();

    const fetchPosts = async () => {
        const res = await requestGetPostByUserId();
        setPosts(res.metadata);
    };

    useEffect(() => {
        fetchPosts();
        requestGetPricing()
            .then((res) => setPricingList(res?.metadata || []))
            .catch(() => {});
    }, []);

    // Calculate statistics using useMemo for efficiency
    const postStats = useMemo(() => {
        const stats = {
            total: posts.length,
            totalViews: 0,
            available: 0,
            rented: 0,
            vip: 0,
            expiringSoon: 0,
        };
        posts.forEach((post) => {
            stats.totalViews += Number(post.views || 0);
            if (post.roomStatus === 'rented') stats.rented++;
            else stats.available++;
            if (post.typeNews === 'vip') stats.vip++;
            if (post.endDate && dayjs(post.endDate).diff(dayjs(), 'day') <= 2) {
                stats.expiringSoon++;
            }
        });
        return stats;
    }, [posts]);

    const handleAddPost = () => {
        setEditingPost(null); // Ensure we are in "add" mode
        setIsFormVisible(true);
    };

    const handleDeletePost = async (postId) => {
        try {
            const data = {
                id: postId,
            };
            const res = await requestDeletePost(data);
            message.success(res.message);
            fetchPosts();
            fetchAuth();
        } catch (error) {
            message.error(error.response.data.message);
        }
    };

    useEffect(() => {
        if (autoOpenCreate) {
            setEditingPost(null);
            setIsFormVisible(true);
        }
    }, [autoOpenCreate]);

    const handleFormFinish = () => {
        fetchPosts();
        fetchAuth();
        setIsFormVisible(false);
        setEditingPost(null);
    };

    const handleFormCancel = () => {
        setIsFormVisible(false);
        setEditingPost(null);
    };

    const handleOpenEdit = (post) => {
        setEditingPost(post);
        setEditImages(post.images || []);
        editForm.setFieldsValue({
            title: post.title,
            category: post.category,
            price: post.price,
            area: post.area,
            location: post.location,
            phone: post.phone,
            description: post.description,
        });
        setIsEditModalOpen(true);
    };

    const handleUploadEditImages = async (e) => {
        const files = Array.from(e.target.files || []);
        if (!files.length) return;
        const formData = new FormData();
        files.forEach((f) => formData.append('images', f));
        try {
            setUploading(true);
            const res = await requestUploadImages(formData);
            if (res?.images?.length) {
                setEditImages((prev) => [...prev, ...res.images]);
                message.success(`Đã tải lên ${res.images.length} ảnh`);
            }
        } catch {
            message.error('Tải ảnh lên thất bại');
        } finally {
            setUploading(false);
            e.target.value = '';
        }
    };

    const handleSaveEdit = async () => {
        try {
            const values = await editForm.validateFields();
            setSaving(true);
            const res = await requestUpdatePost({
                id: editingPost._id,
                ...values,
                images: editImages,
            });
            message.success(res.message || 'Cập nhật bài viết thành công');
            setIsEditModalOpen(false);
            setEditingPost(null);
            fetchPosts();
        } catch (error) {
            if (!error?.errorFields) {
                message.error(error?.response?.data?.message || 'Cập nhật thất bại');
            }
        } finally {
            setSaving(false);
        }
    };

    const handleToggleRoomStatus = async (record) => {
        try {
            const nextStatus = record.roomStatus === 'rented' ? 'available' : 'rented';
            const res = await requestToggleRoomStatus({ id: record._id, roomStatus: nextStatus });
            message.success(res.message);
            fetchPosts();
        } catch (error) {
            message.error(error?.response?.data?.message || 'Cập nhật trạng thái phòng thất bại');
        }
    };

    const handleToggleVisibility = async (record) => {
        try {
            const res = await requestTogglePostVisibility({ id: record._id });
            message.success(res.message);
            fetchPosts();
        } catch (error) {
            message.error(error?.response?.data?.message || 'Không thể đổi trạng thái hiển thị');
        }
    };

    const handleChangeAvailableRooms = async (record, val) => {
        try {
            const res = await requestUpdateAvailableRooms({ id: record._id, availableRooms: Number(val ?? 0) });
            message.success(res.message);
            fetchPosts();
        } catch (error) {
            message.error(error?.response?.data?.message || 'Cập nhật số phòng trống thất bại');
        }
    };

    const handleSubmitDraft = async (record) => {
        try {
            const res = await requestSubmitDraftPost({ id: record._id });
            message.success(res.message);
            fetchPosts();
            fetchAuth();
        } catch (error) {
            message.error(error?.response?.data?.message || 'Không thể gửi duyệt bản nháp');
        }
    };

    const handleCancelPending = async (record) => {
        try {
            const res = await requestCancelPendingPost({ id: record._id });
            message.success(res.message);
            fetchPosts();
            fetchAuth();
        } catch (error) {
            message.error(error?.response?.data?.message || 'Không thể hủy yêu cầu duyệt');
        }
    };

    const getPackageCost = (typeNews, days) => {
        const matched = pricingList.find((p) => p.typeNews === typeNews && Number(p.days) === Number(days));
        if (matched) return matched.price;
        const vipMap = { 3: 50000, 7: 315000, 30: 1200000 };
        const normalMap = { 3: 10000, 7: 60000, 30: 1000000 };
        return typeNews === 'vip' ? vipMap[days] || 0 : normalMap[days] || 0;
    };

    const getRenewCost = (post, days) => {
        if (!post) return 0;
        return getPackageCost(post.typeNews, days);
    };

    const handleConfirmRenew = async () => {
        if (!renewingPost) return;
        try {
            setRenewLoading(true);
            const res = await requestRenewPost({ id: renewingPost._id, days: renewDays });
            message.success(res.message);
            setRenewingPost(null);
            fetchPosts();
            fetchAuth();
        } catch (error) {
            message.error(error?.response?.data?.message || 'Gia hạn bài viết thất bại');
        } finally {
            setRenewLoading(false);
        }
    };

    const handleConfirmUpgradeVip = async () => {
        if (!upgradingPost) return;
        try {
            setUpgradeLoading(true);
            const res = await requestUpgradeVipPost({ id: upgradingPost._id, days: upgradeDays });
            message.success(res.message);
            setUpgradingPost(null);
            fetchPosts();
            fetchAuth();
        } catch (error) {
            message.error(error?.response?.data?.message || 'Nâng cấp VIP thất bại');
        } finally {
            setUpgradeLoading(false);
        }
    };

    // Define columns for the posts table
    const [columns, setColumns] = useState([
        {
            title: 'Tiêu đề',
            dataIndex: 'title',
            key: 'title',
            ellipsis: true,
            width: 200,
        },
        {
            title: 'Giá (VNĐ)',
            dataIndex: 'price',
            key: 'price',
            width: 120,
            render: (price) => price?.toLocaleString('vi-VN'),
        },
        {
            title: 'Loại hình',
            dataIndex: 'category',
            key: 'category',
            width: 150,
            render: (category) => categoryMap[category] || category, // Use display name
        },
        {
            title: 'Diện tích (m²)',
            dataIndex: 'area',
            key: 'area',
            width: 120,
        },
        {
            title: 'Địa chỉ',
            dataIndex: 'location',
            key: 'location',
            ellipsis: true,
            width: 220,
        },
        {
            title: 'Tình trạng & Số phòng',
            dataIndex: 'roomStatus',
            key: 'roomStatus',
            width: 185,
            render: (roomStatus, record) => {
                const isRented = roomStatus === 'rented';
                return (
                    <Space direction="vertical" size={4}>
                        <Tag color={isRented ? 'red' : 'green'}>
                            {isRented ? 'Đã cho thuê (0)' : `Còn ${record.availableRooms ?? 1} phòng`}
                        </Tag>
                        <Space size={4}>
                            <InputNumber
                                size="small"
                                min={0}
                                max={100}
                                value={record.availableRooms ?? (isRented ? 0 : 1)}
                                style={{ width: 64 }}
                                onChange={(val) => handleChangeAvailableRooms(record, val)}
                            />
                            <Button
                                size="small"
                                icon={<SwapOutlined />}
                                onClick={() => handleToggleRoomStatus(record)}
                            >
                                {isRented ? 'Mở lại' : 'Hết phòng'}
                            </Button>
                        </Space>
                    </Space>
                );
            },
        },
        {
            title: 'Thời hạn tin',
            dataIndex: 'endDate',
            key: 'endDate',
            width: 165,
            render: (endDate, record) => {
                if (!endDate) {
                    return <Tag color="default">Tính từ lúc duyệt ({record.durationDays || 7} ngày)</Tag>;
                }
                const daysLeft = dayjs(endDate).diff(dayjs(), 'day');
                const isExpired = dayjs(endDate).isBefore(dayjs());
                return (
                    <Space direction="vertical" size={4}>
                        <span style={{ fontSize: 12 }}>{dayjs(endDate).format('DD/MM/YYYY')}</span>
                        {isExpired ? (
                            <Tag color="red">Đã hết hạn</Tag>
                        ) : daysLeft <= 2 ? (
                            <Tag color="orange">Sắp hết hạn ({Math.max(daysLeft, 0)} ngày)</Tag>
                        ) : (
                            <Tag color="blue">Còn {daysLeft} ngày</Tag>
                        )}
                        <Button
                            size="small"
                            icon={<ClockCircleOutlined />}
                            onClick={() => {
                                setRenewingPost(record);
                                setRenewDays(7);
                            }}
                        >
                            Gia hạn
                        </Button>
                    </Space>
                );
            },
        },
        {
            title: 'Lượt xem',
            dataIndex: 'views',
            key: 'views',
            width: 95,
            render: (views) => (
                <Tag icon={<EyeOutlined />} color="geekblue">
                    {Number(views || 0)}
                </Tag>
            ),
        },
        {
            title: 'Gói tin',
            dataIndex: 'typeNews',
            key: 'typeNews',
            width: 135,
            render: (typeNews, record) => (
                <Space direction="vertical" size={4}>
                    <Tag color={typeNews === 'vip' ? 'gold' : 'blue'} icon={typeNews === 'vip' ? <CrownOutlined /> : null}>
                        {typeNews === 'vip' ? 'Tin VIP' : 'Tin thường'}
                    </Tag>
                    {typeNews !== 'vip' && (
                        <Button
                            size="small"
                            style={{ borderColor: '#faad14', color: '#d48806' }}
                            icon={<CrownOutlined />}
                            onClick={() => {
                                setUpgradingPost(record);
                                setUpgradeDays(7);
                            }}
                        >
                            Lên VIP
                        </Button>
                    )}
                </Space>
            ),
        },
        {
            title: 'Kiểm duyệt & Hiển thị',
            dataIndex: 'status',
            key: 'status',
            width: 210,
            render: (status, record) => {
                const approval = record.approvalStatus || (status === 'active' ? 'approved' : status === 'cancel' ? 'rejected' : 'pending');
                const isHidden = record.visibility === 'hidden';
                const approvalTagMap = {
                    draft: { color: 'default', text: 'Bản nháp' },
                    pending: { color: 'orange', text: 'Chờ duyệt' },
                    approved: { color: 'green', text: 'Đã duyệt' },
                    rejected: { color: 'red', text: 'Bị từ chối' },
                    cancelled: { color: 'default', text: 'Đã hủy duyệt' },
                };
                const cfg = approvalTagMap[approval] || { color: 'default', text: approval };

                return (
                    <Space direction="vertical" size={4}>
                        <Space size={4}>
                            <Tag color={cfg.color}>{cfg.text}</Tag>
                            {approval === 'approved' && (
                                <Tag color={isHidden ? 'default' : 'cyan'}>{isHidden ? 'Đang tạm ẩn' : 'Đang hiển thị'}</Tag>
                            )}
                        </Space>
                        {record.rejectReason && (
                            <div style={{ fontSize: 12, color: '#cf1322' }}>Lý do: {record.rejectReason}</div>
                        )}
                        {approval === 'draft' && (
                            <Button size="small" type="primary" onClick={() => handleSubmitDraft(record)}>
                                Gửi duyệt ngay
                            </Button>
                        )}
                        {approval === 'pending' && (
                            <Popconfirm
                                title="Hủy gửi duyệt và hoàn lại số dư tạm giữ?"
                                onConfirm={() => handleCancelPending(record)}
                                okText="Hủy duyệt"
                                cancelText="Đóng"
                            >
                                <Button size="small" danger>
                                    Hủy duyệt & Hoàn giữ
                                </Button>
                            </Popconfirm>
                        )}
                        {approval === 'approved' && (
                            <Button size="small" onClick={() => handleToggleVisibility(record)}>
                                {isHidden ? 'Hiển thị lại' : 'Tạm ẩn tin'}
                            </Button>
                        )}
                    </Space>
                );
            },
        },
        {
            title: 'Hành động',
            key: 'action',
            width: 170,
            render: (_, record) => (
                <Space size="small">
                    <Button icon={<EditOutlined />} size="small" onClick={() => handleOpenEdit(record)}>
                        Sửa
                    </Button>
                    <Popconfirm
                        title="Bạn chắc chắn muốn xóa?"
                        onConfirm={() => handleDeletePost(record._id)}
                        okText="Xóa"
                        cancelText="Hủy"
                    >
                        <Button icon={<DeleteOutlined />} size="small" danger>
                            Xóa
                        </Button>
                    </Popconfirm>
                </Space>
            ),
        },
    ]);

    const handleResize =
        (index) =>
        (e, { size }) => {
            setColumns((prevColumns) => {
                const nextColumns = [...prevColumns];
                nextColumns[index] = {
                    ...nextColumns[index],
                    width: Math.max(size.width, 50),
                };
                return nextColumns;
            });
        };

    const mergedColumns = columns.map((col, index) => {
        if (index === columns.length - 1) return col; // Disable resize for the last 'Action' column
        return {
            ...col,
            onHeaderCell: (column) => ({
                width: column.width,
                onResize: handleResize(index),
            }),
        };
    });

    return (
        <div>
            {isFormVisible ? (
                // Show Add/Edit Form
                <AddPostForm
                    onFinish={handleFormFinish}
                    onCancel={handleFormCancel}
                    initialValues={editingPost} // Pass initialValues for editing
                />
            ) : (
                // Show Post List View
                <div>
                    <div
                        style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: 24, // Increased margin
                        }}
                    >
                        <Title level={4} style={{ margin: 0 }}>
                            Thống kê bài viết
                        </Title>
                        <Space>
                            {posts.length > 0 && (
                                <Button
                                    icon={<DownloadOutlined />}
                                    onClick={() =>
                                        exportToCsv(
                                            `thong-ke-bai-dang-${new Date().toISOString().slice(0, 10)}.csv`,
                                            [
                                                { key: 'title', label: 'Tiêu đề' },
                                                { key: 'price', label: 'Giá thuê' },
                                                { key: 'area', label: 'Diện tích' },
                                                { key: 'views', label: 'Lượt xem' },
                                                { key: 'roomStatus', label: 'Tình trạng phòng' },
                                                { key: 'typeNews', label: 'Gói tin' },
                                                { key: 'endDate', label: 'Ngày hết hạn' },
                                            ],
                                            posts.map((p) => ({
                                                title: p.title,
                                                price: p.price,
                                                area: p.area,
                                                views: p.views || 0,
                                                roomStatus: p.roomStatus === 'rented' ? 'Đã cho thuê' : 'Còn phòng',
                                                typeNews: p.typeNews === 'vip' ? 'VIP' : 'Thường',
                                                endDate: p.endDate ? dayjs(p.endDate).format('DD/MM/YYYY') : '',
                                            })),
                                        )
                                    }
                                >
                                    Xuất CSV
                                </Button>
                            )}
                            <Button type="primary" icon={<PlusOutlined />} onClick={handleAddPost}>
                                Thêm bài viết mới
                            </Button>
                        </Space>
                    </div>

                    {/* Statistics Section */}
                    {posts.length > 0 && (
                        <Row gutter={[12, 12]} style={{ marginBottom: 24 }}>
                            <Col xs={12} sm={8} md={4}>
                                <Card bordered={false} style={{ background: '#f8fafc' }}>
                                    <Statistic title="Tổng bài đăng" value={postStats.total} />
                                </Card>
                            </Col>
                            <Col xs={12} sm={8} md={4}>
                                <Card bordered={false} style={{ background: '#eff6ff' }}>
                                    <Statistic title="Tổng lượt xem" value={postStats.totalViews} valueStyle={{ color: '#1d4ed8' }} />
                                </Card>
                            </Col>
                            <Col xs={12} sm={8} md={4}>
                                <Card bordered={false} style={{ background: '#f0fdf4' }}>
                                    <Statistic title="Còn phòng" value={postStats.available} valueStyle={{ color: '#15803d' }} />
                                </Card>
                            </Col>
                            <Col xs={12} sm={8} md={4}>
                                <Card bordered={false} style={{ background: '#fef2f2' }}>
                                    <Statistic title="Đã cho thuê" value={postStats.rented} valueStyle={{ color: '#b91c1c' }} />
                                </Card>
                            </Col>
                            <Col xs={12} sm={8} md={4}>
                                <Card bordered={false} style={{ background: '#fffbeb' }}>
                                    <Statistic title="Tin VIP" value={postStats.vip} valueStyle={{ color: '#b45309' }} />
                                </Card>
                            </Col>
                            <Col xs={12} sm={8} md={4}>
                                <Card bordered={false} style={{ background: '#fff7ed' }}>
                                    <Statistic title="Sắp hết / Hết hạn" value={postStats.expiringSoon} valueStyle={{ color: '#c2410c' }} />
                                </Card>
                            </Col>
                        </Row>
                    )}

                    {posts.length > 0 ? (
                        <>
                            <Title level={5} style={{ marginBottom: 16 }}>
                                Danh sách chi tiết
                            </Title>
                            <Table
                                components={{
                                    header: {
                                        cell: ResizableTitle,
                                    },
                                }}
                                columns={mergedColumns}
                                dataSource={posts}
                                rowKey="_id"
                                bordered
                                pagination={false}
                                scroll={{ x: 'max-content' }}
                            />
                        </>
                    ) : (
                        // Placeholder when no posts exist
                        <Card className={cx('content-card')}>
                            <FileTextOutlined className={cx('content-icon')} />
                            <Title level={4}>Chưa có bài viết nào</Title>
                            <Text>Nhấn "Thêm bài viết mới" để bắt đầu đăng tin.</Text>
                        </Card>
                    )}
                </div>
            )}

            <Modal
                title="Chỉnh sửa bài viết"
                open={isEditModalOpen}
                onCancel={() => {
                    setIsEditModalOpen(false);
                    setEditingPost(null);
                }}
                onOk={handleSaveEdit}
                okText="Lưu & Gửi duyệt lại"
                cancelText="Hủy"
                confirmLoading={saving}
                width={760}
            >
                <Form form={editForm} layout="vertical">
                    <Form.Item label="Tiêu đề" name="title" rules={[{ required: true, message: 'Vui lòng nhập tiêu đề' }]}>
                        <Input />
                    </Form.Item>
                    <Row gutter={12}>
                        <Col span={12}>
                            <Form.Item label="Loại phòng" name="category" rules={[{ required: true }]}>
                                <Select
                                    options={[
                                        { value: 'phong-tro', label: 'Phòng trọ' },
                                        { value: 'nha-nguyen-can', label: 'Nhà nguyên căn' },
                                        { value: 'can-ho-chung-cu', label: 'Căn hộ chung cư' },
                                        { value: 'can-ho-mini', label: 'Căn hộ mini' },
                                    ]}
                                />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item label="Số điện thoại" name="phone" rules={[{ required: true }]}>
                                <Input />
                            </Form.Item>
                        </Col>
                    </Row>
                    <Row gutter={12}>
                        <Col span={12}>
                            <Form.Item label="Giá (VNĐ/tháng)" name="price" rules={[{ required: true }]}>
                                <InputNumber style={{ width: '100%' }} min={0} />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item label="Diện tích (m²)" name="area" rules={[{ required: true }]}>
                                <InputNumber style={{ width: '100%' }} min={1} />
                            </Form.Item>
                        </Col>
                    </Row>
                    <Form.Item label="Địa chỉ" name="location" rules={[{ required: true }]}>
                        <Input />
                    </Form.Item>
                    <Form.Item label="Mô tả" name="description">
                        <Input.TextArea rows={3} />
                    </Form.Item>
                    <Divider orientation="left">Hình ảnh ({editImages.length})</Divider>
                    <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={handleUploadEditImages}
                    />
                    <Button
                        icon={<UploadOutlined />}
                        loading={uploading}
                        onClick={() => fileInputRef.current?.click()}
                        style={{ marginBottom: 12 }}
                    >
                        Tải thêm ảnh
                    </Button>
                    <Row gutter={[8, 8]}>
                        {editImages.map((img, idx) => (
                            <Col span={6} key={idx}>
                                <div style={{ position: 'relative', borderRadius: 6, overflow: 'hidden', border: '1px solid #eee' }}>
                                    <img src={img} alt="" style={{ width: '100%', height: 90, objectFit: 'cover', display: 'block' }} />
                                    <Button
                                        size="small"
                                        danger
                                        type="primary"
                                        icon={<DeleteOutlined />}
                                        onClick={() => setEditImages((prev) => prev.filter((_, i) => i !== idx))}
                                        style={{ position: 'absolute', top: 4, right: 4 }}
                                    />
                                </div>
                            </Col>
                        ))}
                    </Row>
                </Form>
            </Modal>

            <Modal
                title="Gia hạn thời gian hiển thị bài đăng"
                open={Boolean(renewingPost)}
                onCancel={() => setRenewingPost(null)}
                onOk={handleConfirmRenew}
                okText="Thanh toán & Gia hạn"
                cancelText="Hủy"
                confirmLoading={renewLoading}
            >
                {renewingPost && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        <div>
                            <Text strong>Bài viết: </Text>
                            <Text>{renewingPost.title}</Text>
                        </div>
                        <div>
                            <Text strong>Gói hiện tại: </Text>
                            <Tag color={renewingPost.typeNews === 'vip' ? 'gold' : 'blue'}>
                                {renewingPost.typeNews === 'vip' ? 'Tin VIP' : 'Tin thường'}
                            </Tag>
                        </div>
                        <div>
                            <Text strong>Hạn hiện tại: </Text>
                            <Text>{renewingPost.endDate ? dayjs(renewingPost.endDate).format('DD/MM/YYYY HH:mm') : 'Chưa có'}</Text>
                        </div>
                        <div>
                            <Text strong style={{ display: 'block', marginBottom: 6 }}>
                                Chọn số ngày gia hạn thêm:
                            </Text>
                            <Select
                                value={renewDays}
                                onChange={setRenewDays}
                                style={{ width: '100%' }}
                                options={[
                                    { value: 3, label: `3 ngày (${getRenewCost(renewingPost, 3).toLocaleString('vi-VN')} VNĐ)` },
                                    { value: 7, label: `7 ngày (${getRenewCost(renewingPost, 7).toLocaleString('vi-VN')} VNĐ)` },
                                    { value: 30, label: `30 ngày (${getRenewCost(renewingPost, 30).toLocaleString('vi-VN')} VNĐ)` },
                                ]}
                            />
                        </div>
                        <div style={{ background: '#fafafa', padding: 12, borderRadius: 8, border: '1px solid #f0f0f0' }}>
                            <div>
                                Phí gia hạn: <Text strong type="danger">{getRenewCost(renewingPost, renewDays).toLocaleString('vi-VN')} VNĐ</Text>
                            </div>
                            <div>
                                Số dư hiện tại: <Text strong>{Number(dataUser?.balance || 0).toLocaleString('vi-VN')} VNĐ</Text>
                            </div>
                        </div>
                    </div>
                )}
            </Modal>

            <Modal
                title="Nâng cấp lên Tin VIP nổi bật"
                open={Boolean(upgradingPost)}
                onCancel={() => setUpgradingPost(null)}
                onOk={handleConfirmUpgradeVip}
                okText="Thanh toán & Nâng cấp VIP"
                cancelText="Hủy"
                confirmLoading={upgradeLoading}
            >
                {upgradingPost && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        <div>
                            <Text strong>Bài viết: </Text>
                            <Text>{upgradingPost.title}</Text>
                        </div>
                        <div>
                            <Text strong style={{ display: 'block', marginBottom: 6 }}>
                                Chọn gói thời hạn VIP:
                            </Text>
                            <Select
                                value={upgradeDays}
                                onChange={setUpgradeDays}
                                style={{ width: '100%' }}
                                options={[
                                    { value: 3, label: `Gói VIP 3 ngày (${getPackageCost('vip', 3).toLocaleString('vi-VN')} VNĐ)` },
                                    { value: 7, label: `Gói VIP 7 ngày (${getPackageCost('vip', 7).toLocaleString('vi-VN')} VNĐ)` },
                                    { value: 30, label: `Gói VIP 30 ngày (${getPackageCost('vip', 30).toLocaleString('vi-VN')} VNĐ)` },
                                ]}
                            />
                        </div>
                        <div style={{ background: '#fffbeb', padding: 12, borderRadius: 8, border: '1px solid #fde68a' }}>
                            <div>
                                Phí nâng cấp VIP:{' '}
                                <Text strong type="danger">
                                    {getPackageCost('vip', upgradeDays).toLocaleString('vi-VN')} VNĐ
                                </Text>
                            </div>
                            <div>
                                Số dư hiện tại: <Text strong>{Number(dataUser?.balance || 0).toLocaleString('vi-VN')} VNĐ</Text>
                            </div>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
}

export default ManagerPost;
