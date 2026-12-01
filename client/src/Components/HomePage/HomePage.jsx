import classNames from 'classnames/bind';
import styles from './HomePage.module.scss';

import CardBody from '../CardBody/CardBody';
import { useState, useEffect } from 'react';
import { requestGetNewPost, requestGetPosts, requestGetSiteConfig, requestPostSuggest } from '../../config/request';
import { useStore } from '../../hooks/useStore';

import dayjs from 'dayjs';
import Slider from 'react-slick';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Select, Empty, Button, Pagination } from 'antd';
import {
    SearchOutlined,
    ReloadOutlined,
    FireOutlined,
    RobotOutlined,
    SafetyCertificateOutlined,
    ArrowRightOutlined,
} from '@ant-design/icons';

import heroBanner1 from '../../assets/images/hero-banner-1.jpg';
import heroBanner2 from '../../assets/images/hero-banner-2.jpg';
import heroBanner3 from '../../assets/images/hero-banner-3.jpg';

const cx = classNames.bind(styles);

const CATEGORY_TABS = [
    { value: '', label: 'Tất cả' },
    { value: 'phong-tro', label: 'Nhà trọ, phòng trọ' },
    { value: 'nha-nguyen-can', label: 'Nhà nguyên căn' },
    { value: 'can-ho-chung-cu', label: 'Căn hộ, chung cư' },
    { value: 'can-ho-mini', label: 'Căn hộ mini' },
];

const PRICE_OPTIONS = [
    { value: '', label: 'Mức giá' },
    { value: 'duoi-1-trieu', label: 'Dưới 1 triệu' },
    { value: 'tu-1-2-trieu', label: 'Từ 1 - 2 triệu' },
    { value: 'tu-2-3-trieu', label: 'Từ 2 - 3 triệu' },
    { value: 'tu-3-5-trieu', label: 'Từ 3 - 5 triệu' },
    { value: 'tu-5-7-trieu', label: 'Từ 5 - 7 triệu' },
    { value: 'tu-7-10-trieu', label: 'Từ 7 - 10 triệu' },
    { value: 'tu-10-15-trieu', label: 'Từ 10 - 15 triệu' },
    { value: 'tren-15-trieu', label: 'Trên 15 triệu' },
];

const AREA_OPTIONS = [
    { value: '', label: 'Diện tích' },
    { value: 'duoi-20', label: 'Dưới 20 m²' },
    { value: 'tu-20-30', label: 'Từ 20 - 30 m²' },
    { value: 'tu-30-50', label: 'Từ 30 - 50 m²' },
    { value: 'tu-50-70', label: 'Từ 50 - 70 m²' },
    { value: 'tu-70-90', label: 'Từ 70 - 90 m²' },
    { value: 'tren-90', label: 'Trên 90 m²' },
];

const TYPE_NEWS_OPTIONS = [
    { value: '', label: 'Loại tin' },
    { value: 'vip', label: 'Tin nổi bật (Đề xuất)' },
    { value: 'normal', label: 'Tin mới đăng' },
];

const HERO_SLIDES = [
    {
        image: heroBanner1,
        title: 'TÌM NHANH, KIẾM DỄ\nPHÒNG TRỌ TOÀN QUỐC',
        subtitle:
            'Trang thông tin và cho thuê phòng trọ nhanh chóng, hiệu quả với hàng nghìn tin đăng mới mỗi ngày.',
    },
    {
        image: heroBanner2,
        title: 'KHÔNG GIAN SỐNG ĐẸP\nGIÁ THUÊ HỢP LÝ',
        subtitle:
            'Tìm kiếm thông minh bằng AI giúp bạn tìm phòng trọ ưng ý theo vị trí, mức giá và tiện ích chỉ trong vài giây.',
    },
    {
        image: heroBanner3,
        title: 'MINH BẠCH THÔNG TIN\nLIÊN HỆ CHÍNH CHỦ',
        subtitle:
            'Hình ảnh thực tế rõ ràng, bản đồ vị trí trực quan và kết nối nhắn tin trực tiếp với chủ trọ.',
    },
];

