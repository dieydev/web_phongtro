import { useEffect, useState } from 'react';
import { Card, Table, Button, Tag, Modal, Input, Tabs, Alert, Empty, Typography, message } from 'antd';
import { StopOutlined, DeleteOutlined, FileProtectOutlined } from '@ant-design/icons';
import {
    requestCreateSupportRequest,
    requestGetBlockedUsers,
    requestGetSiteConfig,
    requestUnblockUser,
} from '../../../../config/request';
import { useStore } from '../../../../hooks/useStore';

const { Paragraph } = Typography;

function AccountSecurity() {
    const { dataUser, fetchAuth } = useStore();
    const [blocked, setBlocked] = useState([]);
    const [config, setConfig] = useState({ terms: '', privacy: '' });
    const [deleteModal, setDeleteModal] = useState(false);
    const [deleteReason, setDeleteReason] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const fetchBlocked = async () => {
        try {
            const res = await requestGetBlockedUsers();
            setBlocked(res?.metadata || []);
        } catch {
            // ignore
        }
    };

    useEffect(() => {
        fetchBlocked();
        requestGetSiteConfig()
            .then((res) => {
                if (res?.metadata) setConfig(res.metadata);
            })
            .catch(() => {});
    }, []);

    const handleUnblock = async (targetUserId) => {
        try {
            const res = await requestUnblockUser({ targetUserId });
            message.success(res.message);
            fetchBlocked();
        } catch {
            message.error('Bỏ chặn thất bại');
        }
    };

    const handleRequestDelete = async () => {
        if (!deleteReason.trim()) {
            return message.warning('Vui lòng nhập lý do yêu cầu xóa tài khoản');
        }
        try {
            setSubmitting(true);
            const res = await requestCreateSupportRequest({
                type: 'account_delete',
                subject: `Yêu cầu xóa tài khoản (${dataUser?.email})`,
                description: deleteReason.trim(),
            });
            message.success(res.message);
            setDeleteModal(false);
            setDeleteReason('');
            fetchAuth();
        } catch (error) {
            message.error(error?.response?.data?.message || 'Gửi yêu cầu thất bại');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <Card
                title={
                    <span>
                        <StopOutlined style={{ marginRight: 8, color: '#e51f40' }} />
                        Danh sách người dùng đã chặn ({blocked.length})
                    </span>
                }
            >
                {blocked.length > 0 ? (
                    <Table
                        dataSource={blocked}
                        rowKey="_id"
                        pagination={false}
                        columns={[
                            { title: 'Họ và tên', dataIndex: 'fullName', key: 'fullName' },
                            { title: 'Email', dataIndex: 'email', key: 'email' },
                            {
                                title: 'Thao tác',
                                key: 'action',
                                render: (_, record) => (
                                    <Button size="small" onClick={() => handleUnblock(record._id)}>
                                        Bỏ chặn
                                    </Button>
                                ),
                            },
                        ]}
                    />
                ) : (
                    <Empty description="Bạn chưa chặn người dùng nào" image={Empty.PRESENTED_IMAGE_SIMPLE} />
                )}
            </Card>

            <Card
                title={
                    <span>
                        <FileProtectOutlined style={{ marginRight: 8, color: '#0ea5e9' }} />
                        Điều khoản sử dụng & Chính sách bảo mật dữ liệu
                    </span>
                }
            >
                <Tabs
                    items={[
                        {
                            key: 'terms',
                            label: 'Điều khoản sử dụng',
                            children: (
                                <Paragraph style={{ whiteSpace: 'pre-line', margin: 0 }}>
                                    {config.terms || 'Đang cập nhật...'}
                                </Paragraph>
                            ),
                        },
                        {
                            key: 'privacy',
                            label: 'Chính sách bảo mật & Dữ liệu cá nhân',
                            children: (
                                <Paragraph style={{ whiteSpace: 'pre-line', margin: 0 }}>
                                    {config.privacy || 'Đang cập nhật...'}
                                </Paragraph>
                            ),
                        },
                    ]}
                />
            </Card>

            <Card
                title={
                    <span>
                        <DeleteOutlined style={{ marginRight: 8, color: '#ef4444' }} />
                        Yêu cầu xóa tài khoản
                    </span>
                }
            >
                {dataUser?.deleteRequestStatus === 'pending' ? (
                    <Alert
                        type="warning"
                        showIcon
                        message="Yêu cầu xóa tài khoản của bạn đang chờ Quản trị viên xử lý"
                        description="Dữ liệu cá nhân sẽ được ẩn/xóa an toàn sau khi Admin hoàn tất đối soát."
                    />
                ) : (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                        <div>
                            Bạn có quyền yêu cầu xóa tài khoản khỏi hệ thống. Các dữ liệu giao dịch tài chính vẫn được lưu vết để đối soát theo quy định.
                        </div>
                        <Button danger icon={<DeleteOutlined />} onClick={() => setDeleteModal(true)}>
                            Gửi yêu cầu xóa tài khoản
                        </Button>
                    </div>
                )}
            </Card>

            <Modal
                title="Yêu cầu xóa tài khoản"
                open={deleteModal}
                onCancel={() => setDeleteModal(false)}
                onOk={handleRequestDelete}
                okText="Gửi yêu cầu"
                okButtonProps={{ danger: true }}
                cancelText="Hủy"
                confirmLoading={submitting}
            >
                <Input.TextArea
                    rows={3}
                    placeholder="Vui lòng cho biết lý do bạn muốn xóa tài khoản..."
                    value={deleteReason}
                    onChange={(e) => setDeleteReason(e.target.value)}
                />
            </Modal>
        </div>
    );
}

export default AccountSecurity;

