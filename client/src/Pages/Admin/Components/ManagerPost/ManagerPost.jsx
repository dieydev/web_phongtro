import {
    Table,
    Card,
    Row,
    Col,
    Statistic,
    Button,
    Space,
    Tag,
    Modal,
    Descriptions,
    Image,
    Divider,
    Input,
    InputNumber,
    Select,
    Form,
    Popconfirm,
    Segmented,
    Tooltip,
    Alert,
    message,
} from 'antd';
import {
    FileTextOutlined,
    CheckCircleOutlined,
    CloseCircleOutlined,
    EyeOutlined,
    EditOutlined,
    DeleteOutlined,
    UploadOutlined,
    PhoneOutlined,
    EnvironmentOutlined,
    ClockCircleOutlined,
    WarningOutlined,
    SafetyCertificateOutlined,
} from '@ant-design/icons';
import classNames from 'classnames/bind';
import styles from './ManagerPost.module.scss';
import { useEffect, useRef, useState } from 'react';
import {
    requestGetAllPosts,
    requestApprovePost,
    requestRejectPost,
    requestAdminUpdatePost,
    requestAdminDeletePost,
    requestUploadImages,
} from '../../../../config/request';

const cx = classNames.bind(styles);

function ManagerPost({ defaultFilter = 'all', defaultTypeNews = 'all', onPostsChanged }) {
    const [selectedPost, setSelectedPost] = useState(null);
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingPost, setEditingPost] = useState(null);
    const [isEditModalVisible, setIsEditModalVisible] = useState(false);
    const [editImages, setEditImages] = useState([]);
    const [uploading, setUploading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [approvalReason, setApprovalReason] = useState('');
    const [posts, setPosts] = useState([]);
    const [statusFilter, setStatusFilter] = useState(defaultFilter);
    const [loading, setLoading] = useState(false);
    const [stats, setStats] = useState({
        totalPosts: 0,
        activePosts: 0,
        inactivePosts: 0,
    });

    const [editForm] = Form.useForm();
    const fileInputRef = useRef(null);

    const handleViewDetails = (post) => {
        setSelectedPost(post);
        setIsModalVisible(true);
    };

    const handleOpenEdit = (post) => {
        setEditingPost(post);
        editForm.setFieldsValue({
            visibility: post.visibility || 'visible',
            status: post.status,
        });
        setIsEditModalVisible(true);
    };

    const handleSaveEdit = async () => {
        try {
            const values = await editForm.validateFields();
            setSaving(true);
            await requestAdminUpdatePost({
                id: editingPost._id,
                visibility: values.visibility,
                status: values.status,
            });
            message.success('Cập nhật trạng thái hiển thị bài viết thành công');
            handleCloseEdit();
            fetchData();
        } catch (error) {
            if (error?.errorFields) return;
            message.error(error?.response?.data?.message || 'Cập nhật thất bại');
        } finally {
            setSaving(false);
        }
    };

    const handleCloseEdit = () => {
        setIsEditModalVisible(false);
        setEditingPost(null);
        editForm.resetFields();
    };

    const handleDeletePost = async (postId) => {
        try {
            await requestAdminDeletePost({ id: postId });
            message.success('Đã xóa bài viết');
            fetchData();
        } catch (error) {
            message.error(error?.response?.data?.message || 'Xóa bài viết thất bại');
        }
    };

    const handleReject = async (postId) => {
        try {
            await requestRejectPost({ id: postId, reason: approvalReason });
            message.success('Đã từ chối bài viết');
            fetchData();
        } catch (error) {
            message.error('Từ chối bài viết thất bại');
        }
    };

    const handleCloseModal = () => {
        setIsModalVisible(false);
        setSelectedPost(null);
    };

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await requestGetAllPosts({ status: 'all' });
            if (res && res.metadata) {
                setPosts(res.metadata);

                const totalPosts = res.metadata.length;
                const activePosts = res.metadata.filter((post) => post.status === 'active').length;
                const inactivePosts = res.metadata.filter((post) => post.status === 'inactive').length;

                setStats({
                    totalPosts,
                    activePosts,
                    inactivePosts,
                });
                onPostsChanged?.();
            }
        } catch (error) {
            console.error('Error fetching posts:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        setStatusFilter(defaultFilter);
    }, [defaultFilter]);

    useEffect(() => {
        fetchData();
    }, []);

    const handleApprove = async (postId) => {
        try {
            await requestApprovePost({ id: postId, reason: approvalReason });
            setApprovalReason('');
            message.success('Đã duyệt bài viết');
            fetchData();
        } catch (error) {
            message.error('Duyệt bài viết thất bại');
        }
    };

    const getCategoryName = (category) => {
        const categoryMap = {
            'phong-tro': 'Phòng trọ',
            'nha-nguyen-can': 'Nhà nguyên căn',
            'can-ho-chung-cu': 'Căn hộ chung cư',
            'can-ho-mini': 'Căn hộ mini',
        };
        return categoryMap[category] || category;
    };

    const filteredPosts = posts.filter((p) => {
        const matchStatus =
            statusFilter === 'all'
                ? true
                : statusFilter === 'risk'
                  ? p.riskAnalysis?.riskLevel && p.riskAnalysis.riskLevel !== 'low'
                  : p.status === statusFilter;
        const matchType = defaultTypeNews === 'all' || p.typeNews === defaultTypeNews;
        return matchStatus && matchType;
    });

    const columns = [
        {
            title: 'Ảnh',
            dataIndex: 'images',
            key: 'images',
            width: 76,
            render: (images) =>
                images && images.length > 0 ? (
                    <img
                        src={images[0]}
                        alt="Phòng"
                        style={{ width: 56, height: 42, objectFit: 'cover', borderRadius: 6 }}
                    />
                ) : (
                    <Tag color="default">Chưa có</Tag>
                ),
        },
        {
            title: 'Tiêu đề',
            dataIndex: 'title',
            key: 'title',
            width: 210,
            ellipsis: true,
        },
        {
            title: 'Người đăng',
            dataIndex: 'username',
            key: 'username',
            width: 120,
            ellipsis: true,
        },
        {
            title: 'Loại phòng',
            dataIndex: 'category',
            key: 'category',
            width: 130,
            render: (category) => getCategoryName(category),
        },
        {
            title: 'Giá',
            dataIndex: 'price',
            key: 'price',
            width: 120,
            render: (price) => (
                <span style={{ whiteSpace: 'nowrap', fontWeight: 600 }}>
                    {Number(price || 0).toLocaleString('vi-VN')} đ
                </span>
            ),
        },
        {
            title: 'Diện tích',
            dataIndex: 'area',
            key: 'area',
            width: 85,
            render: (area) => <span style={{ whiteSpace: 'nowrap' }}>{area} m²</span>,
        },
        {
            title: 'Địa chỉ',
            dataIndex: 'location',
            key: 'location',
            width: 180,
            ellipsis: true,
        },
        {
            title: 'Loại tin',
            dataIndex: 'typeNews',
            key: 'typeNews',
            width: 90,
            render: (type) => <Tag color={type === 'vip' ? 'gold' : 'blue'}>{type === 'vip' ? 'VIP' : 'Thường'}</Tag>,
        },
        {
            title: 'Tình trạng phòng',
            dataIndex: 'roomStatus',
            key: 'roomStatus',
            width: 120,
            render: (roomStatus) => (
                <Tag color={roomStatus === 'rented' ? 'red' : 'green'}>
                    {roomStatus === 'rented' ? 'Đã cho thuê' : 'Còn phòng'}
                </Tag>
            ),
        },
        {
            title: 'Trạng thái duyệt',
            dataIndex: 'status',
            key: 'status',
            width: 110,
            render: (status) => {
                const statusConfig = {
                    active: { color: 'green', text: 'Đã duyệt' },
                    inactive: { color: 'orange', text: 'Chờ duyệt' },
                    cancel: { color: 'red', text: 'Từ chối / Ẩn' },
                };
                const cfg = statusConfig[status] || { color: 'default', text: status };
                return <Tag color={cfg.color}>{cfg.text}</Tag>;
            },
        },
        {
            title: 'Phân tích rủi ro',
            key: 'riskAnalysis',
            width: 155,
            render: (_, record) => {
                const risk = record.riskAnalysis;
                if (!risk || risk.riskLevel === 'low') {
                    return (
                        <Tag color="green" icon={<SafetyCertificateOutlined />}>
                            An toàn
                        </Tag>
                    );
                }
                const tooltipText = (risk.riskReasons || []).join(' • ');
                return (
                    <Tooltip title={tooltipText}>
                        <Tag
                            color={risk.riskLevel === 'high' ? 'red' : 'orange'}
                            icon={<WarningOutlined />}
                            style={{ cursor: 'pointer' }}
                            onClick={() => handleViewDetails(record)}
                        >
                            {risk.riskLevel === 'high' ? 'Nguy cơ cao' : 'Cảnh báo'} ({risk.riskReasons?.length || 0})
                        </Tag>
                    </Tooltip>
                );
            },
        },
        {
            title: 'Hết hạn',
            dataIndex: 'endDate',
            key: 'endDate',
            width: 120,
            render: (endDate) => {
                if (!endDate) return <Tag>Không hạn</Tag>;
                const isExpired = new Date(endDate) < new Date();
                return (
                    <Tag color={isExpired ? 'red' : 'blue'}>
                        {new Date(endDate).toLocaleDateString('vi-VN')} {isExpired ? '(Hết)' : ''}
                    </Tag>
                );
            },
        },
        {
            title: 'Ngày đăng',
            dataIndex: 'createdAt',
            key: 'createdAt',
            width: 105,
            render: (date) => <span style={{ whiteSpace: 'nowrap' }}>{new Date(date).toLocaleDateString('vi-VN')}</span>,
        },
        {
            title: 'Thao tác',
            key: 'action',
            width: 210,
            render: (_, record) => (
                <Space size={[6, 6]} wrap>
                    {record.status === 'inactive' && (
                        <>
                            <Button
                                size="small"
                                type="primary"
                                style={{ backgroundColor: '#52c41a', borderColor: '#52c41a' }}
                                icon={<CheckCircleOutlined />}
                                onClick={() => handleApprove(record._id)}
                            >
                                Duyệt
                            </Button>
                            <Popconfirm
                                title="Từ chối bài viết này?"
                                onConfirm={() => handleReject(record._id)}
                                okText="Từ chối"
                                cancelText="Hủy"
                            >
                                <Button size="small" danger icon={<CloseCircleOutlined />}>
                                    Từ chối
                                </Button>
                            </Popconfirm>
                        </>
                    )}
                    <Button size="small" icon={<EyeOutlined />} onClick={() => handleViewDetails(record)}>
                        Xem
                    </Button>
                    <Button
                        size="small"
                        type="primary"
                        icon={<EditOutlined />}
                        onClick={() => handleOpenEdit(record)}
                    >
                        Hiển thị
                    </Button>
                    <Popconfirm
                        title="Xóa bài viết này?"
                        description="Hành động này không thể hoàn tác."
                        onConfirm={() => handleDeletePost(record._id)}
                        okText="Xóa"
                        cancelText="Hủy"
                    >
                        <Button size="small" danger icon={<DeleteOutlined />} />
                    </Popconfirm>
                </Space>
            ),
        },
    ];

    return (
        <div className={cx('manager-post')}>
            <Row gutter={[16, 16]}>
                <Col xs={24} md={8}>
                    <Card>
                        <Statistic title="Tổng số bài viết" value={stats.totalPosts} prefix={<FileTextOutlined />} />
                    </Card>
                </Col>
                <Col xs={24} md={8}>
                    <Card>
                        <Statistic
                            title="Bài viết đã duyệt"
                            value={stats.activePosts}
                            prefix={<CheckCircleOutlined />}
                            valueStyle={{ color: '#52c41a' }}
                        />
                    </Card>
                </Col>
                <Col xs={24} md={8}>
                    <Card>
                        <Statistic
                            title="Bài viết chờ duyệt"
                            value={stats.inactivePosts}
                            prefix={<CloseCircleOutlined />}
                            valueStyle={{ color: '#faad14' }}
                        />
                    </Card>
                </Col>
            </Row>

            <Card
                style={{ marginTop: 16 }}
                title="Danh sách bài viết"
                extra={
                    <Segmented
                        value={statusFilter}
                        onChange={setStatusFilter}
                        options={[
                            { label: `Tất cả (${posts.length})`, value: 'all' },
                            { label: `Đã duyệt (${stats.activePosts})`, value: 'active' },
                            { label: `Chờ duyệt (${stats.inactivePosts})`, value: 'inactive' },
                            { label: 'Cảnh báo trùng / lừa đảo', value: 'risk' },
                            { label: 'Từ chối', value: 'cancel' },
                        ]}
                    />
                }
            >
                <Table
                    columns={columns}
                    dataSource={filteredPosts}
                    pagination={{ pageSize: 10 }}
                    scroll={{ x: 'max-content' }}
                    loading={loading}
                    rowKey="_id"
                />
            </Card>

            {/* Modal Chi tiết */}
            <Modal
                title="Chi tiết bài viết"
                open={isModalVisible}
                onCancel={handleCloseModal}
                footer={[
                    <Button key="close" onClick={handleCloseModal}>
                        Đóng
                    </Button>,
                    selectedPost && (
                        <Button
                            key="edit"
                            type="primary"
                            icon={<EditOutlined />}
                            onClick={() => {
                                const post = selectedPost;
                                handleCloseModal();
                                handleOpenEdit(post);
                            }}
                        >
                            Chỉnh sửa bài viết
                        </Button>
                    ),
                    selectedPost?.status === 'inactive' && (
                        <Space key="approve-actions" size="middle" style={{ marginLeft: 8 }}>
                            <Button
                                type="primary"
                                style={{ backgroundColor: '#52c41a' }}
                                icon={<CheckCircleOutlined />}
                                onClick={() => {
                                    handleApprove(selectedPost._id);
                                    handleCloseModal();
                                }}
                            >
                                Duyệt
                            </Button>
                            <Space.Compact style={{ width: '280px' }}>
                                <Input
                                    placeholder="Nhập lý do từ chối"
                                    value={approvalReason}
                                    onChange={(e) => setApprovalReason(e.target.value)}
                                />
                                <Button
                                    danger
                                    icon={<CloseCircleOutlined />}
                                    onClick={() => {
                                        handleReject(selectedPost._id);
                                        handleCloseModal();
                                    }}
                                >
                                    Từ chối
                                </Button>
                            </Space.Compact>
                        </Space>
                    ),
                ]}
                width={960}
            >
                {selectedPost && (
                    <div>
                        {selectedPost.riskAnalysis && selectedPost.riskAnalysis.riskLevel !== 'low' && (
                            <Alert
                                type={selectedPost.riskAnalysis.riskLevel === 'high' ? 'error' : 'warning'}
                                showIcon
                                style={{ marginBottom: 16 }}
                                message={
                                    selectedPost.riskAnalysis.riskLevel === 'high'
                                        ? 'Cảnh báo: Phát hiện dấu hiệu lừa đảo / trùng lặp mức cao'
                                        : 'Cảnh báo: Bài đăng có thông tin cần kiểm tra thêm'
                                }
                                description={
                                    <div>
                                        <ul style={{ margin: '4px 0 0 18px', padding: 0 }}>
                                            {selectedPost.riskAnalysis.riskReasons?.map((r, i) => (
                                                <li key={i}>{r}</li>
                                            ))}
                                        </ul>
                                        {selectedPost.riskAnalysis.duplicates?.length > 0 && (
                                            <div style={{ marginTop: 8, fontSize: 12 }}>
                                                <strong>Tin nghi trùng lặp:</strong>{' '}
                                                {selectedPost.riskAnalysis.duplicates
                                                    .map((d) => `"${d.title}" (${d.similarity}%)`)
                                                    .join(', ')}
                                            </div>
                                        )}
                                    </div>
                                }
                            />
                        )}
                        <div style={{ marginBottom: 16 }}>
                            <Image.PreviewGroup>
                                <Row gutter={[8, 8]}>
                                    {selectedPost.images?.map((image, index) => (
                                        <Col span={8} key={index}>
                                            <Image
                                                src={image}
                                                alt={`Ảnh ${index + 1}`}
                                                style={{ width: '100%', height: 180, objectFit: 'cover', borderRadius: 8 }}
                                            />
                                        </Col>
                                    ))}
                                </Row>
                            </Image.PreviewGroup>
                        </div>

                        <Descriptions bordered column={2}>
                            <Descriptions.Item label="Tiêu đề" span={2}>
                                {selectedPost.title}
                            </Descriptions.Item>
                            <Descriptions.Item label="Người đăng">{selectedPost.username}</Descriptions.Item>
                            <Descriptions.Item label="Số điện thoại">
                                <Space>
                                    <PhoneOutlined />
                                    {selectedPost.phone}
                                </Space>
                            </Descriptions.Item>
                            <Descriptions.Item label="Loại phòng">
                                {getCategoryName(selectedPost.category)}
                            </Descriptions.Item>
                            <Descriptions.Item label="Giá">
                                {Number(selectedPost.price || 0).toLocaleString('vi-VN')} VNĐ
                            </Descriptions.Item>
                            <Descriptions.Item label="Diện tích">{selectedPost.area}m²</Descriptions.Item>
                            <Descriptions.Item label="Địa chỉ" span={2}>
                                <Space>
                                    <EnvironmentOutlined />
                                    {selectedPost.location}
                                </Space>
                            </Descriptions.Item>
                            <Descriptions.Item label="Loại tin">
                                <Tag color={selectedPost.typeNews === 'vip' ? 'gold' : 'blue'}>
                                    {selectedPost.typeNews === 'vip' ? 'VIP' : 'Thường'}
                                </Tag>
                            </Descriptions.Item>
                            <Descriptions.Item label="Trạng thái">
                                <Tag color={selectedPost.status === 'active' ? 'green' : 'orange'}>
                                    {selectedPost.status === 'active' ? 'Đã duyệt' : 'Chờ duyệt'}
                                </Tag>
                            </Descriptions.Item>
                            <Descriptions.Item label="Ngày đăng">
                                <Space>
                                    <ClockCircleOutlined />
                                    {new Date(selectedPost.createdAt).toLocaleDateString('vi-VN')}
                                </Space>
                            </Descriptions.Item>
                            <Descriptions.Item label="Ngày hết hạn">
                                <Space>
                                    <ClockCircleOutlined />
                                    {new Date(selectedPost.endDate).toLocaleDateString('vi-VN')}
                                </Space>
                            </Descriptions.Item>
                        </Descriptions>

                        <Divider orientation="left">Mô tả chi tiết</Divider>
                        <div
                            style={{ marginBottom: 16 }}
                            dangerouslySetInnerHTML={{ __html: selectedPost.description }}
                        />
                    </div>
                )}
            </Modal>

            {/* Modal Điều chỉnh trạng thái hiển thị (Mục 5: Admin không tự ý sửa giá/thông tin thực tế của chủ trọ) */}
            <Modal
                title="Điều chỉnh trạng thái hiển thị & kiểm duyệt"
                open={isEditModalVisible}
                onCancel={handleCloseEdit}
                onOk={handleSaveEdit}
                okText="Lưu trạng thái"
                cancelText="Hủy"
                confirmLoading={saving}
                width={520}
            >
                <Alert
                    type="info"
                    showIcon
                    style={{ marginBottom: 16 }}
                    message="Quy tắc kiểm duyệt"
                    description="Quản trị viên chỉ điều chỉnh trạng thái hiển thị / kiểm duyệt, không tự ý thay đổi giá thuê hoặc thông tin thực tế của chủ trọ."
                />
                <Form form={editForm} layout="vertical">
                    <Form.Item label="Hiển thị công khai" name="visibility" initialValue="visible">
                        <Select
                            options={[
                                { value: 'visible', label: 'Hiển thị công khai' },
                                { value: 'hidden', label: 'Tạm ẩn bài viết' },
                            ]}
                        />
                    </Form.Item>
                    <Form.Item label="Trạng thái kiểm duyệt" name="status">
                        <Select
                            options={[
                                { value: 'active', label: 'Đang hoạt động (Active)' },
                                { value: 'inactive', label: 'Tạm ngưng / Chờ duyệt' },
                                { value: 'cancel', label: 'Ẩn vi phạm / Hủy' },
                            ]}
                        />
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
}

export default ManagerPost;
