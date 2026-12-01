import { useState } from 'react';
import classNames from 'classnames/bind';
import styles from './Header.module.scss';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import logo from '../../assets/images/logo.png';
import { Dropdown, Modal } from 'antd';
import {
    UserOutlined,
    LogoutOutlined,
    ProfileOutlined,
    SendOutlined,
    LoginOutlined,
    UserAddOutlined,
    DashboardOutlined,
    DownOutlined,
    EnvironmentOutlined,
    BookOutlined,
    KeyOutlined,
    MessageOutlined,
    HeartOutlined,
    CalendarOutlined,
} from '@ant-design/icons';

import { useStore } from '../../hooks/useStore';
import { requestLogout } from '../../config/request';
import ChatMiniList from '../../utils/ChatMiniList/ChatMiniList';
import NotificationBell from '../NotificationBell/NotificationBell';

const cx = classNames.bind(styles);

const AREA_ITEMS = [
    'Thủ Dầu Một',
    'Thuận An',
    'Dĩ An',
    'Bình Dương',
    'Thành phố Hồ Chí Minh',
];

function Header() {
    const { dataUser } = useStore();
    const navigate = useNavigate();
    const location = useLocation();
    const [guideOpen, setGuideOpen] = useState(false);

    const handleLogout = async () => {
        try {
            await requestLogout();
            setTimeout(() => {
                window.location.reload();
            }, 600);
            navigate('/');
        } catch (error) {
            console.log(error);
        }
    };

    const areaMenuItems = AREA_ITEMS.map((area) => ({
        key: area,
        icon: <EnvironmentOutlined />,
        label: area,
        onClick: () => navigate(`/search/${encodeURIComponent(area)}`),
    }));

    const accountMenuItems = dataUser._id
        ? [
              ...(dataUser?.isAdmin || dataUser?.role === 'admin'
                  ? [
                        {
                            key: 'admin',
                            icon: <DashboardOutlined />,
                            label: <Link to="/admin">Trang quản trị (Admin)</Link>,
                        },
                    ]
                  : []),
              {
                  key: 'profile',
                  icon: <ProfileOutlined />,
                  label: <Link to="/trang-ca-nhan">Trang cá nhân</Link>,
              },
              {
                  key: 'favourites',
                  icon: <HeartOutlined />,
                  label: <Link to="/trang-ca-nhan?tab=favourites">Tin đã lưu</Link>,
              },
              {
                  key: 'my-bookings',
                  icon: <CalendarOutlined />,
                  label: <Link to="/trang-ca-nhan?tab=my-bookings">Lịch xem phòng</Link>,
              },
              {
                  key: 'logout',
                  icon: <LogoutOutlined />,
                  label: 'Đăng xuất',
                  onClick: handleLogout,
              },
          ]
        : [
              {
                  key: 'login',
                  icon: <LoginOutlined />,
                  label: <Link to="/login">Đăng nhập</Link>,
              },
              {
                  key: 'register',
                  icon: <UserAddOutlined />,
                  label: <Link to="/register">Đăng ký</Link>,
              },
              {
                  key: 'forgot',
                  icon: <KeyOutlined />,
                  label: <Link to="/forgot-password">Quên mật khẩu</Link>,
              },
          ];

    return (
        <div className={cx('wrapper')}>
            <div className={cx('inner')}>
                <Link to="/" className={cx('logo-link')}>
                    <div className={cx('logo')}>
                        <img src={logo} alt="Logo PhongTroXH" />
                    </div>
                </Link>

                <nav className={cx('nav')}>
                    <Link
                        to="/"
                        className={cx('nav-item', { active: location.pathname === '/' })}
                    >
                        Trang chủ
                    </Link>

                    <Link
                        to="/search/phòng%20trọ"
                        className={cx('nav-item', { active: location.pathname.startsWith('/search') })}
                    >
                        Tìm phòng
                    </Link>

                    <Dropdown menu={{ items: areaMenuItems }} placement="bottomLeft">
                        <span className={cx('nav-item', 'nav-dropdown')}>
                            Khu vực <DownOutlined className={cx('caret')} />
                        </span>
                    </Dropdown>

                    <span className={cx('nav-item')} onClick={() => setGuideOpen(true)}>
                        Cẩm nang
                    </span>

                    {dataUser._id ? (
                        <>
                            <ChatMiniList showLabel />
                            <NotificationBell />
                        </>
                    ) : (
                        <Link to="/login" className={cx('nav-item', 'nav-msg')}>
                            Tin nhắn <MessageOutlined />
                        </Link>
                    )}

                    <Dropdown menu={{ items: accountMenuItems }} placement="bottomRight">
                        <span className={cx('nav-item', 'nav-dropdown')}>
                            {dataUser._id ? (
                                <>
                                    <UserOutlined /> {dataUser.fullName || 'Tài khoản'}
                                </>
                            ) : (
                                'Tài khoản'
                            )}{' '}
                            <DownOutlined className={cx('caret')} />
                        </span>
                    </Dropdown>
                </nav>

                <div className={cx('actions')}>
                    {!(dataUser?.isAdmin || dataUser?.role === 'admin') && (
                        <Link
                            to={
                                !dataUser._id
                                    ? '/login'
                                    : dataUser?.role === 'landlord'
                                      ? '/trang-ca-nhan?tab=posts&action=create'
                                      : '/trang-ca-nhan'
                            }
                        >
                            <button className={cx('btn-post')}>
                                <SendOutlined /> Đăng Trọ ngay
                            </button>
                        </Link>
                    )}
                </div>
            </div>

            <Modal
                title={
                    <span>
                        <BookOutlined style={{ color: '#e51f40', marginRight: 8 }} />
                        Cẩm nang thuê & đăng phòng trọ
                    </span>
                }
                open={guideOpen}
                onCancel={() => setGuideOpen(false)}
                footer={null}
                width={620}
            >
                <div className={cx('guide-content')}>
                    <h4>1. Kinh nghiệm tìm phòng trọ an toàn</h4>
                    <ul>
                        <li>Sử dụng thanh tìm kiếm AI trên trang chủ để lọc nhanh theo khu vực, giá và tiện ích.</li>
                        <li>Kiểm tra kỹ hình ảnh, diện tích, giá điện nước và nhắn tin trực tiếp với chủ trọ trước khi đặt cọc.</li>
                        <li>Lưu các phòng ưng ý bằng nút Yêu thích để dễ so sánh.</li>
                    </ul>
                    <h4>2. Hướng dẫn Chủ trọ đăng tin</h4>
                    <ul>
                        <li>Đăng ký tài khoản với vai trò <strong>Chủ trọ (Đăng tin)</strong> và nạp tiền qua VNPay hoặc MoMo.</li>
                        <li>Bấm <strong>Đăng Trọ ngay</strong> để điền thông tin, tải ảnh thực tế và chọn gói Tin Thường / Tin VIP.</li>
                        <li>Sau khi đăng, bài viết sẽ được Admin kiểm duyệt nhanh chóng trước khi hiển thị.</li>
                    </ul>
                </div>
            </Modal>
        </div>
    );
}

export default Header;
