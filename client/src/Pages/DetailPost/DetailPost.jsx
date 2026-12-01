import classNames from 'classnames/bind';
import styles from './DetailPost.module.scss';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPhoneAlt, faShareAlt, faFlag, faMapMarkerAlt } from '@fortawesome/free-solid-svg-icons';
import { faHeart } from '@fortawesome/free-regular-svg-icons';

import { useState, useEffect } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';

import userDefault from '../../assets/images/user-default.svg';

import dayjs from 'dayjs';

import {
    requestCreateBooking,
    requestCreateFavourite,
    requestCreateReport,
    requestCreateReview,
    requestDeleteFavourite,
    requestGetPostById,
    requestGetPostVip,
    requestGetReviewsByPost,
    requestGetSimilarPosts,
    requestReplyReview,
} from '../../config/request';
import { useStore } from '../../hooks/useStore';
import { useSocket } from '../../hooks/useSocket';
import Messager from '../../utils/Messager/Messager';
import ChatButton from '../../utils/ChatButton/ChatButton';
import CompareBar from '../../Components/CompareBar/CompareBar';
import { Avatar, Button, Card, DatePicker, Divider, Empty, Form, Input, message, Modal, Rate, Select, Space, Tag } from 'antd';
import { CalendarOutlined, EyeOutlined, CheckCircleOutlined, SwapOutlined } from '@ant-design/icons';

const cx = classNames.bind(styles);

