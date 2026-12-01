import { useEffect, useState } from 'react';
import { Card, Table, Tag, Segmented, message } from 'antd';
import dayjs from 'dayjs';
import { requestAdminGetAuditLogs } from '../../../../config/request';

const CATEGORY_MAP = {
    moderation: { color: 'blue', text: 'Kiểm duyệt' },
    role_change: { color: 'gold', text: 'Phân quyền' },
    user_control: { color: 'red', text: 'Khóa / Cảnh báo' },
    pricing: { color: 'cyan', text: 'Bảng giá' },
    config: { color: 'purple', text: 'Cấu hình' },
    support: { color: 'green', text: 'Hỗ trợ / Hoàn tiền' },
    security: { color: 'volcano', text: 'Bảo mật / 2FA' },
};

function ManagerAuditLogs() {
    const [logs, setLogs] = useState([]);
    const [category, setCategory] = useState('all');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const fetchLogs = async () => {
            setLoading(true);
            try {
                const res = await requestAdminGetAuditLogs({ category });
                setLogs(res?.metadata || []);
            } catch {
                message.error('Không thể tải nhật ký hoạt động quản trị');
            } finally {
                setLoading(false);
            }
        };
        fetchLogs();
    }, [category]);

    const columns = [
        {
            title: 'Thời gian',
            dataIndex: 'createdAt',
            key: 'createdAt',
            width: 150,
            render: (d) => dayjs(d).format('HH:mm DD/MM/YYYY'),
        },
        {
            title: 'Nhóm nhật ký',
            dataIndex: 'category',
            key: 'category',
            width: 150,
            render: (c) => {
                const cfg = CATEGORY_MAP[c] || { color: 'default', text: c };
                return <Tag color={cfg.color}>{cfg.text}</Tag>;
            },
        },
        {
            title: 'Người thực hiện',
            dataIndex: 'actorName',
            key: 'actorName',
            width: 150,
            render: (name, r) => `${name || 'Admin'} (${r.actorRole || 'admin'})`,
        },
        {
            title: 'Hành động',
            dataIndex: 'action',
            key: 'action',
            width: 190,
            render: (a) => <Tag>{a}</Tag>,
        },
        {
            title: 'Chi tiết thay đổi',
            dataIndex: 'details',
            key: 'details',
        },
    ];

    return (
        <Card
            title="Lịch sử kiểm duyệt, phân quyền & Nhật ký hoạt động quản trị"
            extra={
                <Segmented
                    value={category}
                    onChange={setCategory}
                    options={[
                        { label: 'Tất cả', value: 'all' },
                        { label: 'Kiểm duyệt', value: 'moderation' },
                        { label: 'Phân quyền', value: 'role_change' },
                        { label: 'Khóa / Cảnh báo', value: 'user_control' },
                        { label: 'Hỗ trợ / Hoàn tiền', value: 'support' },
                        { label: 'Bảo mật', value: 'security' },
                    ]}
                />
            }
        >
            <Table
                columns={columns}
                dataSource={logs}
                rowKey="_id"
                loading={loading}
                pagination={{ pageSize: 12 }}
                scroll={{ x: 'max-content' }}
            />
        </Card>
    );
}

export default ManagerAuditLogs;

