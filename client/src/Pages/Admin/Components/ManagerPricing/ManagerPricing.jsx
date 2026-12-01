import { useEffect, useState } from 'react';
import { Card, Table, InputNumber, Button, Tag, Typography, message } from 'antd';
import { SaveOutlined, CrownOutlined } from '@ant-design/icons';
import { requestAdminUpdatePricing, requestGetPricing } from '../../../../config/request';

const { Text } = Typography;

function ManagerPricing() {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    const fetchPricing = async () => {
        setLoading(true);
        try {
            const res = await requestGetPricing();
            setItems(res?.metadata || []);
        } catch {
            message.error('Không thể tải bảng giá gói dịch vụ');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPricing();
    }, []);

    const handlePriceChange = (typeNews, days, value) => {
        setItems((prev) =>
            prev.map((item) =>
                item.typeNews === typeNews && Number(item.days) === Number(days)
                    ? { ...item, price: Number(value || 0) }
                    : item,
            ),
        );
    };

    const handleSave = async () => {
        try {
            setSaving(true);
            const res = await requestAdminUpdatePricing({ items });
            setItems(res?.metadata || items);
            message.success(res.message || 'Cập nhật bảng giá thành công');
        } catch (error) {
            message.error(error?.response?.data?.message || 'Lưu bảng giá thất bại');
        } finally {
            setSaving(false);
        }
    };

    const columns = [
        {
            title: 'Loại gói tin',
            dataIndex: 'typeNews',
            key: 'typeNews',
            render: (type) => (
                <Tag color={type === 'vip' ? 'gold' : 'blue'} icon={type === 'vip' ? <CrownOutlined /> : null}>
                    {type === 'vip' ? 'Tin VIP nổi bật' : 'Tin thường'}
                </Tag>
            ),
        },
        {
            title: 'Thời hạn áp dụng',
            dataIndex: 'days',
            key: 'days',
            render: (days) => <Text strong>{days} ngày</Text>,
        },
        {
            title: 'Đơn giá (VNĐ)',
            dataIndex: 'price',
            key: 'price',
            render: (price, record) => (
                <InputNumber
                    value={price}
                    min={0}
                    step={5000}
                    style={{ width: 220 }}
                    formatter={(val) => `${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    parser={(val) => val.replace(/\$\s?|(,*)/g, '')}
                    onChange={(val) => handlePriceChange(record.typeNews, record.days, val)}
                />
            ),
        },
    ];

    return (
        <Card
            title="Quản lý bảng giá gói dịch vụ đăng tin"
            extra={
                <Button type="primary" icon={<SaveOutlined />} loading={saving} onClick={handleSave}>
                    Lưu bảng giá
                </Button>
            }
        >
            <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
                Bảng giá này áp dụng trực tiếp khi Chủ trọ đăng tin mới, gia hạn bài đăng hoặc nâng cấp lên Tin VIP.
            </Text>
            <Table
                columns={columns}
                dataSource={items}
                rowKey={(r) => `${r.typeNews}-${r.days}`}
                loading={loading}
                pagination={false}
            />
        </Card>
    );
}

export default ManagerPricing;