function DetailPost() {
    const [selectedImg, setSelectedImg] = useState('');

    const [user, setUser] = useState({});

    const [post, setPost] = useState({});

    const { id } = useParams();

    const [userHeart, setUserHeart] = useState([]);

    const [postVip, setPostVip] = useState([]);

    const fetchPost = async () => {
        const res = await requestGetPostById(id);
        setPost(res.metadata.data);
        setSelectedImg(res?.metadata?.data?.images[0]);
        setUser(res?.metadata?.dataUser);
        setUserHeart(res?.metadata?.userFavourite);
        document.title = `${res.metadata.data.title} - PhongTroXH`;
    };

    const [reviewsData, setReviewsData] = useState({ reviews: [], total: 0, avgRating: 0 });
    const [similarPosts, setSimilarPosts] = useState([]);
    const fetchReviews = async () => {
        try {
            const res = await requestGetReviewsByPost(id);
            if (res?.metadata) setReviewsData(res.metadata);
        } catch {
            // ignore
        }
    };

    useEffect(() => {
        fetchPost();
        fetchReviews();
        requestGetSimilarPosts(id)
            .then((res) => setSimilarPosts(res?.metadata || []))
            .catch(() => {});
    }, [id]);

    useEffect(() => {
        const fetchPostVip = async () => {
            const res = await requestGetPostVip();
            setPostVip(res.metadata);
        };
        fetchPostVip();
    }, []);

    const { dataUser, setDataMessages, toggleComparePost } = useStore();
    const { usersMessage, setUsersMessage } = useSocket();
    const navigate = useNavigate();
    const location = useLocation();
    const [reportModalOpen, setReportModalOpen] = useState(false);
    const [submittingReport, setSubmittingReport] = useState(false);
    const [reportForm] = Form.useForm();
    const [bookingModalOpen, setBookingModalOpen] = useState(false);
    const [submittingBooking, setSubmittingBooking] = useState(false);
    const [bookingForm] = Form.useForm();
    const [reviewForm] = Form.useForm();
    const [submittingReview, setSubmittingReview] = useState(false);
    const [replyingReviewId, setReplyingReviewId] = useState(null);
    const [replyText, setReplyText] = useState('');
    const [submittingReply, setSubmittingReply] = useState(false);

    const promptLogin = (actionText) => {
        Modal.confirm({
            title: 'Yêu cầu đăng nhập',
            content: `Vui lòng đăng nhập để ${actionText}.`,
            okText: 'Đăng nhập ngay',
            cancelText: 'Để sau',
            onOk: () => navigate(`/login?redirect=${encodeURIComponent(location.pathname + location.search)}`),
        });
    };

    const handleCreateFavourite = async () => {
        if (!dataUser?._id) {
            return promptLogin('lưu tin yêu thích');
        }
        try {
            const data = {
                postId: post._id,
            };
            const res = await requestCreateFavourite(data);
            fetchPost();
            message.success(res.message);
        } catch (error) {
            message.error(error?.response?.data?.message || 'Không thể lưu tin');
        }
    };

    const handleDeleteFavourite = async () => {
        if (!dataUser?._id) {
            return promptLogin('bỏ lưu tin yêu thích');
        }
        try {
            const data = {
                postId: post._id,
            };
            const res = await requestDeleteFavourite(data);
            fetchPost();
            message.error(res.message);
        } catch (error) {
            message.error(error?.response?.data?.message || 'Không thể bỏ lưu tin');
        }
    };

    const handleSharePost = async () => {
        try {
            await navigator.clipboard.writeText(window.location.href);
            message.success('Đã sao chép liên kết bài đăng!');
        } catch {
            message.info('Hãy sao chép đường dẫn trên thanh trình duyệt để chia sẻ.');
        }
    };

    const handleOpenReport = () => {
        if (!dataUser?._id) {
            return promptLogin('báo cáo bài đăng vi phạm');
        }
        reportForm.resetFields();
        setReportModalOpen(true);
    };

    const handleSubmitReport = async () => {
        try {
            const values = await reportForm.validateFields();
            setSubmittingReport(true);
            const res = await requestCreateReport({
                postId: post._id,
                reason: values.reason,
                description: values.description,
            });
            message.success(res.message || 'Đã gửi báo cáo vi phạm');
            setReportModalOpen(false);
        } catch (error) {
            if (!error?.errorFields) {
                message.error(error?.response?.data?.message || 'Gửi báo cáo thất bại');
            }
        } finally {
            setSubmittingReport(false);
        }
    };

    const handleOpenBooking = () => {
        if (!dataUser?._id) {
            return promptLogin('đặt lịch hẹn xem phòng');
        }
        if (post?.roomStatus === 'rented') {
            return message.warning('Phòng này đã được cho thuê');
        }
        bookingForm.setFieldsValue({
            phone: dataUser?.phone || '',
            timeSlot: '09:00 - 11:00',
            note: '',
        });
        setBookingModalOpen(true);
    };

    const handleSubmitBooking = async () => {
        try {
            const values = await bookingForm.validateFields();
            setSubmittingBooking(true);
            const res = await requestCreateBooking({
                postId: post._id,
                visitDate: values.visitDate.toISOString(),
                timeSlot: values.timeSlot,
                phone: values.phone,
                note: values.note,
            });
            message.success(res.message);
            setBookingModalOpen(false);
        } catch (error) {
            if (!error?.errorFields) {
                message.error(error?.response?.data?.message || 'Đặt lịch thất bại');
            }
        } finally {
            setSubmittingBooking(false);
        }
    };

    const handleSubmitReview = async (values) => {
        if (!dataUser?._id) {
            return promptLogin('gửi đánh giá phòng trọ');
        }
        try {
            setSubmittingReview(true);
            const res = await requestCreateReview({
                postId: post._id,
                rating: values.rating,
                comment: values.comment,
            });
            message.success(res.message);
            reviewForm.resetFields();
            fetchReviews();
        } catch (error) {
            message.error(error?.response?.data?.message || 'Gửi đánh giá thất bại');
        } finally {
            setSubmittingReview(false);
        }
    };

    const handleSubmitReply = async (reviewId) => {
        if (!replyText.trim()) return message.warning('Vui lòng nhập phản hồi');
        try {
            setSubmittingReply(true);
            const res = await requestReplyReview({ reviewId, reply: replyText.trim() });
            message.success(res.message);
            setReplyingReviewId(null);
            setReplyText('');
            fetchReviews();
        } catch (error) {
            message.error(error?.response?.data?.message || 'Gửi phản hồi thất bại');
        } finally {
            setSubmittingReply(false);
        }
    };

    return (
        <div className={cx('wrapper')}>
            <main className={cx('container')}>
                <div className={cx('content')}>
                    <div className={cx('left')}>
                        <div className={cx('slider-container')}>
                            <div className={cx('slide-item')}>
                                <img src={selectedImg} alt="" />
                            </div>
                            <div className={cx('select-img')}>
                                {post?.images?.map((image, index) => (
                                    <img key={index} src={image} alt="" onClick={() => setSelectedImg(image)} />
                                ))}
                            </div>
                        </div>

                        <div className={cx('property-details')}>
                            <div className={cx('property-header')}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                                    {post?.typeNews === 'vip' && <span className={cx('vip-tag')}>TIN VIP NỔI BẬT</span>}
                                    {post?.roomStatus === 'rented' ? (
                                        <Tag color="red" style={{ fontWeight: 600, margin: 0 }}>
                                            Đã cho thuê
                                        </Tag>
                                    ) : (
                                        <Tag color="green" style={{ fontWeight: 600, margin: 0 }}>
                                            Còn {post?.availableRooms ?? 1} phòng trống
                                        </Tag>
                                    )}
                                </div>
                                <h1 className={cx('property-title')}> {post?.title}</h1>
                                <div className={cx('property-location')}>
                                    <span>{post?.location}</span>
                                </div>
                                <div className={cx('property-meta')}>
                                    <div className={cx('price')}>{post?.price?.toLocaleString()} VNĐ/tháng</div>
                                    <div className={cx('area')}>{post?.area} m²</div>
                                    <Tag icon={<EyeOutlined />} color="default" style={{ margin: 0 }}>
                                        {Number(post?.views || 0)} lượt xem
                                    </Tag>
                                </div>
                            </div>

                            <div className={cx('property-description')}>
                                <h2>Thông tin mô tả</h2>
                                <p dangerouslySetInnerHTML={{ __html: post?.description }} />
                            </div>

                            <div className={cx('property-features')}>
                                <h2>Nổi bật</h2>
                                <div className={cx('features-grid')}>
                                    {post?.options?.map((option, index) => (
                                        <div className={cx('feature-item')} key={index}>
                                            <span className={cx('feature-icon', 'check')}></span>
                                            <span>{option}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className={cx('map-section')}>
                            <h3 className={cx('section-title')}>Vị trí & bản đồ</h3>
                            <div className={cx('map-container')}>
                                <div className={cx('address-bar')}>
                                    <FontAwesomeIcon icon={faMapMarkerAlt} className={cx('location-icon')} />
                                    <span className={cx('address-text')}>{post?.location}</span>
                                </div>
                                <div className={cx('map-frame')}>
                                    <iframe
                                        src={`https://www.google.com/maps?q=${post?.location}&output=embed`}
                                        width="600"
                                        height="450"
                                        style={{ border: 0 }}
                                        allowFullScreen
                                        loading="lazy"
                                        referrerPolicy="no-referrer-when-downgrade"
                                        title="Property Location"
                                    />
                                </div>
                            </div>
                        </div>

                        <Card style={{ marginTop: 24, borderRadius: 12 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
                                <div>
                                    <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Đánh giá sau khi xem phòng</h3>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                                        <Rate disabled allowHalf value={reviewsData.avgRating} style={{ fontSize: 16 }} />
                                        <span style={{ fontWeight: 600 }}>{reviewsData.avgRating}/5</span>
                                        <span style={{ color: '#64748b' }}>({reviewsData.total} đánh giá)</span>
                                    </div>
                                </div>
                            </div>

                            {String(dataUser?._id) !== String(user?._id) && (
                                <Form form={reviewForm} layout="vertical" onFinish={handleSubmitReview} style={{ marginBottom: 20 }}>
                                    <div style={{ fontSize: 12, color: '#64748b', marginBottom: 8 }}>
                                        * Chỉ tài khoản đã hoàn thành lịch hẹn xem phòng mới có thể gửi đánh giá thực tế.
                                    </div>
                                    <Form.Item name="rating" label="Chấm điểm của bạn" initialValue={5} rules={[{ required: true, message: 'Vui lòng chọn số sao' }]}>
                                        <Rate />
                                    </Form.Item>
                                    <Form.Item name="comment" label="Nhận xét thực tế" rules={[{ required: true, message: 'Vui lòng nhập nhận xét' }]}>
                                        <Input.TextArea rows={2} placeholder="Chia sẻ trải nghiệm thực tế sau khi xem phòng (an ninh, chủ trọ, giá điện nước...)" />
                                    </Form.Item>
                                    <Button type="primary" htmlType="submit" loading={submittingReview}>
                                        {dataUser?._id ? 'Gửi đánh giá' : 'Đăng nhập để đánh giá'}
                                    </Button>
                                </Form>
                            )}

                            <Divider />

                            {reviewsData.reviews.length > 0 ? (
                                <Space direction="vertical" size={14} style={{ width: '100%' }}>
                                    {reviewsData.reviews.map((rev) => (
                                        <div key={rev._id} style={{ paddingBottom: 12, borderBottom: '1px solid #f1f5f9' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                                                <Avatar src={rev.userId?.avatar || userDefault} size={36} />
                                                <div>
                                                    <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
                                                        <span>{rev.userId?.fullName || 'Người thuê'}</span>
                                                        {rev.verifiedVisit && (
                                                            <Tag color="green" icon={<CheckCircleOutlined />} style={{ margin: 0 }}>
                                                                Đã hoàn thành xem phòng
                                                            </Tag>
                                                        )}
                                                    </div>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                        <Rate disabled value={rev.rating} style={{ fontSize: 12 }} />
                                                        <span style={{ fontSize: 12, color: '#94a3b8' }}>
                                                            {dayjs(rev.createdAt).format('DD/MM/YYYY')}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                            <div style={{ fontSize: 14, color: '#334155', paddingLeft: 46 }}>{rev.comment}</div>
                                            {rev.landlordReply ? (
                                                <div style={{ marginLeft: 46, marginTop: 8, padding: '8px 12px', background: '#f8fafc', borderRadius: 8, borderLeft: '3px solid #e51f40' }}>
                                                    <div style={{ fontSize: 12, fontWeight: 600, color: '#e51f40' }}>Phản hồi của Chủ trọ</div>
                                                    <div style={{ fontSize: 13, color: '#334155' }}>{rev.landlordReply}</div>
                                                </div>
                                            ) : (
                                                String(dataUser?._id) === String(user?._id) && (
                                                    <div style={{ marginLeft: 46, marginTop: 6 }}>
                                                        {replyingReviewId === rev._id ? (
                                                            <Space.Compact style={{ width: '100%', maxWidth: 460 }}>
                                                                <Input
                                                                    size="small"
                                                                    value={replyText}
                                                                    onChange={(e) => setReplyText(e.target.value)}
                                                                    placeholder="Nhập phản hồi của chủ trọ..."
                                                                />
                                                                <Button size="small" type="primary" loading={submittingReply} onClick={() => handleSubmitReply(rev._id)}>
                                                                    Gửi
                                                                </Button>
                                                                <Button size="small" onClick={() => setReplyingReviewId(null)}>
                                                                    Hủy
                                                                </Button>
                                                            </Space.Compact>
                                                        ) : (
                                                            <Button
                                                                size="small"
                                                                type="link"
                                                                style={{ padding: 0 }}
                                                                onClick={() => {
                                                                    setReplyingReviewId(rev._id);
                                                                    setReplyText('');
                                                                }}
                                                            >
                                                                Phản hồi đánh giá
                                                            </Button>
                                                        )}
                                                    </div>
                                                )
                                            )}
                                        </div>
                                    ))}
                                </Space>
                            ) : (
                                <Empty description="Chưa có đánh giá nào cho phòng trọ này" image={Empty.PRESENTED_IMAGE_SIMPLE} />
                            )}
                        </Card>

                        {similarPosts.length > 0 && (
                            <Card title="Gợi ý phòng trọ tương tự theo nhu cầu" style={{ marginTop: 24, borderRadius: 12 }}>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 14 }}>
                                    {similarPosts.map((sp) => (
                                        <Card
                                            key={sp._id}
                                            hoverable
                                            size="small"
                                            onClick={() => navigate(`/chi-tiet-tin-dang/${sp._id}`)}
                                            cover={
                                                <img
                                                    src={sp.images?.[0]}
                                                    alt={sp.title}
                                                    style={{ height: 130, objectFit: 'cover' }}
                                                />
                                            }
                                        >
                                            <div style={{ fontWeight: 600, marginBottom: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                {sp.title}
                                            </div>
                                            <div style={{ color: '#e51f40', fontWeight: 700, fontSize: 13 }}>
                                                {Number(sp.price || 0).toLocaleString('vi-VN')} đ/tháng · {sp.area} m²
                                            </div>
                                            <div style={{ fontSize: 12, color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                {sp.location}
                                            </div>
                                        </Card>
                                    ))}
                                </div>
                            </Card>
                        )}
                    </div>
                    <div className={cx('right')}>
                        <div className={cx('contact-card')}>
                            <div className={cx('user-info')}>
                                <div className={cx('avatar')}>
                                    <img src={user?.avatar || userDefault} alt="Avatar" />
                                </div>
                                <div className={cx('user-details')}>
                                    <h3 className={cx('user-name')}>{user?.username || user?.fullName}</h3>
                                    <div className={cx('user-status', { offline: user?.status === 'Đang offline' })}>
                                        <span className={cx('status-dot')}></span>
                                        <span className={cx('status-text')}>{user?.status || 'Đang hoạt động'}</span>
                                    </div>
                                    <div className={cx('user-stats')}>
                                        <span>{user?.lengthPost} tin đăng</span>
                                        <span className={cx('dot-separator')}></span>
                                        <span>Tham gia từ: {dayjs(user?.createdAt).format('DD/MM/YYYY')}</span>
                                    </div>
                                </div>
                            </div>

                            <div className={cx('contact-buttons')}>
                                {dataUser?._id ? (
                                    <a href={`tel:${user?.phone}`} className={cx('btn', 'btn-phone')}>
                                        <FontAwesomeIcon icon={faPhoneAlt} />
                                        {user?.phone || 'chưa cập nhật'}
                                    </a>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => promptLogin('xem số điện thoại và liên hệ chủ trọ')}
                                        className={cx('btn', 'btn-phone')}
                                    >
                                        <FontAwesomeIcon icon={faPhoneAlt} />
                                        {user?.phone ? `${user.phone} · Bấm xem SĐT` : 'Đăng nhập để xem SĐT'}
                                    </button>
                                )}
                                <ChatButton
                                    userId={user._id}
                                    username={user.username || user.fullName}
                                    avatar={user.avatar}
                                    status={user.status}
                                    className={cx('btn', 'btn-zalo')}
                                    icon={false}
                                />
                                <Button
                                    type="primary"
                                    icon={<CalendarOutlined />}
                                    onClick={handleOpenBooking}
                                    block
                                    size="large"
                                    style={{ marginTop: 8, background: '#1677ff', fontWeight: 600 }}
                                >
                                    Đặt lịch xem phòng
                                </Button>
                            </div>

                            <div className={cx('action-buttons')}>
                                <button
                                    onClick={
                                        userHeart.find((item) => item === dataUser._id)
                                            ? handleDeleteFavourite
                                            : handleCreateFavourite
                                    }
                                    className={cx('action-btn')}
                                >
                                    <FontAwesomeIcon 
                                        icon={faHeart} 
                                        style={{ color: userHeart.find((item) => item === dataUser._id) ? 'red' : 'inherit' }} 
                                    />
                                    {userHeart.find((item) => item === dataUser._id) ? 'Đã lưu' : 'Lưu tin'}
                                </button>
                                <button type="button" onClick={handleSharePost} className={cx('action-btn')}>
                                    <FontAwesomeIcon icon={faShareAlt} />
                                    Chia sẻ
                                </button>
                                <button type="button" onClick={handleOpenReport} className={cx('action-btn')}>
                                    <FontAwesomeIcon icon={faFlag} />
                                    Báo cáo
                                </button>
                                <button type="button" onClick={() => toggleComparePost(post)} className={cx('action-btn')}>
                                    <SwapOutlined />
                                    So sánh
                                </button>
                            </div>
                        </div>

                        <div className={cx('featured-listings')}>
                            <h3 className={cx('featured-title')}>Tin đăng nổi bật</h3>
                            {postVip.map((item, index) => (
                                <div
                                    className={cx('listing-item')}
                                    key={item._id || index}
                                    onClick={() => navigate(`/chi-tiet-tin-dang/${item._id}`)}
                                    style={{ cursor: 'pointer' }}
                                >
                                    <div className={cx('listing-image')}>
                                        <img src={item.images[0]} alt="Phòng trọ cao cấp" />
                                    </div>
                                    <div className={cx('listing-content')}>
                                        <h4 className={cx('listing-name')}>{item.title}</h4>
                                        <div className={cx('listing-price')}>
                                            {item.price.toLocaleString()} VNĐ/tháng
                                        </div>
                                        <div className={cx('listing-time')}>
                                            {dayjs(item.createdAt).format('DD/MM/YYYY')}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </main>

            <Modal
                title="Báo cáo bài đăng vi phạm"
                open={reportModalOpen}
                onCancel={() => setReportModalOpen(false)}
                onOk={handleSubmitReport}
                okText="Gửi báo cáo"
                cancelText="Hủy"
                confirmLoading={submittingReport}
            >
                <Form form={reportForm} layout="vertical">
                    <Form.Item
                        label="Lý do báo cáo"
                        name="reason"
                        rules={[{ required: true, message: 'Vui lòng chọn lý do báo cáo' }]}
                    >
                        <Select
                            placeholder="Chọn lý do vi phạm"
                            options={[
                                { value: 'Tin giả / sai sự thật', label: 'Tin giả / thông tin sai sự thật' },
                                { value: 'Giá không đúng thực tế', label: 'Giá phòng không đúng thực tế' },
                                { value: 'Lừa đảo đặt cọc', label: 'Nghi ngờ lừa đảo đặt cọc' },
                                { value: 'Đã cho thuê nhưng vẫn đăng', label: 'Phòng đã cho thuê nhưng chưa ẩn/đổi trạng thái' },
                                { value: 'Nội dung không phù hợp', label: 'Hình ảnh / nội dung không phù hợp' },
                                { value: 'Khác', label: 'Lý do khác' },
                            ]}
                        />
                    </Form.Item>
                    <Form.Item label="Mô tả chi tiết (không bắt buộc)" name="description">
                        <Input.TextArea rows={3} placeholder="Mô tả thêm để Admin dễ kiểm tra và xử lý..." />
                    </Form.Item>
                </Form>
            </Modal>

            <Modal
                title="Đặt lịch hẹn xem phòng trực tiếp"
                open={bookingModalOpen}
                onCancel={() => setBookingModalOpen(false)}
                onOk={handleSubmitBooking}
                okText="Gửi lịch hẹn"
                cancelText="Hủy"
                confirmLoading={submittingBooking}
            >
                <Form form={bookingForm} layout="vertical">
                    <Form.Item
                        label="Ngày muốn đến xem"
                        name="visitDate"
                        rules={[{ required: true, message: 'Vui lòng chọn ngày xem phòng' }]}
                    >
                        <DatePicker
                            style={{ width: '100%' }}
                            format="DD/MM/YYYY"
                            disabledDate={(cur) => cur && cur < dayjs().startOf('day')}
                        />
                    </Form.Item>
                    <Form.Item
                        label="Khung giờ"
                        name="timeSlot"
                        rules={[{ required: true, message: 'Vui lòng chọn khung giờ' }]}
                    >
                        <Select
                            options={[
                                { value: '08:00 - 10:00', label: '08:00 - 10:00 (Sáng sớm)' },
                                { value: '09:00 - 11:00', label: '09:00 - 11:00 (Buổi sáng)' },
                                { value: '14:00 - 16:00', label: '14:00 - 16:00 (Buổi chiều)' },
                                { value: '16:00 - 18:00', label: '16:00 - 18:00 (Chiều muộn)' },
                                { value: '18:00 - 20:00', label: '18:00 - 20:00 (Buổi tối)' },
                            ]}
                        />
                    </Form.Item>
                    <Form.Item
                        label="Số điện thoại liên hệ của bạn"
                        name="phone"
                        rules={[{ required: true, message: 'Vui lòng nhập số điện thoại' }]}
                    >
                        <Input placeholder="Nhập số điện thoại để chủ trọ liên hệ" />
                    </Form.Item>
                    <Form.Item label="Ghi chú thêm" name="note">
                        <Input.TextArea rows={2} placeholder="VD: Mình đi 2 người, muốn hỏi thêm chỗ để xe..." />
                    </Form.Item>
                </Form>
            </Modal>
            <CompareBar />
        </div>
    );
}

export default DetailPost;
