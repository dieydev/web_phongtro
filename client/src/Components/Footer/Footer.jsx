import { useState } from 'react';
import classNames from 'classnames/bind';
import styles from './Footer.module.scss';
import { Link } from 'react-router-dom';
import { message } from 'antd';
import {
    EnvironmentOutlined,
    PhoneOutlined,
    MailOutlined,
    ClockCircleOutlined,
    FacebookFilled,
    YoutubeFilled,
    InstagramFilled,
    SendOutlined,
    SafetyCertificateOutlined,
    CustomerServiceOutlined,
    ThunderboltOutlined,
} from '@ant-design/icons';
import logo from '../../assets/images/logo.png';

const cx = classNames.bind(styles);

function Footer() {
    const [email, setEmail] = useState('');

    const handleSubscribe = (e) => {
        e.preventDefault();
        if (!email.trim()) {
            message.warning('Vui lòng nhập email của bạn');
            return;
        }
        message.success('Đăng ký nhận thông báo phòng trọ mới thành công!');
        setEmail('');
    };

    return (
        <footer className={cx('wrapper')}>
            {/* Top Trust Badges */}
            <div className={cx('trust-strip')}>
                <div className={cx('trust-inner')}>
                    <div className={cx('trust-item')}>
                        <ThunderboltOutlined className={cx('trust-icon')} />
                        <div>
                            <h4>Tìm kiếm nhanh chóng</h4>
                            <p>Tích hợp AI gợi ý phòng trọ đúng nhu cầu</p>
                        </div>
                    </div>
                    <div className={cx('trust-item')}>
                        <SafetyCertificateOutlined className={cx('trust-icon')} />
                        <div>
                            <h4>Thông tin minh bạch</h4>
                            <p>Hình ảnh thực tế, liên hệ trực tiếp chính chủ</p>
                        </div>
                    </div>
                    <div className={cx('trust-item')}>
                        <CustomerServiceOutlined className={cx('trust-icon')} />
                        <div>
                            <h4>Hỗ trợ 24/7</h4>
                            <p>Giải đáp thắc mắc và hỗ trợ chủ trọ tận tâm</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main 4-Column Footer */}
            <div className={cx('inner')}>
                <div className={cx('col', 'brand-col')}>
                    <Link to="/" className={cx('logo-link')}>
                        <img src={logo} alt="Phòng Trọ XH" className={cx('logo')} />
                    </Link>
                    <p className={cx('brand-desc')}>
                        Nền tảng kết nối chủ trọ và người thuê uy tín, giúp tìm kiếm phòng trọ, nhà nguyên căn, căn hộ
                        nhanh chóng và an toàn.
                    </p>
                    <ul className={cx('contact-list')}>
                        <li>
                            <EnvironmentOutlined /> <span>Thủ Dầu Một, Bình Dương</span>
                        </li>
                        <li>
                            <PhoneOutlined /> <span>Hotline: 0909 123 456</span>
                        </li>
                        <li>
                            <MailOutlined /> <span>hotro@phongtroxh.vn</span>
                        </li>
                        <li>
                            <ClockCircleOutlined /> <span>08:00 - 22:00 (Thứ 2 - Chủ nhật)</span>
                        </li>
                    </ul>
                    <div className={cx('socials')}>
                        <a href="#facebook" aria-label="Facebook" onClick={(e) => e.preventDefault()}>
                            <FacebookFilled />
                        </a>
                        <a href="#youtube" aria-label="YouTube" onClick={(e) => e.preventDefault()}>
                            <YoutubeFilled />
                        </a>
                        <a href="#instagram" aria-label="Instagram" onClick={(e) => e.preventDefault()}>
                            <InstagramFilled />
                        </a>
                    </div>
                </div>

                <div className={cx('col')}>
                    <h4>Danh mục cho thuê</h4>
                    <ul className={cx('nav-list')}>
                        <li>
                            <Link to="/?category=phong-tro">Cho thuê phòng trọ</Link>
                        </li>
                        <li>
                            <Link to="/?category=nha-nguyen-can">Cho thuê nhà nguyên căn</Link>
                        </li>
                        <li>
                            <Link to="/?category=can-ho-chung-cu">Cho thuê căn hộ chung cư</Link>
                        </li>
                        <li>
                            <Link to="/?category=can-ho-mini">Cho thuê căn hộ mini</Link>
                        </li>
                        <li>
                            <Link to="/?typeNews=vip">Phòng trọ nổi bật</Link>
                        </li>
                        <li>
                            <Link to="/?typeNews=normal">Tin mới đăng hôm nay</Link>
                        </li>
                    </ul>
                </div>

                <div className={cx('col')}>
                    <h4>Hỗ trợ & Tài khoản</h4>
                    <ul className={cx('nav-list')}>
                        <li>
                            <Link to="/trang-ca-nhan">Đăng tin cho thuê</Link>
                        </li>
                        <li>
                            <Link to="/search/phòng%20trọ%20giá%20rẻ">Tìm kiếm thông minh AI</Link>
                        </li>
                        <li>
                            <Link to="/trang-ca-nhan">Quản lý tin đăng & Nạp tiền</Link>
                        </li>
                        <li>
                            <Link to="/login">Đăng nhập</Link>
                        </li>
                        <li>
                            <Link to="/register">Đăng ký thành viên</Link>
                        </li>
                        <li>
                            <Link to="/forgot-password">Khôi phục mật khẩu</Link>
                        </li>
                    </ul>
                </div>

                <div className={cx('col')}>
                    <h4>Nhận tin phòng mới</h4>
                    <p className={cx('sub-desc')}>
                        Để lại email để nhận thông báo sớm nhất khi có phòng trọ giá tốt phù hợp với bạn.
                    </p>
                    <form className={cx('subscribe-form')} onSubmit={handleSubscribe}>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="Nhập email của bạn..."
                        />
                        <button type="submit" aria-label="Đăng ký nhận tin">
                            <SendOutlined />
                        </button>
                    </form>

                    <div className={cx('payment-box')}>
                        <h5>Hỗ trợ thanh toán</h5>
                        <div className={cx('payment-badges')}>
                            <span className={cx('badge', 'vnpay')}>VNPay</span>
                            <span className={cx('badge', 'momo')}>MoMo</span>
                            <span className={cx('badge', 'bank')}>Chuyển khoản</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Bottom Copyright Bar */}
            <div className={cx('bottom')}>
                <div className={cx('bottom-inner')}>
                    <span>© {new Date().getFullYear()} Phòng Trọ XH. Nền tảng tìm kiếm & cho thuê phòng trọ.</span>
                    <div className={cx('bottom-links')}>
                        <Link to="/">Điều khoản sử dụng</Link>
                        <Link to="/">Chính sách bảo mật</Link>
                        <Link to="/">Quy định đăng tin</Link>
                    </div>
                </div>
            </div>
        </footer>
    );
}

export default Footer;
