import { useState } from 'react';
import { Button, Modal, Space, Table, Tag } from 'antd';
import { SwapOutlined, DeleteOutlined, CloseOutlined, EyeOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../../hooks/useStore';
import imgDefault from '../../assets/images/img_default.svg';

const CATEGORY_MAP = {
    'phong-tro': 'Phòng trọ',
    'nha-nguyen-can': 'Nhà nguyên căn',
    'can-ho-chung-cu': 'Căn hộ chung cư',
    'can-ho-mini': 'Căn hộ mini',
};

function CompareBar() {
    const { comparePosts, toggleComparePost, clearComparePosts } = useStore();
    const [open, setOpen] = useState(false);
    const navigate = useNavigate();

    if (!comparePosts || comparePosts.length === 0) {
        return null;
    }

    const metricRows = [
        {
            key: 'image',
            label: 'Hình ảnh',
            render: (p) => (
                <img
                    src={p.images?.[0] || imgDefault}
                    alt={p.title}
                    style={{ width: 130, height: 85, objectFit: 'cover', borderRadius: 8 }}
                />
            ),
        },
        {
            key: 'price',
            label: 'Giá thuê',
            render: (p) => (
                <span style={{ color: '#e51f40', fontWeight: 700 }}>{Number(p.price || 0).toLocaleString('vi-VN')} đ/tháng</span>
            ),
        },
        {
            key: 'area',
            label: 'Diện tích',
            render: (p) => `${p.area || 0} m²`,
        },
        {
            key: 'unitPrice',
            label: 'Đơn giá / m²',
            render: (p) =>
                p.area > 0 ? `${Math.round(Number(p.price || 0) / Number(p.area)).toLocaleString('vi-VN')} đ/m²` : '-',
        },
        {
            key: 'category',
            label: 'Loại hình',
            render: (p) => CATEGORY_MAP[p.category] || p.category,
        },
        {
            key: 'roomStatus',
            label: 'Tình trạng',
            render: (p) => (
                <Tag color={p.roomStatus === 'rented' ? 'red' : 'green'}>
                    {p.roomStatus === 'rented' ? 'Đã cho thuê' : 'Còn phòng'}
                </Tag>
            ),
        },
        {
            key: 'location',
            label: 'Địa chỉ',
            render: (p) => p.location,
        },
        {
            key: 'options',
            label: 'Tiện ích',
            render: (p) => (
                <Space wrap size={[4, 4]}>
                    {(Array.isArray(p.options) ? p.options : []).map((opt, idx) => (
                        <Tag key={idx} color="blue">
                            {opt}
                        </Tag>
                    ))}
                </Space>
            ),
        },
        {
            key: 'action',
            label: 'Thao tác',
            render: (p) => (
                <Space>
                    <Button
                        size="small"
                        type="primary"
                        icon={<EyeOutlined />}
                        onClick={() => {
                            setOpen(false);
                            navigate(`/chi-tiet-tin-dang/${p._id}`);
                        }}
                    >
                        Xem
                    </Button>
                    <Button size="small" danger icon={<DeleteOutlined />} onClick={() => toggleComparePost(p)} />
                </Space>
            ),
        },
    ];

    const columns = [
        {
            title: 'Tiêu chí',
            dataIndex: 'label',
            key: 'label',
            width: 140,
            render: (text) => <strong>{text}</strong>,
        },
        ...comparePosts.map((post) => ({
            title: post.title,
            key: post._id,
            render: (_, row) => row.render(post),
        })),
    ];

    return (
        <>
            <div
                style={{
                    position: 'fixed',
                    bottom: 20,
                    left: 20,
                    zIndex: 1050,
                    background: '#fff',
                    borderRadius: 12,
                    padding: '10px 14px',
                    boxShadow: '0 8px 28px rgba(15, 23, 42, 0.18)',
                    border: '1px solid #fecdd3',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    flexWrap: 'wrap',
                    maxWidth: 'calc(100vw - 120px)',
                }}
            >
                <Tag color="red" style={{ margin: 0, fontWeight: 600 }}>
                    So sánh ({comparePosts.length}/3)
                </Tag>
                {comparePosts.map((p) => (
                    <Tag key={p._id} closable onClose={() => toggleComparePost(p)} style={{ margin: 0, maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {p.title}
                    </Tag>
                ))}
                <Button type="primary" danger size="small" icon={<SwapOutlined />} onClick={() => setOpen(true)} disabled={comparePosts.length < 2}>
                    So sánh ngay
                </Button>
                <Button size="small" icon={<CloseOutlined />} onClick={clearComparePosts}>
                    Xóa
                </Button>
            </div>

            <Modal
                title={`So sánh ${comparePosts.length} phòng trọ`}
                open={open}
                onCancel={() => setOpen(false)}
                footer={null}
                width={920}
            >
                <Table
                    columns={columns}
                    dataSource={metricRows}
                    rowKey="key"
                    pagination={false}
                    bordered
                    scroll={{ x: 'max-content' }}
                />
            </Modal>
        </>
    );
}

export default CompareBar;

