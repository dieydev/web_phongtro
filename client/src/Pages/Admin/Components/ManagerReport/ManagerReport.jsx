import { useEffect, useState } from 'react';
import { Card, Table, Tag, Space, Button, Segmented, Modal, Input, Typography, Popconfirm, message } from 'antd';
import { StopOutlined, CheckCircleOutlined, CloseCircleOutlined, EyeOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { requestAdminGetReports, requestAdminHandleReport } from '../../../../config/request';

const { Text } = Typography;

function ManagerReport({ onReportsChanged }) {
    const [reports, setReports] = useState([]);
    const [statusFilter, setStatusFilter] = useState('all');
    const [loading, setLoading] = useState(false);
    const [noteModal, setNoteModal] = useState(null);
    const [adminNote, setAdminNote] = useState('');

    const fetchReports = async () => {
        setLoading(true);
        try {
            const res = await requestAdminGetReports({ status: statusFilter });
            setReports(res?.metadata || []);
            if (onReportsChanged) onReportsChanged();
        } catch (error) {
            message.error('Không thể tải danh sách báo cáo');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchReports();
    }, [statusFilter]);

    const handleAction = async (reportId, action, note = '') => {
        try {
            const res = await requestAdminHandleReport({ reportId, action, adminNote: note });
            message.success(res.message);
            setNoteModal(null);
            setAdminNote('');
            fetchReports();
        } catch (error) {
            message.error(error?.response?.data?.message || 'Xử lý báo cáo thất bại');
        }
    };

    const columns = [
        {
            title: 'Bài viết bị báo cáo',
            key: 'post',
            width: 260,
            render: (_, record) =>
                record.postId ? (
                    <div>
                        <div style={{ fontWeight: 600 }}>{record.postId.title}</div>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                            {record.postId.location}
                        </Text>
                        <div style={{ marginTop: 4 }}>
                            <Tag color={record.postId.status === 'active' ? 'green' : 'red'}>
                                {record.postId.status === 'active' ? 'Đang hiển thị' : 'Đã ẩn / Chưa duyệt'}
                            </Tag>
                        </div>
                    </div>
                ) : (
                    <Tag>Bài viết đã bị xóa</Tag>
                ),
        },
        {
            title: 'Người báo cáo',
            key: 'reporter',
            width: 180,
            render: (_, record) => (
                <div>
                    <div style={{ fontWeight: 500 }}>{record.reporterId?.fullName || 'Người dùng'}</div>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                        {record.reporterId?.phone || record.reporterId?.email}
                    </Text>
                </div>
            ),
        },
        {
            title: 'Lý do & Mô tả',
            key: 'reason',
            width: 260,
            render: (_, record) => (
                <div>
                    <Tag color="volcano" style={{ marginBottom: 4 }}>
                        {record.reason}
                    </Tag>
                    <div style={{ fontSize: 13, color: '#475569' }}>{record.description || 'Không có mô tả thêm'}</div>
                </div>
            ),
        },
        {
            title: 'Thời gian',
            dataIndex: 'createdAt',
            key: 'createdAt',
            width: 130,
            render: (d) => dayjs(d).format('HH:mm DD/MM/YYYY'),
        },
        {
            title: 'Trạng thái',
            dataIndex: 'status',
            key: 'status',
            width: 130,
            render: (status, record) => (
                <div>
                    {status === 'pending' && <Tag color="orange">Chờ xử lý</Tag>}
                    {status === 'resolved' && <Tag color="green">Đã xử lý</Tag>}
                    {status === 'dismissed' && <Tag color="default">Đã bỏ qua</Tag>}
                    {record.adminNote && (
                        <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>Ghi chú: {record.adminNote}</div>
                    )}
                </div>
            ),
        },
        {
            title: 'Hành động',
            key: 'actions',
            width: 260,
            render: (_, record) => (
                <Space wrap size="small">
                    {record.postId?._id && (
                        <Button
                            size="small"
                            icon={<EyeOutlined />}
                            onClick={() => window.open(`/chi-tiet-tin-dang/${record.postId._id}`, '_blank')}
                        >
                            Xem tin
                        </Button>
                    )}
                    {record.status === 'pending' && (
                        <>
                            <Popconfirm
                                title="Ẩn bài viết vi phạm này khỏi trang chủ?"
                                onConfirm={() => handleAction(record._id, 'hide_post', 'Ẩn bài do vi phạm')}
                                okText="Ẩn bài"
                                cancelText="Hủy"
                            >
                                <Button size="small" danger type="primary" icon={<StopOutlined />}>
                                    Ẩn bài vi phạm
                                </Button>
                            </Popconfirm>
                            <Button
                                size="small"
                                type="primary"
                                style={{ backgroundColor: '#52c41a', borderColor: '#52c41a' }}
                                icon={<CheckCircleOutlined />}
                                onClick={() => setNoteModal({ reportId: record._id, action: 'resolve' })}
                            >
                                Đã xử lý
                            </Button>
                            <Button
                                size="small"
                                icon={<CloseCircleOutlined />}
                                onClick={() => setNoteModal({ reportId: record._id, action: 'dismiss' })}
                            >
                                Bỏ qua
                            </Button>
                        </>
                    )}
                </Space>
            ),
        },
    ];

    return (
        <Card
            title="Quản lý báo cáo vi phạm"
            extra={
                <Segmented
                    value={statusFilter}
                    onChange={setStatusFilter}
                    options={[
                        { label: 'Tất cả', value: 'all' },
                        { label: 'Chờ xử lý', value: 'pending' },
                        { label: 'Đã xử lý', value: 'resolved' },
                        { label: 'Đã bỏ qua', value: 'dismissed' },
                    ]}
                />
            }
        >
            <Table
                columns={columns}
                dataSource={reports}
                rowKey="_id"
                loading={loading}
                pagination={{ pageSize: 10 }}
                scroll={{ x: 'max-content' }}
            />

            <Modal
                title={noteModal?.action === 'resolve' ? 'Xác nhận đã xử lý báo cáo' : 'Bỏ qua báo cáo'}
                open={Boolean(noteModal)}
                onCancel={() => {
                    setNoteModal(null);
                    setAdminNote('');
                }}
                onOk={() => handleAction(noteModal.reportId, noteModal.action, adminNote)}
                okText="Xác nhận"
                cancelText="Hủy"
            >
                <Input.TextArea
                    rows={3}
                    placeholder="Ghi chú xử lý của Admin (không bắt buộc)..."
                    value={adminNote}
                    onChange={(e) => setAdminNote(e.target.value)}
                />
            </Modal>
        </Card>
    );
}

export default ManagerReport;

