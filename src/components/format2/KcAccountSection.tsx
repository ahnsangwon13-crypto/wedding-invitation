import React, { useRef, useState } from 'react';
import { Copy } from 'lucide-react';
import { AccountInfo, WEDDING_DATA } from '../../data/weddingData';
import { FadeInSection } from '../FadeInSection';

interface KcAccountSectionProps {
  onShowToast: (msg: string) => void;
}

export const KcAccountSection: React.FC<KcAccountSectionProps> = ({
  onShowToast,
}) => {
  const { accounts } = WEDDING_DATA;
  const [activeTab, setActiveTab] = useState<'groom' | 'bride'>('groom');
  const touchStartX = useRef<number | null>(null);

  const copyAccount = async (item: AccountInfo) => {
    const text = `${item.bank} ${item.number} (${item.name})`;
    try {
      await navigator.clipboard.writeText(item.number);
      onShowToast(`${item.name}님의 계좌번호가 복사되었습니다.`);
    } catch {
      onShowToast(text);
    }
  };

  const groups = [
    { key: 'groom' as const, label: '신랑측', list: accounts.groom.list },
    { key: 'bride' as const, label: '신부측', list: accounts.bride.list },
  ];

  const activeGroup = groups.find((g) => g.key === activeTab) ?? groups[0];

  return (
    <FadeInSection className="section kc-account-section" id="account">
      <div className="section-header">
        <span className="section-eng">ACCOUNT</span>
        <h2 className="section-title">마음 전하실 곳</h2>
      </div>

      <p className="account-desc">
        {accounts.description.split('\n').map((line, i) => (
          <React.Fragment key={i}>
            {line}
            {i < accounts.description.split('\n').length - 1 && <br />}
          </React.Fragment>
        ))}
      </p>

      {/* Authentic kcVXiy7cf1 account.type: "swipe" tab + swipeable panel */}
      <div className="kc-account-tabs" role="tablist">
        {groups.map((group) => (
          <button
            key={group.key}
            type="button"
            role="tab"
            aria-selected={activeTab === group.key}
            className={`kc-account-tab ${
              activeTab === group.key ? 'is-active' : ''
            }`}
            onClick={() => setActiveTab(group.key)}
          >
            {group.label}
          </button>
        ))}
      </div>

      <div
        className="kc-account-swipe-stage"
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null) return;
          const delta = e.changedTouches[0].clientX - touchStartX.current;
          if (delta < -35) setActiveTab('bride');
          if (delta > 35) setActiveTab('groom');
          touchStartX.current = null;
        }}
      >
        <div className="kc-account-card" role="tabpanel">
          {activeGroup.list.map((acc) => (
            <div key={acc.number} className="kc-account-row">
              <div className="kc-account-meta">
                <div className="kc-account-top">
                  <span className="kc-account-role">{acc.role}</span>
                  <strong className="kc-account-name">{acc.name}</strong>
                </div>
                <div className="kc-account-bank-line">
                  <span className="kc-account-bank">{acc.bank}</span>
                  <span className="kc-account-number">{acc.number}</span>
                </div>
              </div>
              <button
                type="button"
                className="kc-account-copy-btn"
                onClick={() => copyAccount(acc)}
              >
                <Copy size={12} />
                <span>복사</span>
              </button>
            </div>
          ))}
        </div>

        <div className="kc-account-dots" aria-hidden="true">
          <span className={activeTab === 'groom' ? 'is-active' : ''} />
          <span className={activeTab === 'bride' ? 'is-active' : ''} />
        </div>
      </div>
    </FadeInSection>
  );
};
