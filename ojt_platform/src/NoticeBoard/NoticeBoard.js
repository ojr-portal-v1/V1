import React, { useEffect, useRef, useState } from 'react';
import './NoticeBoard.css';
import { PLACEMENT_NOTICES, JOB_NOTICES } from './noticeData';

export default function NoticeBoard() {
    const [activeTab, setActiveTab] = useState('placement');
    const [selectedNoticeId, setSelectedNoticeId] = useState(null);
    const [isPaused, setIsPaused] = useState(false);
    const viewportRef = useRef(null);

    const currentNotices = activeTab === 'placement' ? PLACEMENT_NOTICES : JOB_NOTICES;
    // 3 copies rakhi hain taaki kam notices hone par bhi continuous loop kabhi na ruke
    const repeatedNotices = [...currentNotices, ...currentNotices, ...currentNotices];

    // Tab change hone par scroll top se reset karein
    useEffect(() => {
        if (viewportRef.current) {
            viewportRef.current.scrollTop = 0;
        }
    }, [activeTab]);

    // Continuous endless auto-scroll + manual scroll support
    useEffect(() => {
        const viewport = viewportRef.current;
        if (!viewport || isPaused) return undefined;

        let animationFrameId;
        let lastTime = performance.now();
        let exactScrollTop = viewport.scrollTop;
        const speedPxPerSec = 35;

        const step = (now) => {
            const delta = (now - lastTime) / 1000;
            lastTime = now;

            if (Math.abs(viewport.scrollTop - exactScrollTop) > 2) {
                exactScrollTop = viewport.scrollTop;
            }

            exactScrollTop += speedPxPerSec * delta;

            const singleSetHeight = viewport.scrollHeight / 3;
            if (singleSetHeight > 0 && exactScrollTop >= singleSetHeight) {
                exactScrollTop -= singleSetHeight;
            }

            viewport.scrollTop = exactScrollTop;
            animationFrameId = requestAnimationFrame(step);
        };

        animationFrameId = requestAnimationFrame(step);
        return () => cancelAnimationFrame(animationFrameId);
    }, [isPaused, activeTab]);

    return (
        <aside className="hero-notice-box" aria-label="Placement and Job Notices">
            <div className="notice-tabs" role="tablist">
                <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'placement'}
                    className={`notice-tab${activeTab === 'placement' ? ' is-active' : ''}`}
                    onClick={() => setActiveTab('placement')}
                >
                    Placement Notice
                </button>
                <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'job'}
                    className={`notice-tab${activeTab === 'job' ? ' is-active' : ''}`}
                    onClick={() => setActiveTab('job')}
                >
                    Job Notice
                </button>
            </div>

            <div
                className="notice-viewport"
                ref={viewportRef}
                onMouseEnter={() => setIsPaused(true)}
                onMouseLeave={() => setIsPaused(false)}
                onTouchStart={() => setIsPaused(true)}
                onTouchEnd={() => setIsPaused(false)}
            >
                <ul className="notice-marquee-list">
                    {repeatedNotices.map((notice, idx) => (
                        <li
                            key={`${notice.id}-${idx}`}
                            className={`notice-item${selectedNoticeId === notice.id ? ' is-selected' : ''}`}
                            onClick={() => setSelectedNoticeId(notice.id)}
                        >
                            <div className="notice-meta">
                                <span className="notice-date">{notice.date}</span>
                                {notice.tag && <span className="notice-badge">{notice.tag}</span>}
                            </div>
                            <a href={notice.link} className="notice-title">
                                {notice.title}
                            </a>
                        </li>
                    ))}
                </ul>
            </div>
        </aside>
    );
}