import classNames from 'classnames/bind';
import styles from './CardBody.module.scss';

import { EnvironmentOutlined, ExpandOutlined, PhoneOutlined, CameraOutlined, SwapOutlined } from '@ant-design/icons';

import imgDefault from '../../assets/images/img_default.svg';
import userDefault from '../../assets/images/user-default.svg';

import { Link } from 'react-router-dom';
import dayjs from 'dayjs';
import { useStore } from '../../hooks/useStore';

const cx = classNames.bind(styles);

const maskPhone = (phone) => {
    if (!phone) return '';
    return phone.length > 6 ? `${phone.slice(0, 4)}***${phone.slice(-2)}` : `${phone.slice(0, 3)}***`;
};

function CardBody({ post }) {
    const { dataUser, comparePosts, toggleComparePost } = useStore();
    const coverImage = post.images?.[0] || imgDefault;
    const imageCount = post.images?.length || 0;
    const displayPhone = dataUser?._id ? post.phone : maskPhone(post.phone);
    const isCompared = comparePosts?.some((item) => item._id === post._id);

    return (
        <article className={cx('card')}>
            <Link to={`/chi-tiet-tin-dang/${post._id}`} className={cx('card-link')}>
                <div className={cx('card-image')}>
                    <img src={coverImage} alt={post.title} />
                    {post.typeNews === 'vip' && <span className={cx('vip-badge')}>Nổi bật</span>}
                    {post.roomStatus === 'rented' && (
                        <span
                            style={{
                                position: 'absolute',
                                top: 10,
                                right: 10,
                                background: 'rgba(15, 23, 42, 0.82)',
                                color: '#fff',
                                padding: '3px 9px',
                                borderRadius: 999,
                                fontSize: 11,
                                fontWeight: 700,
                            }}
                        >
                            Đã cho thuê
                        </span>
                    )}
                    {imageCount > 0 && (
                        <span className={cx('image-count')}>
                            <CameraOutlined /> {imageCount}
                        </span>
                    )}
                </div>

                <div className={cx('card-body')}>
                    <h3 className={cx('room-title')}>{post.title}</h3>

                    <div className={cx('room-highlights')}>
                        <span className={cx('price')}>{post.price?.toLocaleString('vi-VN')} VNĐ/tháng</span>
                        <span className={cx('area')}>
                            <ExpandOutlined /> {post.area} m²
                        </span>
                    </div>

                    <p className={cx('location')}>
                        <EnvironmentOutlined className={cx('icon')} />
                        <span>{post.location}</span>
                    </p>
                </div>
            </Link>

            <div className={cx('card-footer')}>
                <div className={cx('user-info')}>
                    <img src={post.user?.avatar || userDefault} alt={post.user?.fullName || 'Người đăng'} />
                    <div className={cx('user-meta')}>
                        <span className={cx('user-name')}>{post.user?.fullName || 'Chủ trọ'}</span>
                        <span className={cx('post-date')}>{dayjs(post.createdAt).format('DD/MM/YYYY')}</span>
                    </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {displayPhone && (
                        <span className={cx('phone-badge')}>
                            <PhoneOutlined /> {displayPhone}
                        </span>
                    )}
                    <button
                        type="button"
                        onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            toggleComparePost(post);
                        }}
                        style={{
                            border: isCompared ? '1px solid #e51f40' : '1px solid #cbd5e1',
                            background: isCompared ? '#fff1f2' : '#fff',
                            color: isCompared ? '#e51f40' : '#475569',
                            borderRadius: 6,
                            padding: '3px 7px',
                            fontSize: 11,
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                        }}
                        title="Thêm vào danh sách so sánh phòng"
                    >
                        <SwapOutlined /> {isCompared ? 'Đã chọn' : 'So sánh'}
                    </button>
                </div>
            </div>
        </article>
    );
}

export default CardBody;
