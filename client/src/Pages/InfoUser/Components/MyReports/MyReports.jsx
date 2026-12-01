import { useEffect, useState } from 'react';
import { Card, Table, Tag, Empty, Typography, message } from 'antd';
import dayjs from 'dayjs';
import { requestGetMyReports } from '../../../../config/request';

const { Text } = Typography;

function MyReports() {
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const fetchMyReports = async () => {
            setLoading(true);
            try {
                const res = await requestGetMyReports();
                setReports(res?.metadata || []);
            } catch {
                message.error('Không thể tải kết quả báo cáo của bạn');
            } finally {
                setLoading(false);
            }
        };
        fetchMyReports();
    }, []);

    const columns = [
        {
            title: 'Loại & Đối tượng',
            key: 'target',
            render: (_, r) =>
                r.reportType === 'message' ? (
                    <div>
                        <Tag color="purple">Tin nhắn</Tag>
                        <Text strong>{r.reportedUserId?.fullName || 'Người dùng'}</Text>
                    </div>
                ) : (
                    <div>
                        <Tag color="blue">Bài đăng</Tag>
                        <Text strong>{r.postId?.title || 'Bài viết'}</Text>
                    </div>
                ),
        },
        {
            title: 'Lý do báo cáo',
            dataIndex: 'reason',
            key: 'reason',
            render: (reason, r) => (
                <div>
                    <Tag color="volcano">{reason}</Tag>
                    {r.description && <div style={{ fontSize: 12, color: '#64748b' }}>{r.description}</div>}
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
            title: 'Kết quả xử lý',
            dataIndex: 'status',
            key: 'status',
            render: (status, r) => (
                <div>
                    {status === 'pending' && <Tag color="orange">Đang chờ Admin xem xét</Tag>}
                    {status === 'resolved' && <Tag color="green">Đã xử lý vi phạm</Tag>}
                    {status === 'dismissed' && <Tag color="default">Đã bỏ qua</Tag>}
                    {r.adminNote && (
                        <div style={{ fontSize: 12, color: '#334155', marginTop: 4 }}>Phản hồi Admin: {r.adminNote}</div>
                    )}
                </div>
            ),
        },
    ];

    return reports.length > 0 || loading ? (
        <Table columns={columns} dataSource={reports} rowKey="_id" loading={loading} pagination={{ pageSize: 8 }} scroll={{ x: 'max-content' }} />
    ) : (
        <Card>
            <Empty description="Bạn chưa gửi báo cáo vi phạm nào" />
        </Card>
    );
}

export default MyReports;