const PROMO_CARDS = [
    {
        badge: 'ƯU ĐÃI CHỦ TRỌ',
        title: 'ĐĂNG TIN VIP NỔI BẬT',
        desc: 'Tiếp cận hàng nghìn khách thuê mỗi ngày, đẩy tin lên đầu trang.',
        theme: 'coral',
        icon: <FireOutlined />,
        link: '/trang-ca-nhan',
        cta: 'Đăng tin ngay',
    },
    {
        badge: 'CÔNG NGHỆ AI',
        title: 'TÌM TRỌ THÔNG MINH',
        desc: 'Chỉ cần nhập mô tả tự nhiên, AI tự động lọc phòng phù hợp nhất.',
        theme: 'warm',
        icon: <RobotOutlined />,
        link: '/search/phòng%20trọ%20giá%20rẻ',
        cta: 'Thử tìm bằng AI',
    },
    {
        badge: 'AN TOÀN & TIỆN LỢI',
        title: 'KẾT NỐI TRỰC TIẾP',
        desc: 'Nhắn tin real-time với chủ nhà, lưu tin yêu thích nhanh chóng.',
        theme: 'crimson',
        icon: <SafetyCertificateOutlined />,
        link: '/?typeNews=vip',
        cta: 'Xem phòng nổi bật',
    },
];

