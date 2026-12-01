import React, { useState, useEffect } from 'react';
import {
    Form,
    Input,
    InputNumber,
    Select,
    Upload,
    Button,
    message,
    Row,
    Col,
    Checkbox,
    Divider,
    Typography,
    AutoComplete,
    Table,
    Statistic,
    Alert,
    Modal,
    Tag,
    Space,
} from 'antd';
import { UploadOutlined, EyeOutlined, SaveOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
dayjs.extend(utc);

import { requestCreatePost, requestGetPricing, requestGetSiteConfig, requestUploadImages } from '../../../../config/request';
import { useStore } from '../../../../hooks/useStore';
import { Link } from 'react-router-dom';

const { Option } = Select;
const { Title } = Typography;

import axios from 'axios';
import useDebounce from '../../../../hooks/useDebounce';

const normFile = (e) => {
    if (Array.isArray(e)) {
        return e;
    }
    return e && e.fileList;
};

const dataSource = [
    {
        key: '1',
        typeNews: 'Tin VIP',
        '3 ngày': 50000,
        '7 ngày': 315000,
        '30 ngày': 1200000,
    },
    {
        key: '2',
        typeNews: 'Tin thường',
        '3 ngày': 10000,
        '7 ngày': 60000,
        '30 ngày': 1000000,
    },
];

const columns = [
    {
        title: 'Loại Tin',
        dataIndex: 'typeNews',
        key: 'typeNews',
    },
    {
        title: '3 ngày',
        dataIndex: '3 ngày',
        key: '3 ngày',
        render: (price) => (typeof price === 'number' ? `${price.toLocaleString('vi-VN')} VNĐ` : price),
    },
    {
        title: '7 ngày',
        dataIndex: '7 ngày',
        key: '7 ngày',
        render: (price) => (typeof price === 'number' ? `${price.toLocaleString('vi-VN')} VNĐ` : price),
    },
    {
        title: '30 ngày',
        dataIndex: '30 ngày',
        key: '30 ngày',
        render: (price) => (typeof price === 'number' ? `${price.toLocaleString('vi-VN')} VNĐ` : price),
    },
];

const optionLabels = [
    'Đầy đủ nội thất',
    'Có gác',
    'Có kệ bếp',
    'Có máy lạnh',
    'Có máy giặt',
    'Có tủ lạnh',
    'Có thang máy',
    'Không chung chủ',
    'Giờ giấc tự do',
    'Có bảo vệ 24/24',
    'Có hầm để xe',
];

const durationOptions = [
    { label: '3 ngày', value: 3 },
    { label: '7 ngày', value: 7 },
    { label: '30 ngày', value: 30 },
];

function AddPostForm({ onFinish, onCancel, initialValues }) {
    const [form] = Form.useForm();
    const { dataUser } = useStore();
    const [fileList, setFileList] = useState([]);
    const [submitting, setSubmitting] = useState(false);
    const [valueSearch, setValueSearch] = useState('');
    const [dataSearch, setDataSearch] = useState([]);
    const debouncedSearch = useDebounce(valueSearch, 500);
    const [mapQuery, setMapQuery] = useState(initialValues?.location || 'Thủ Dầu Một, Bình Dương');
    const [dateEnd, setDateEnd] = useState(null);
    const [estimatedCost, setEstimatedCost] = useState(0);
    const [pricingRows, setPricingRows] = useState(dataSource);
    const [categoryList, setCategoryList] = useState([
        { key: 'phong-tro', label: 'Phòng trọ' },
        { key: 'nha-nguyen-can', label: 'Nhà nguyên căn' },
        { key: 'can-ho-chung-cu', label: 'Căn hộ chung cư' },
        { key: 'can-ho-mini', label: 'Căn hộ mini' },
    ]);
    const [amenityList, setAmenityList] = useState(optionLabels);
    const [previewOpen, setPreviewOpen] = useState(false);

    const selectedDuration = Form.useWatch('duration', form);
    const selectedTypeNews = Form.useWatch('typeNews', form);

    useEffect(() => {
        requestGetSiteConfig()
            .then((res) => {
                if (Array.isArray(res?.metadata?.categories) && res.metadata.categories.length > 0) {
                    setCategoryList(res.metadata.categories.filter((c) => c.active !== false));
                }
                if (Array.isArray(res?.metadata?.amenities) && res.metadata.amenities.length > 0) {
                    setAmenityList(res.metadata.amenities);
                }
            })
            .catch(() => {});
    }, []);

    useEffect(() => {
        const fetchPricing = async () => {
            try {
                const res = await requestGetPricing();
                const list = res?.metadata || [];
                if (list.length > 0) {
                    const buildRow = (typeKey, label, rowKey) => {
                        const obj = { key: rowKey, typeNews: label };
                        list.filter((i) => i.typeNews === typeKey).forEach((i) => {
                            obj[`${i.days} ngày`] = i.price;
                        });
                        return obj;
                    };
                    setPricingRows([buildRow('vip', 'Tin VIP', '1'), buildRow('normal', 'Tin thường', '2')]);
                }
            } catch {
                // fallback to default table
            }
        };
        fetchPricing();
    }, []);

    useEffect(() => {
        let calculatedCost = 0;
        if (selectedDuration && selectedTypeNews) {
            const selectedTier = pricingRows.find((item) => {
                const itemTypeKey = item.typeNews === 'Tin VIP' ? 'vip' : 'normal';
                return itemTypeKey === selectedTypeNews;
            });

            if (selectedTier) {
                const durationKey = `${selectedDuration} ngày`;
                setDateEnd(selectedDuration);
                calculatedCost = selectedTier[durationKey] || 0;
            }
        }
        setEstimatedCost(calculatedCost);
    }, [selectedDuration, selectedTypeNews, pricingRows]);

    useEffect(() => {
        const fetchData = async () => {
            if (!debouncedSearch) {
                setDataSearch([]);
                return;
            }
            try {
                const apiKey = import.meta.env.VITE_API_KEY || '3HcKy9jen6utmzxno4HwpkN1fJYll5EM90k53N4K';
                const res = await axios.get('https://rsapi.goong.io/Place/AutoComplete', {
                    params: { input: debouncedSearch, api_key: apiKey },
                });
                setDataSearch(res.data?.predictions || []);
            } catch {
                setDataSearch([]);
            }
        };
        fetchData();
    }, [debouncedSearch]);

    useEffect(() => {
        if (initialValues) {
            form.setFieldsValue({
                ...initialValues,
                location: initialValues.location || initialValues.address,
                options: Array.isArray(initialValues.options) ? initialValues.options : [],
            });
            setMapQuery(initialValues.location || initialValues.address || 'Thủ Dầu Một, Bình Dương');

            if (Array.isArray(initialValues.images)) {
                setFileList(
                    initialValues.images.map((img, index) => ({
                        uid: `-${index + 1}`,
                        name: typeof img === 'string' ? img.substring(img.lastIndexOf('/') + 1) : `image-${index + 1}.png`,
                        status: 'done',
                        url: typeof img === 'string' ? img : undefined,
                        thumbUrl: typeof img === 'string' ? img : undefined,
                    })),
                );
            } else {
                setFileList([]);
            }
        } else {
            form.resetFields();
            form.setFieldsValue({
                username: dataUser?.fullName || '',
                phone: dataUser?.phone || '',
                options: [],
            });
            setFileList([]);
            setMapQuery('Thủ Dầu Một, Bình Dương');
            setEstimatedCost(0);
        }
    }, [initialValues, form, dataUser]);

    const handleFinish = async (values) => {
        if (!fileList || fileList.length === 0) {
            message.warning('Vui lòng tải lên ít nhất 1 hình ảnh phòng trọ');
            return;
        }
        if ((dataUser?.balance || 0) < estimatedCost) {
            message.error('Số dư tài khoản không đủ, vui lòng nạp thêm tiền!');
            return;
        }

        try {
            setSubmitting(true);
            const formData = new FormData();
            const uploadFiles = fileList.filter((f) => f.originFileObj);
            let uploadedUrls = fileList.filter((f) => f.url).map((f) => f.url);
            if (uploadFiles.length > 0) {
                uploadFiles.forEach((file) => formData.append('images', file.originFileObj));
                const resImages = await requestUploadImages(formData);
                uploadedUrls = [...uploadedUrls, ...(resImages?.images || [])];
            }

            const data = {
                title: values.title,
                price: values.price,
                description: values.description,
                category: values.category,
                area: values.area,
                availableRooms: values.availableRooms ?? 1,
                phone: values.phone,
                username: values.username,
                options: values.options || [],
                location: values.location,
                typeNews: values.typeNews,
                images: uploadedUrls,
                dateEnd: values.duration || dateEnd,
                saveAsDraft: Boolean(values.saveAsDraft),
            };

            const res = await requestCreatePost(data);
            message.success(res.message || 'Đăng bài thành công! Bài viết đang chờ Admin duyệt.');
            form.resetFields();
            setFileList([]);
            setEstimatedCost(0);
            onFinish(data);
        } catch (error) {
            message.error(error?.response?.data?.message || 'Có lỗi xảy ra khi đăng bài viết.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleSaveDraft = async () => {
        try {
            const values = await form.validateFields(['title', 'price', 'description', 'category', 'area', 'location', 'username', 'phone']);
            await handleFinish({
                ...form.getFieldsValue(),
                ...values,
                typeNews: form.getFieldValue('typeNews') || 'normal',
                duration: form.getFieldValue('duration') || 7,
                saveAsDraft: true,
            });
        } catch {
            message.warning('Vui lòng điền các trường thông tin cơ bản trước khi lưu bản nháp');
        }
    };

    const handleCancel = () => {
        form.resetFields();
        setFileList([]);
        setEstimatedCost(0);
        onCancel();
    };

    const handleUploadChange = ({ fileList: newFileList }) => {
        setFileList(newFileList);
    };

    const handleLocationSearch = (searchText) => {
        setValueSearch(searchText);
        if (searchText?.trim()) {
            setMapQuery(searchText.trim());
        }
    };

    const handleLocationSelect = (selectedValue) => {
        form.setFieldsValue({ location: selectedValue });
        setMapQuery(selectedValue);
    };

    const insufficientBalance = estimatedCost > 0 && (dataUser?.balance || 0) < estimatedCost;

    return (
        <Form form={form} layout="vertical" onFinish={handleFinish}>
            <Title level={5}>Thông tin cơ bản</Title>
            <Row gutter={24}>
                <Col xs={24} md={12}>
                    <Form.Item
                        name="title"
                        label="Tiêu đề"
                        rules={[{ required: true, message: 'Vui lòng nhập tiêu đề' }]}
                    >
                        <Input placeholder="Ví dụ: Phòng trọ giá rẻ gần ĐH Thủ Dầu Một" />
                    </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                    <Form.Item
                        name="price"
                        label="Giá (VNĐ/tháng)"
                        rules={[{ required: true, message: 'Vui lòng nhập giá' }]}
                    >
                        <InputNumber
                            style={{ width: '100%' }}
                            min={0}
                            formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                            parser={(value) => value.replace(/\$\s?|(,*)/g, '')}
                            placeholder="Ví dụ: 2,500,000"
                        />
                    </Form.Item>
                </Col>
            </Row>

            <Form.Item
                name="description"
                label="Mô tả chi tiết phòng trọ"
                rules={[{ required: true, message: 'Vui lòng nhập mô tả phòng trọ' }]}
            >
                <Input.TextArea
                    rows={5}
                    placeholder="Mô tả chi tiết về phòng, nội thất, giờ giấc, chi phí điện nước, an ninh..."
                />
            </Form.Item>

            <Divider />

            <Title level={5}>Thông tin chi tiết</Title>
            <Row gutter={24}>
                <Col xs={24} md={12}>
                    <Form.Item
                        name="category"
                        label="Loại hình"
                        rules={[{ required: true, message: 'Vui lòng chọn loại hình' }]}
                    >
                        <Select placeholder="Chọn loại hình">
                            {categoryList.map((cat) => (
                                <Option key={cat.key} value={cat.key}>
                                    {cat.label}
                                </Option>
                            ))}
                        </Select>
                    </Form.Item>
                </Col>
                <Col xs={24} md={6}>
                    <Form.Item
                        name="area"
                        label="Diện tích (m²)"
                        rules={[{ required: true, message: 'Vui lòng nhập diện tích' }]}
                    >
                        <InputNumber style={{ width: '100%' }} min={1} placeholder="Ví dụ: 25" />
                    </Form.Item>
                </Col>
                <Col xs={24} md={6}>
                    <Form.Item name="availableRooms" label="Số phòng trống" initialValue={1}>
                        <InputNumber style={{ width: '100%' }} min={0} max={100} />
                    </Form.Item>
                </Col>
            </Row>

            <Divider />

            <Title level={5}>Thông tin liên hệ</Title>
            <Row gutter={24}>
                <Col xs={24} md={12}>
                    <Form.Item
                        name="username"
                        label="Tên người đăng"
                        rules={[{ required: true, message: 'Vui lòng nhập tên người đăng' }]}
                    >
                        <Input placeholder="Tên người cho thuê" />
                    </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                    <Form.Item
                        name="phone"
                        label="Số điện thoại liên hệ"
                        rules={[{ required: true, message: 'Vui lòng nhập số điện thoại' }]}
                    >
                        <Input placeholder="Số điện thoại người đăng" />
                    </Form.Item>
                </Col>
            </Row>

            <Form.Item
                name="location"
                label="Địa chỉ"
                rules={[{ required: true, message: 'Vui lòng nhập hoặc chọn địa chỉ' }]}
            >
                <AutoComplete
                    options={
                        dataSearch?.map((item) => ({
                            value: item.description,
                            label: item.description,
                        })) || []
                    }
                    onSearch={handleLocationSearch}
                    onSelect={handleLocationSelect}
                    notFoundContent={valueSearch ? 'Không tìm thấy địa chỉ' : null}
                    placeholder="Nhập địa chỉ hoặc chọn từ gợi ý..."
                >
                    <Input />
                </AutoComplete>
            </Form.Item>

            <div>
                <h4 style={{ marginBottom: 12 }}>Vị trí & bản đồ</h4>
                <iframe
                    src={`https://www.google.com/maps?q=${encodeURIComponent(mapQuery)}&output=embed`}
                    width="100%"
                    height="320"
                    style={{ border: 0, borderRadius: 8 }}
                    allowFullScreen
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    title="Property Location"
                />
            </div>

            <Divider />

            <Title level={5}>Hình ảnh phòng trọ (Tối đa 8 ảnh)</Title>
            <Form.Item name="images" valuePropName="fileList" getValueFromEvent={normFile}>
                <Upload
                    listType="picture-card"
                    multiple
                    beforeUpload={() => false}
                    fileList={fileList}
                    onChange={handleUploadChange}
                    accept="image/*"
                >
                    {fileList.length >= 8 ? null : (
                        <div>
                            <UploadOutlined />
                            <div style={{ marginTop: 8 }}>Tải ảnh lên</div>
                        </div>
                    )}
                </Upload>
            </Form.Item>

            <Divider />

            <Title level={5}>Tiện nghi & Tùy chọn</Title>
            <Form.Item name="options" initialValue={[]}>
                <Checkbox.Group style={{ width: '100%' }}>
                    <Row gutter={[16, 16]}>
                        {amenityList.map((label) => (
                            <Col xs={24} sm={12} md={8} key={label}>
                                <Checkbox value={label}>{label}</Checkbox>
                            </Col>
                        ))}
                    </Row>
                </Checkbox.Group>
            </Form.Item>

            <Divider />

            <Row gutter={24} align="bottom">
                <Col xs={24} md={8}>
                    <Form.Item
                        name="typeNews"
                        label="Loại tin"
                        rules={[{ required: true, message: 'Vui lòng chọn loại tin' }]}
                    >
                        <Select placeholder="Chọn loại tin">
                            <Option value="vip">Tin VIP</Option>
                            <Option value="normal">Tin thường</Option>
                        </Select>
                    </Form.Item>
                </Col>
                <Col xs={24} md={8}>
                    <Form.Item
                        name="duration"
                        label="Thời gian đăng"
                        rules={[{ required: true, message: 'Vui lòng chọn thời gian đăng' }]}
                    >
                        <Select placeholder="Chọn số ngày">
                            {durationOptions.map((opt) => (
                                <Option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </Option>
                            ))}
                        </Select>
                    </Form.Item>
                </Col>
                <Col xs={24} md={8} style={{ paddingBottom: '24px' }}>
                    <Row gutter={16}>
                        <Col span={12}>
                            <Statistic
                                title="Tạm tính (VNĐ)"
                                value={estimatedCost > 0 ? estimatedCost : '-'}
                                precision={0}
                                formatter={(value) =>
                                    typeof value === 'number' ? value.toLocaleString('vi-VN') : value
                                }
                            />
                        </Col>
                        <Col span={12}>
                            <Statistic
                                title="Số dư ví (VNĐ)"
                                value={dataUser?.balance || 0}
                                valueStyle={{ color: insufficientBalance ? '#e51f40' : '#16a34a' }}
                                formatter={(value) => Number(value).toLocaleString('vi-VN')}
                            />
                        </Col>
                    </Row>
                </Col>
            </Row>

            {insufficientBalance && (
                <Alert
                    type="warning"
                    showIcon
                    style={{ marginBottom: 16 }}
                    message="Số dư ví không đủ để thanh toán gói tin này"
                    action={
                        <Link to="/trang-ca-nhan?tab=recharge">
                            <Button size="small" type="primary" danger>
                                Nạp tiền ngay
                            </Button>
                        </Link>
                    }
                />
            )}

            <div style={{ marginBottom: 24 }}>
                <h4 style={{ marginBottom: 12 }}>Bảng giá dịch vụ</h4>
                <Table dataSource={pricingRows} columns={columns} pagination={false} size="small" bordered />
            </div>

            <Alert
                type="info"
                showIcon
                style={{ marginBottom: 16 }}
                message="Quy tắc tạm giữ số dư"
                description="Phí đăng tin chỉ được tạm giữ khi chờ duyệt. Hệ thống chỉ khấu trừ khi Admin duyệt bài (thời hạn tin tính từ lúc được duyệt) và hoàn trả lại ngay nếu bài bị từ chối hoặc bạn hủy yêu cầu."
            />

            <Form.Item style={{ marginTop: 24, textAlign: 'right' }}>
                <Space wrap>
                    <Button onClick={handleCancel}>Hủy</Button>
                    <Button icon={<EyeOutlined />} onClick={() => setPreviewOpen(true)}>
                        Xem trước bài đăng
                    </Button>
                    <Button icon={<SaveOutlined />} loading={submitting} onClick={handleSaveDraft}>
                        Lưu bản nháp
                    </Button>
                    <Button type="primary" htmlType="submit" loading={submitting} disabled={insufficientBalance}>
                        Gửi duyệt bài đăng
                    </Button>
                </Space>
            </Form.Item>

            <Modal
                title="Xem trước bài đăng phòng trọ"
                open={previewOpen}
                onCancel={() => setPreviewOpen(false)}
                footer={<Button onClick={() => setPreviewOpen(false)}>Đóng xem trước</Button>}
                width={720}
            >
                {(() => {
                    const v = form.getFieldsValue();
                    return (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                            <Space>
                                {v.typeNews === 'vip' && <Tag color="gold">TIN VIP NỔI BẬT</Tag>}
                                <Tag color="green">Còn {v.availableRooms ?? 1} phòng trống</Tag>
                            </Space>
                            <h3 style={{ margin: 0 }}>{v.title || 'Chưa nhập tiêu đề'}</h3>
                            <div style={{ color: '#e51f40', fontWeight: 700, fontSize: 18 }}>
                                {Number(v.price || 0).toLocaleString('vi-VN')} VNĐ/tháng · {v.area || 0} m²
                            </div>
                            <div style={{ color: '#475569' }}>Địa chỉ: {v.location || 'Chưa nhập địa chỉ'}</div>
                            <div style={{ whiteSpace: 'pre-line', background: '#f8fafc', padding: 12, borderRadius: 8 }}>
                                {v.description || 'Chưa có mô tả chi tiết'}
                            </div>
                            <Space wrap>
                                {(v.options || []).map((o) => (
                                    <Tag key={o} color="blue">{o}</Tag>
                                ))}
                            </Space>
                        </div>
                    );
                })()}
            </Modal>
        </Form>
    );
}

export default AddPostForm;
