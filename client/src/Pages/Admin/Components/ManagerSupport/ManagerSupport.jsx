import { useEffect, useState } from 'react';
import { Card, Table, Tag, Space, Button, Modal, Input, Popconfirm, message } from 'antd';
import { CheckOutlined, CloseOutlined, CheckCircleOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { requestAdminGetSupportRequests, requestAdminHandleSupport } from '../../../../config/request';

function ManagerSupport() {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(false);
    const [noteModal, setNoteModal] = useState(null);
    const [adminNote, setAdminNote] = useState('');

    const fetchRequests = async () => {
        setLoading(true);
        try {
            const res = await requestAdminGetSupportRequests();
            setItems(res?.metadata || []);
        } catch {
            message.error('Không thể tải danh sách yêu cầu hỗ trợ');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRequests();
    }, []);

    const handleProcess = async (requestId, action, note = '') => {
        try {
            const res = await requestAdminHandleSupport({ requestId, action, adminNote: note });
            message.success(res.message);
            setNoteModal(null);
            setAdminNote('');
            fetchRequests();
        } catch (error) {
            message.error(error?.response?.data?.message || 'Xử lý yêu cầu thất bại');
        }
    };

    const typeMap = {
        payment_support: { color: 'blue', text: 'Hỗ trợ giao dịch' },
        refund: { color: 'purple', text: 'Hoàn tiền' },
        account_delete: { color: 'red', text: 'Yêu cầu xóa TK' },
    };

    const columns = [
        {
            title: 'Người gửi',
            key: 'user',
            render: (_, r) => (
                <div>
                    <div style={{ fontWeight: 600 }}>{r.userId?.fullName || 'Người dùng'}</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>
                        {r.userId?.email} · {r.userId?.phone}
                    </div>
                </div>
            ),
        },
        {
            title: 'Loại yêu cầu',
            dataIndex: 'type',
            key: 'type',
            render: (t) => {
                const cfg = typeMap[t] || { color: 'default', text: t };
                return <Tag color={cfg.color}>{cfg.text}</Tag>;
            },
        },
        {
            title: 'Tiêu đề & Nội dung',
            key: 'subject',
            width: 280,
            render: (_, r) => (
                <div>
                    <div style={{ fontWeight: 600 }}>{r.subject}</div>
                    <div style={{ fontSize: 12, color: '#475569' }}>{r.description}</div>
                </div>
            ),
        },
        {
            title: 'Số tiền hoàn',
            dataIndex: 'amount',
            key: 'amount',
            render: (a) => (a > 0 ? `${Number(a).toLocaleString('vi-VN')} VNĐ` : '-'),
        },
        {
            title: 'Trạng thái',
            dataIndex: 'status',
            key: 'status',
            render: (s, r) => (
                <div>
                    <Tag color={s === 'approved' || s === 'resolved' ? 'green' : s === 'rejected' ? 'red' : 'orange'}>
                        {s === 'approved' ? 'Đã duyệt' : s === 'resolved' ? 'Đã xử lý' : s === 'rejected' ? 'Từ chối' : 'Chờ xử lý'}
                    </Tag>
                    {r.adminNote && <div style={{ fontSize: 11, color: '#64748b' }}>{r.adminNote}</div>}
                </div>
            ),
        },
        {
            title: 'Ngày gửi',
            dataIndex: 'createdAt',
            key: 'createdAt',
            render: (d) => dayjs(d).format('HH:mm DD/MM/YYYY'),
        },
        {
            title: 'Thao tác',
            key: 'actions',
            render: (_, record) =>
                record.status === 'pending' && (
                    <Space wrap size="small">
                        {record.type === 'refund' && (
                            <Popconfirm
                                title={`Chấp thuận hoàn ${Number(record.amount || 0).toLocaleString('vi-VN')} VNĐ vào ví chủ trọ?`}
                                onConfirm={() => handleProcess(record._id, 'approved', 'Đã hoàn tiền theo chính sách')}
                                okText="Hoàn tiền"
                                cancelText="Hủy"
                            >
                                <Button size="small" type="primary" style={{ backgroundColor: '#52c41a', borderColor: '#52c41a' }} icon={<CheckOutlined />}>
                                    Duyệt hoàn tiền
                                </Button>
                            </Popconfirm>
                        )}
                        {record.type === 'account_delete' && (
                            <Popconfirm
                                title="Xác nhận xóa mềm (ẩn/khóa) tài khoản này?"
                                onConfirm={() => handleProcess(record._id, 'approved', 'Đã xóa tài khoản theo yêu cầu')}
                                okText="Xóa tài khoản"
                                okButtonProps={{ danger: true }}
                                cancelText="Hủy"
                            >
                                <Button size="small" danger type="primary" icon={<CheckOutlined />}>
                                    Duyệt xóa TK
                                </Button>
                            </Popconfirm>
                        )}
                        {record.type === 'payment_support' && (
                            <Button
                                size="small"
                                type="primary"
                                icon={<CheckCircleOutlined />}
                                onClick={() => setNoteModal({ id: record._id, action: 'resolved' })}
                            >
                                Đánh dấu đã hỗ trợ
                            </Button>
                        )}
                        <Button size="small" danger icon={<CloseOutlined />} onClick={() => setNoteModal({ id: record._id, action: 'rejected' })}>
                            Từ chối
                        </Button>
                    </Space>
                ),
        },
    ];

    return (
        <Card title="Hỗ trợ giao dịch, Hoàn tiền & Yêu cầu xóa tài khoản">
            <Table columns={columns} dataSource={items} rowKey="_id" loading={loading} pagination={{ pageSize: 10 }} scroll={{ x: 'max-content' }} />

            <Modal
                title={noteModal?.action === 'rejected' ? 'Từ chối yêu cầu' : 'Xác nhận đã xử lý yêu cầu'}
                open={Boolean(noteModal)}
                onCancel={() => setNoteModal(null)}
                onOk={() => handleProcess(noteModal.id, noteModal.action, adminNote)}
                okText="Xác nhận"
                cancelText="Hủy"
            >
                <Input.TextArea
                    rows={3}
                    value={adminNote}
                    onChange={(e) => setAdminNote(e.target.value)}
                    placeholder="Ghi chú phản hồi cho người dùng..."
                />
            </Modal>
        </Card>
    );
}

export default ManagerSupport;