function HomePage() {
    const [dataPost, setDataPost] = useState([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [dynamicCategories, setDynamicCategories] = useState(CATEGORY_TABS);
    const [dynamicSlides, setDynamicSlides] = useState(HERO_SLIDES);
    const pageSize = 9;

    useEffect(() => {
        requestGetSiteConfig()
            .then((res) => {
                const cfg = res?.metadata;
                if (Array.isArray(cfg?.categories) && cfg.categories.length > 0) {
                    setDynamicCategories([
                        { value: '', label: 'Tất cả' },
                        ...cfg.categories.filter((c) => c.active !== false).map((c) => ({ value: c.key, label: c.label })),
                    ]);
                }
                if (Array.isArray(cfg?.banners) && cfg.banners.length > 0) {
                    const activeBanners = cfg.banners.filter((b) => b.active !== false);
                    if (activeBanners.length > 0) {
                        const defaultImgs = [heroBanner1, heroBanner2, heroBanner3];
                        setDynamicSlides(
                            activeBanners.map((b, idx) => ({
                                image: defaultImgs[idx % defaultImgs.length],
                                title: b.title,
                                subtitle: b.subtitle,
                            })),
                        );
                    }
                }
            })
            .catch(() => {});
    }, []);
    const [dataNewPost, setDataNewPost] = useState([]);
    const [dataPostSuggest, setDataPostSuggest] = useState([]);
    const [isSearchFocused, setIsSearchFocused] = useState(false);

    const { dataSearch, valueSearch, setValueSearch } = useStore();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();

    const category = searchParams.get('category') || '';
    const priceRange = searchParams.get('priceRange') || '';
    const areaRange = searchParams.get('areaRange') || '';
    const typeNews = searchParams.get('typeNews') || '';
    const keyword = searchParams.get('keyword') || '';

    useEffect(() => {
        document.title = 'Trang chủ - Phòng Trọ XH';
    }, []);

    const updateFilter = (key, value) => {
        const next = new URLSearchParams(searchParams);
        if (value) {
            next.set(key, value);
        } else {
            next.delete(key);
        }
        setSearchParams(next);
    };

    const handleResetFilters = () => {
        setValueSearch('');
        setSearchParams({});
    };

    const hasActiveFilters = Boolean(category || priceRange || areaRange || typeNews || keyword);

    useEffect(() => {
        const fetchData = async () => {
            const params = {
                category,
                priceRange,
                areaRange,
                typeNews: typeNews || null,
                keyword: keyword || null,
            };
            const res = await requestGetPosts(params);
            setDataPost(res.metadata || []);
            setCurrentPage(1);
        };
        fetchData();
    }, [category, priceRange, areaRange, typeNews, keyword]);

    useEffect(() => {
        const fetchData = async () => {
            const [res, resSuggest] = await Promise.all([requestGetNewPost(), requestPostSuggest()]);
            setDataNewPost(res.metadata || []);
            setDataPostSuggest(resSuggest.metadata || []);
        };
        fetchData();
    }, []);

    const handleNormalSearch = (e) => {
        e.preventDefault();
        const trimmed = (valueSearch || '').trim();
        updateFilter('keyword', trimmed);
    };

    const handleAISearch = () => {
        const trimmed = (valueSearch || '').trim();
        if (trimmed) {
            navigate(`/search/${encodeURIComponent(trimmed)}`);
        } else {
            navigate('/search/phòng%20trọ%20tầm%202%20-%203%20triệu');
        }
    };

    const handleNavigateSearch = (value) => {
        if (value) {
            navigate(`/search/${encodeURIComponent(value)}`);
        }
    };

    const heroSliderSettings = {
        dots: true,
        infinite: true,
        speed: 700,
        slidesToShow: 1,
        slidesToScroll: 1,
        autoplay: true,
        autoplaySpeed: 4500,
        fade: true,
        arrows: true,
    };

    const promoSliderSettings = {
        dots: false,
        infinite: true,
        speed: 500,
        slidesToShow: 3,
        slidesToScroll: 1,
        autoplay: true,
        autoplaySpeed: 5000,
        arrows: false,
        responsive: [
            {
                breakpoint: 992,
                settings: { slidesToShow: 2 },
            },
            {
                breakpoint: 600,
                settings: { slidesToShow: 1, dots: true },
            },
        ],
    };

    return (
        <div className={cx('page-wrapper')}>
            {/* Full-width Hero Banner Slider */}
            <section className={cx('hero-section')}>
                <Slider {...heroSliderSettings} className={cx('hero-slider')}>
                    {dynamicSlides.map((slide, index) => (
                        <div key={index} className={cx('hero-slide')}>
                            <div
                                className={cx('hero-bg')}
                                style={{ backgroundImage: `url(${slide.image})` }}
                            >
                                <div className={cx('hero-overlay')} />
                                <div className={cx('hero-content')}>
                                    <h1 className={cx('hero-title')}>{slide.title}</h1>
                                    <p className={cx('hero-subtitle')}>{slide.subtitle}</p>
                                </div>
                            </div>
                        </div>
                    ))}
                </Slider>
            </section>

            {/* Overlapping Category Tabs + Search Bar */}
            <section className={cx('search-overlay-wrapper')}>
                <div className={cx('category-tabs')}>
                    {dynamicCategories.map((tab) => (
                        <button
                            key={tab.value || 'all'}
                            type="button"
                            onClick={() => updateFilter('category', tab.value)}
                            className={cx('cat-tab', { active: category === tab.value })}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                <form className={cx('search-bar-box')} onSubmit={handleNormalSearch}>
                    <div className={cx('search-input-wrap')}>
                        <SearchOutlined className={cx('search-icon')} />
                        <input
                            type="text"
                            value={valueSearch}
                            placeholder="Nhập tên đường, khu vực hoặc mô tả tầm giá (VD: tầm 2-3 triệu)..."
                            onChange={(e) => setValueSearch(e.target.value)}
                            onFocus={() => setIsSearchFocused(true)}
                            onBlur={() => {
                                setTimeout(() => setIsSearchFocused(false), 200);
                            }}
                        />
                        {isSearchFocused && dataSearch?.length > 0 && (
                            <div className={cx('result-search')}>
                                <ul>
                                    {dataSearch.map((item, index) => (
                                        <li onClick={() => handleNavigateSearch(item.title)} key={index}>
                                            <span>
                                                <SearchOutlined /> {item.title}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>

                    <Select
                        className={cx('filter-select')}
                        size="large"
                        value={typeNews}
                        onChange={(val) => updateFilter('typeNews', val)}
                        options={TYPE_NEWS_OPTIONS}
                    />
                    <Select
                        className={cx('filter-select')}
                        size="large"
                        value={priceRange}
                        onChange={(val) => updateFilter('priceRange', val)}
                        options={PRICE_OPTIONS}
                    />
                    <Select
                        className={cx('filter-select')}
                        size="large"
                        value={areaRange}
                        onChange={(val) => updateFilter('areaRange', val)}
                        options={AREA_OPTIONS}
                    />

                    <div className={cx('search-btn-group')}>
                        <button type="submit" className={cx('btn-search')}>
                            <SearchOutlined /> Tìm kiếm
                        </button>
                        <button type="button" className={cx('btn-ai-search')} onClick={handleAISearch} title="AI gợi ý phòng phù hợp trong tầm giá">
                            <RobotOutlined /> Tìm AI
                        </button>
                    </div>
                </form>
            </section>

            {/* 3 Promo Banner Cards Slider */}
            <section className={cx('promo-section')}>
                <Slider {...promoSliderSettings} className={cx('promo-slider')}>
                    {PROMO_CARDS.map((card, idx) => (
                        <div key={idx} className={cx('promo-slide-item')}>
                            <Link to={card.link} className={cx('promo-card', card.theme)}>
                                <div className={cx('promo-left')}>
                                    <span className={cx('promo-badge')}>{card.badge}</span>
                                    <h3 className={cx('promo-title')}>{card.title}</h3>
                                    <p className={cx('promo-desc')}>{card.desc}</p>
                                    <span className={cx('promo-cta')}>
                                        {card.cta} <ArrowRightOutlined />
                                    </span>
                                </div>
                                <div className={cx('promo-icon-box')}>{card.icon}</div>
                            </Link>
                        </div>
                    ))}
                </Slider>
            </section>

            {/* Main Content */}
            <div className={cx('main-content')}>
                <section className={cx('listing-section')}>
                    <div className={cx('section-header')}>
                        <div className={cx('section-title-group')}>
                            <h2 className={cx('section-title')}>Phòng trọ nổi bật</h2>
                            <span className={cx('count-badge')}>Có {dataPost.length} tin đang cho thuê</span>
                        </div>

                        <div className={cx('section-actions')}>
                            <button
                                type="button"
                                onClick={() => updateFilter('typeNews', '')}
                                className={cx('tab-btn', { active: typeNews === '' })}
                            >
                                Tất cả
                            </button>
                            <button
                                type="button"
                                onClick={() => updateFilter('typeNews', 'vip')}
                                className={cx('tab-btn', { active: typeNews === 'vip' })}
                            >
                                Đề xuất
                            </button>
                            <button
                                type="button"
                                onClick={() => updateFilter('typeNews', 'normal')}
                                className={cx('tab-btn', { active: typeNews === 'normal' })}
                            >
                                Mới đăng
                            </button>
                            {hasActiveFilters && (
                                <button type="button" onClick={handleResetFilters} className={cx('reset-btn')}>
                                    <ReloadOutlined /> Đặt lại
                                </button>
                            )}
                        </div>
                    </div>

                    {dataPost.length > 0 ? (
                        <>
                            <div className={cx('grid-posts')}>
                                {dataPost
                                    .slice((currentPage - 1) * pageSize, currentPage * pageSize)
                                    .map((post) => (
                                        <CardBody key={post._id} post={post} />
                                    ))}
                            </div>
                            {dataPost.length > pageSize && (
                                <div style={{ display: 'flex', justifyContent: 'center', marginTop: 28 }}>
                                    <Pagination
                                        current={currentPage}
                                        pageSize={pageSize}
                                        total={dataPost.length}
                                        onChange={(page) => {
                                            setCurrentPage(page);
                                            window.scrollTo({ top: 380, behavior: 'smooth' });
                                        }}
                                        showSizeChanger={false}
                                    />
                                </div>
                            )}
                        </>
                    ) : (
                        <div className={cx('empty-state')}>
                            <Empty description="Không tìm thấy phòng trọ phù hợp với bộ lọc hiện tại">
                                {hasActiveFilters && (
                                    <Button type="primary" danger onClick={handleResetFilters}>
                                        Xóa bộ lọc
                                    </Button>
                                )}
                            </Empty>
                        </div>
                    )}
                </section>

                {(dataNewPost.length > 0 || dataPostSuggest.length > 0) && (
                    <section className={cx('secondary-grid')}>
                        {dataNewPost.length > 0 && (
                            <div className={cx('secondary-box')}>
                                <h3>Tin mới đăng</h3>
                                <div className={cx('new-posts')}>
                                    {dataNewPost.map((item) => (
                                        <Link to={`/chi-tiet-tin-dang/${item._id}`} key={item._id}>
                                            <div className={cx('post-item')}>
                                                <div className={cx('post-image')}>
                                                    <img src={item.images?.[0]} alt={item.title} />
                                                </div>
                                                <div className={cx('post-info')}>
                                                    <h4 className={cx('post-title')}>{item.title}</h4>
                                                    <div className={cx('post-meta')}>
                                                        <span className={cx('post-price')}>
                                                            {item.price.toLocaleString('vi-VN')} VNĐ
                                                        </span>
                                                        <span className={cx('post-time')}>
                                                            {dayjs(item.createdAt).format('DD/MM/YYYY')}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        )}

                        {dataPostSuggest.length > 0 && (
                            <div className={cx('secondary-box')}>
                                <h3>Gần bạn</h3>
                                <div className={cx('new-posts')}>
                                    {dataPostSuggest.map((item) => (
                                        <Link to={`/chi-tiet-tin-dang/${item._id}`} key={item._id}>
                                            <div className={cx('post-item')}>
                                                <div className={cx('post-image')}>
                                                    <img src={item.images?.[0]} alt={item.title} />
                                                </div>
                                                <div className={cx('post-info')}>
                                                    <h4 className={cx('post-title')}>{item.title}</h4>
                                                    <div className={cx('post-meta')}>
                                                        <span className={cx('post-price')}>
                                                            {item.price.toLocaleString('vi-VN')} VNĐ
                                                        </span>
                                                        <span className={cx('post-time')}>
                                                            {dayjs(item.createdAt).format('DD/MM/YYYY')}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        )}
                    </section>
                )}
            </div>
        </div>
    );
}

export default HomePage;
