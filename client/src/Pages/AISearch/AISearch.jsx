import classNames from 'classnames/bind';
import styles from './AISearch.module.scss';
import { useEffect, useState } from 'react';
import Header from '../../Components/Header/Header';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { requestAddSearch, requestAISearch } from '../../config/request';
import { Spin, Input, Button, Tag } from 'antd';
import { SearchOutlined, RobotOutlined } from '@ant-design/icons';

import { DollarOutlined, HomeOutlined, EnvironmentOutlined } from '@ant-design/icons';

import imgDefault from '../../assets/images/img_default.svg';

const cx = classNames.bind(styles);

function AISearch() {
    const [loading, setLoading] = useState(true);
    const { value } = useParams();
    const navigate = useNavigate();
    const [queryInput, setQueryInput] = useState(value || '');
    const [dataSearch, setDataSearch] = useState([]);

    useEffect(() => {
        setQueryInput(value || '');
    }, [value]);

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            document.title = `Tìm kiếm cho "${value}"`;
            try {
                const res = await requestAISearch(value);
                setDataSearch(res);
                document.title = `Tìm thấy ${res.length} kết quả cho "${value}"`;
                const data = {
                    title: value,
                };
                await requestAddSearch(data);
            } catch (error) {
                console.error('Error fetching data:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [value]);

    const handleOpenTab = async (id) => {
        window.open(`/chi-tiet-tin-dang/${id}`);
    };

    const handleAISubmit = (e) => {
        e.preventDefault();
        if (queryInput.trim()) {
            navigate(`/search/${encodeURIComponent(queryInput.trim())}`);
        }
    };

    return (
        <div>
            <header>
                <Header />
            </header>

            <main className={cx('main')}>
                <div style={{ background: '#fff', padding: 20, borderRadius: 12, marginBottom: 24, boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                        <RobotOutlined style={{ fontSize: 20, color: '#e51f40' }} />
                        <span style={{ fontWeight: 700, fontSize: 16 }}>Tìm kiếm phòng trọ thông minh bằng AI</span>
                        <Tag color="red">Gợi ý thông minh theo tầm giá</Tag>
                    </div>
                    <form onSubmit={handleAISubmit} style={{ display: 'flex', gap: 10 }}>
                        <Input
                            size="large"
                            value={queryInput}
                            onChange={(e) => setQueryInput(e.target.value)}
                            placeholder="VD: Tìm phòng trọ tầm 2 - 3 triệu gần ĐH Thủ Dầu Một có máy lạnh..."
                        />
                        <Button type="primary" danger size="large" htmlType="submit" icon={<SearchOutlined />}>
                            Tìm AI
                        </Button>
                    </form>
                </div>
                {loading ? (
                    <div className={cx('loading-container')}>
                        <div className={cx('spin-icon')}>
                            <SearchOutlined className={cx('search-icon')} />
                            <Spin size="large" />
                        </div>
                        <p className={cx('loading-text')}>Đang tìm kiếm kết quả phù hợp cho "{value}"</p>
                        <p className={cx('loading-subtext')}>Vui lòng đợi trong giây lát...</p>
                    </div>
                ) : (
                    <div className={cx('new-posts')}>
                        {dataSearch.map((item) => (
                            <div onClick={() => handleOpenTab(item._id)} className={cx('list-item')}>
                                <div className={cx('parent')}>
                                    <div className={cx('div1')}>
                                        <img src={item.images[0] || imgDefault} alt="" />
                                    </div>
                                    <div className={cx('div2')}>
                                        <img src={item.images[1] || imgDefault} alt="" />
                                    </div>
                                    <div className={cx('div3')}>
                                        <img src={item.images[2] || imgDefault} alt="" />
                                    </div>
                                    <div className={cx('div4')}>
                                        <img src={item.images[3] || imgDefault} alt="" />
                                    </div>
                                </div>
                                <div className={cx('room-info')}>
                                    <h2 className={cx('room-title')}>
                                        <HomeOutlined className={cx('icon')} />
                                        {item.title}
                                    </h2>
                                    <div className={cx('room-meta')}>
                                        <span className={cx('price')}>
                                            <DollarOutlined className={cx('icon')} />
                                            {item.price.toLocaleString()} VNĐ/tháng
                                        </span>
                                        <span className={cx('area')}>
                                            <HomeOutlined className={cx('icon')} />
                                            {item.area} m²
                                        </span>
                                        <span className={cx('location')}>
                                            <EnvironmentOutlined className={cx('icon')} />
                                            {item.location}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}

export default AISearch;
