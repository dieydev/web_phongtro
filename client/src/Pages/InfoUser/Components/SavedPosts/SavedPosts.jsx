import { useEffect, useState } from 'react';
import { Card, Table, Tag, Button, Space, Popconfirm, Empty, message } from 'antd';
import { EyeOutlined, DeleteOutlined, EnvironmentOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { requestDeleteFavourite, requestGetFavourite } from '../../../../config/request';
import imgDefault from '../../../../assets/images/img_default.svg';

function SavedPosts() {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const fetchSaved = async () => {
        setLoading(true);
        try {
            const res = await requestGetFavourite();
            setItems(res?.metadata || []);
        } catch {
            message.error('Không thể tải danh sách tin đã lưu');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSaved();
    }, []);

    const handleRemove = async (postId) => {
        try {
            await requestDeleteFavourite({ postId });
            message.success('Đã bỏ lưu tin');
            fetchSaved();
        } catch {
            message.error('Bỏ lưu tin thất bại');
        }
    };

    const columns = [
        {
            title: 'Phòng trọ',
            key: 'post',
            render: (_, record) => (
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                    <img
                        src={record.images?.[0] || imgDefault}
                        alt={record.title}
                        style={{ width: 72, height: 54, objectFit: 'cover', borderRadius: 6 }}
                    />
                    <div>
                        <div style={{ fontWeight: 600 }}>{record.title}</div>
                        <div style={{ fontSize: 12, color: '#64748b' }}>
                            <EnvironmentOutlined /> {record.location}
                        </div>
                    </div>
                </div>
            ),
        },
        {
            title: 'Giá thuê',
            dataIndex: 'price',
            key: 'price',
            width: 140,
            render: (price) => (
                <span style={{ fontWeight: 600, color: '#e51f40' }}>
                    {Number(price || 0).toLocaleString('vi-VN')} đ/tháng
                </span>
            ),
        },
        {
            title: 'Tình trạng',
            key: 'status',
            width: 150,
            render: (_, record) => {
                const isExpired = record.endDate && dayjs(record.endDate).isBefore(dayjs());
                const isRented = record.roomStatus === 'rented';
                return (
                    <Space direction="vertical" size={4}>
                        <Tag color={isRented ? 'red' : 'green'}>{isRented ? 'Đã cho thuê' : 'Còn phòng'}</Tag>
                        {isExpired && <Tag color="default">Tin hết hạn</Tag>}
                    </Space>
                );
            },
        },
        {
            title: 'Hành động',
            key: 'actions',
            width: 180,
            render: (_, record) => (
                <Space>
                    <Button
                        size="small"
                        type="primary"
                        icon={<EyeOutlined />}
                        onClick={() => navigate(`/chi-tiet-tin-dang/${record._id}`)}
                    >
                        Xem phòng
                    </Button>
                    <Popconfirm title="Bỏ lưu tin này?" onConfirm={() => handleRemove(record._id)} okText="Bỏ lưu" cancelText="Hủy">
                        <Button size="small" danger icon={<DeleteOutlined />}>
                            Bỏ lưu
                        </Button>
                    </Popconfirm>
                </Space>
            ),
        },
    ];

    return items.length > 0 || loading ? (
        <Table columns={columns} dataSource={items} rowKey="_id" loading={loading} pagination={{ pageSize: 8 }} scroll={{ x: 'max-content' }} />
    ) : (
        <Card>
            <Empty description="Bạn chưa lưu tin phòng trọ nào" />
        </Card>
    );
}

export default SavedPosts;

