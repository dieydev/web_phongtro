import { useEffect, useState } from 'react';
import { Card, Tabs, Form, Input, Button, Space, Tag, Switch, Divider, Popconfirm, message } from 'antd';
import { SaveOutlined, PlusOutlined, DeleteOutlined, ClearOutlined } from '@ant-design/icons';
import {
    requestAdminCleanupUnusedImages,
    requestAdminUpdateSiteConfig,
    requestGetSiteConfig,
} from '../../../../config/request';

function ManagerSiteConfig() {
    const [loading, setLoading] = useState(false);
    const [categories, setCategories] = useState([]);
    const [newCatKey, setNewCatKey] = useState('');
    const [newCatLabel, setNewCatLabel] = useState('');

    const [amenities, setAmenities] = useState([]);
    const [newAmenity, setNewAmenity] = useState('');

    const [banners, setBanners] = useState([]);
    const [terms, setTerms] = useState('');
    const [privacy, setPrivacy] = useState('');
    const [cleaning, setCleaning] = useState(false);

    useEffect(() => {
        const fetchConfig = async () => {
            setLoading(true);
            try {
                const res = await requestGetSiteConfig();
                const cfg = res?.metadata || {};
                setCategories(cfg.categories || []);
                setAmenities(cfg.amenities || []);
                setBanners(cfg.banners || []);
                setTerms(cfg.terms || '');
                setPrivacy(cfg.privacy || '');
            } catch {
                message.error('Không thể tải cấu hình hệ thống');
            } finally {
                setLoading(false);
            }
        };
        fetchConfig();
    }, []);

    const saveKey = async (key, value) => {
        try {
            const res = await requestAdminUpdateSiteConfig({ key, value });
            message.success(res.message);
        } catch (error) {
            message.error(error?.response?.data?.message || 'Lưu cấu hình thất bại');
        }
    };

    const handleCleanupImages = async () => {
        try {
            setCleaning(true);
            const res = await requestAdminCleanupUnusedImages();
            message.success(res.message);
        } catch (error) {
            message.error(error?.response?.data?.message || 'Dọn dẹp ảnh thất bại');
        } finally {
            setCleaning(false);
        }
    };

    return (
        <Card
            title="Quản lý Danh mục, Tiện nghi, Banner & Chính sách hệ thống"
            loading={loading}
            extra={
                <Popconfirm
                    title="Dọn dẹp ảnh không còn sử dụng (cũ hơn 24h)?"
                    onConfirm={handleCleanupImages}
                    okText="Dọn dẹp an toàn"
                    cancelText="Hủy"
                >
                    <Button icon={<ClearOutlined />} loading={cleaning}>
                        Dọn dẹp ảnh rác
                    </Button>
                </Popconfirm>
            }
        >
            <Tabs
                items={[
                    {
                        key: 'categories',
                        label: 'Danh mục loại phòng',
                        children: (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                                {categories.map((cat, idx) => (
                                    <div key={cat.key || idx} style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                                        <Tag style={{ minWidth: 150 }}>{cat.key}</Tag>
                                        <Input
                                            value={cat.label}
                                            onChange={(e) => {
                                                const next = [...categories];
                                                next[idx] = { ...cat, label: e.target.value };
                                                setCategories(next);
                                            }}
                                            style={{ maxWidth: 260 }}
                                        />
                                        <Switch
                                            checked={cat.active !== false}
                                            onChange={(checked) => {
                                                const next = [...categories];
                                                next[idx] = { ...cat, active: checked };
                                                setCategories(next);
                                            }}
                                            checkedChildren="Bật"
                                            unCheckedChildren="Ẩn"
                                        />
                                    </div>
                                ))}
                                <Divider />
                                <Space>
                                    <Input
                                        placeholder="Mã (vd: ktx-o-ghep)"
                                        value={newCatKey}
                                        onChange={(e) => setNewCatKey(e.target.value)}
                                    />
                                    <Input
                                        placeholder="Tên hiển thị (vd: Ký túc xá / Ở ghép)"
                                        value={newCatLabel}
                                        onChange={(e) => setNewCatLabel(e.target.value)}
                                    />
                                    <Button
                                        icon={<PlusOutlined />}
                                        onClick={() => {
                                            if (!newCatKey.trim() || !newCatLabel.trim()) return;
                                            setCategories([...categories, { key: newCatKey.trim(), label: newCatLabel.trim(), active: true }]);
                                            setNewCatKey('');
                                            setNewCatLabel('');
                                        }}
                                    >
                                        Thêm loại phòng
                                    </Button>
                                </Space>
                                <div>
                                    <Button type="primary" icon={<SaveOutlined />} onClick={() => saveKey('categories', categories)}>
                                        Lưu danh mục loại phòng
                                    </Button>
                                </div>
                            </div>
                        ),
                    },
                    {
                        key: 'amenities',
                        label: 'Tiện nghi phòng trọ',
                        children: (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                                <Space wrap>
                                    {amenities.map((item, idx) => (
                                        <Tag
                                            key={idx}
                                            color="blue"
                                            closable
                                            onClose={() => setAmenities(amenities.filter((_, i) => i !== idx))}
                                            style={{ padding: '4px 10px', fontSize: 13 }}
                                        >
                                            {item}
                                        </Tag>
                                    ))}
                                </Space>
                                <Space>
                                    <Input
                                        placeholder="Thêm tiện nghi mới (VD: Có ban công)"
                                        value={newAmenity}
                                        onChange={(e) => setNewAmenity(e.target.value)}
                                    />
                                    <Button
                                        icon={<PlusOutlined />}
                                        onClick={() => {
                                            if (!newAmenity.trim()) return;
                                            setAmenities([...amenities, newAmenity.trim()]);
                                            setNewAmenity('');
                                        }}
                                    >
                                        Thêm tiện nghi
                                    </Button>
                                </Space>
                                <div>
                                    <Button type="primary" icon={<SaveOutlined />} onClick={() => saveKey('amenities', amenities)}>
                                        Lưu danh sách tiện nghi
                                    </Button>
                                </div>
                            </div>
                        ),
                    },
                    {
                        key: 'banners',
                        label: 'Banner trang chủ',
                        children: (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                                {banners.map((b, idx) => (
                                    <Card size="small" key={idx} title={`Banner #${idx + 1}`}>
                                        <Form layout="vertical">
                                            <Form.Item label="Tiêu đề Banner">
                                                <Input
                                                    value={b.title}
                                                    onChange={(e) => {
                                                        const next = [...banners];
                                                        next[idx] = { ...b, title: e.target.value };
                                                        setBanners(next);
                                                    }}
                                                />
                                            </Form.Item>
                                            <Form.Item label="Mô tả ngắn">
                                                <Input
                                                    value={b.subtitle}
                                                    onChange={(e) => {
                                                        const next = [...banners];
                                                        next[idx] = { ...b, subtitle: e.target.value };
                                                        setBanners(next);
                                                    }}
                                                />
                                            </Form.Item>
                                            <Space>
                                                <Switch
                                                    checked={b.active !== false}
                                                    onChange={(checked) => {
                                                        const next = [...banners];
                                                        next[idx] = { ...b, active: checked };
                                                        setBanners(next);
                                                    }}
                                                    checkedChildren="Hiển thị"
                                                    unCheckedChildren="Ẩn"
                                                />
                                                <Button
                                                    danger
                                                    size="small"
                                                    icon={<DeleteOutlined />}
                                                    onClick={() => setBanners(banners.filter((_, i) => i !== idx))}
                                                >
                                                    Xóa
                                                </Button>
                                            </Space>
                                        </Form>
                                    </Card>
                                ))}
                                <Space>
                                    <Button
                                        icon={<PlusOutlined />}
                                        onClick={() => setBanners([...banners, { title: 'Banner mới', subtitle: 'Mô tả ưu đãi', active: true }])}
                                    >
                                        Thêm Banner
                                    </Button>
                                    <Button type="primary" icon={<SaveOutlined />} onClick={() => saveKey('banners', banners)}>
                                        Lưu Banner trang chủ
                                    </Button>
                                </Space>
                            </div>
                        ),
                    },
                    {
                        key: 'policies',
                        label: 'Điều khoản & Chính sách bảo mật',
                        children: (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                                <div>
                                    <h4>Điều khoản sử dụng</h4>
                                    <Input.TextArea rows={5} value={terms} onChange={(e) => setTerms(e.target.value)} />
                                    <Button type="primary" icon={<SaveOutlined />} style={{ marginTop: 8 }} onClick={() => saveKey('terms', terms)}>
                                        Lưu Điều khoản sử dụng
                                    </Button>
                                </div>
                                <Divider />
                                <div>
                                    <h4>Chính sách bảo mật & Dữ liệu cá nhân</h4>
                                    <Input.TextArea rows={5} value={privacy} onChange={(e) => setPrivacy(e.target.value)} />
                                    <Button type="primary" icon={<SaveOutlined />} style={{ marginTop: 8 }} onClick={() => saveKey('privacy', privacy)}>
                                        Lưu Chính sách bảo mật
                                    </Button>
                                </div>
                            </div>
                        ),
                    },
                ]}
            />
        </Card>
    );
}

export default ManagerSiteConfig;

