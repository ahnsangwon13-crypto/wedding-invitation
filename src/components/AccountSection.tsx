import React, { useState } from 'react';
import { ChevronDown, Copy } from 'lucide-react';
import { AccountInfo, WEDDING_DATA } from '../data/weddingData';
import { FadeInSection } from './FadeInSection';

interface AccountSectionProps {
  onShowToast: (msg: string) => void;
}

export const AccountSection: React.FC<AccountSectionProps> = ({
  onShowToast,
}) => {
  const { accounts } = WEDDING_DATA;
  const [openGroups, setOpenGroups] = useState<{
    groom: boolean;
    bride: boolean;
  }>({
    groom: false,
    bride: false,
  });

  const toggleGroup = (key: 'groom' | 'bride') => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const copyAccount = async (item: AccountInfo) => {
    const text = `${item.bank} ${item.number} (${item.name})`;
    try {
      await navigator.clipboard.writeText(item.number);
      onShowToast(`${item.name}님의 계좌번호가 복사되었습니다.`);
    } catch {
      onShowToast(text);
    }
  };

  return (
    <FadeInSection className="section account-section" id="account">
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

      <div className="accordion-stack">
        {/* Groom Side */}
        <div className={`accordion-card ${openGroups.groom ? 'is-open' : ''}`}>
          <button
            type="button"
            className="accordion-trigger"
            onClick={() => toggleGroup('groom')}
            aria-expanded={openGroups.groom}
          >
            <span>{accounts.groom.groupTitle}</span>
            <ChevronDown size={16} className="accordion-chevron" />
          </button>

          {openGroups.groom && (
            <div className="accordion-body">
              {accounts.groom.list.map((acc) => (
                <div key={acc.number} className="account-row">
                  <div className="account-meta">
                    <div className="account-bank-line">
                      <span className="account-bank">{acc.bank}</span>
                      <span className="account-number">{acc.number}</span>
                    </div>
                    <p className="account-holder">
                      {acc.role} <strong>{acc.name}</strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    className="copy-pill-btn"
                    onClick={() => copyAccount(acc)}
                  >
                    <Copy size={12} />
                    <span>복사</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bride Side */}
        <div className={`accordion-card ${openGroups.bride ? 'is-open' : ''}`}>
          <button
            type="button"
            className="accordion-trigger"
            onClick={() => toggleGroup('bride')}
            aria-expanded={openGroups.bride}
          >
            <span>{accounts.bride.groupTitle}</span>
            <ChevronDown size={16} className="accordion-chevron" />
          </button>

          {openGroups.bride && (
            <div className="accordion-body">
              {accounts.bride.list.map((acc) => (
                <div key={acc.number} className="account-row">
                  <div className="account-meta">
                    <div className="account-bank-line">
                      <span className="account-bank">{acc.bank}</span>
                      <span className="account-number">{acc.number}</span>
                    </div>
                    <p className="account-holder">
                      {acc.role} <strong>{acc.name}</strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    className="copy-pill-btn"
                    onClick={() => copyAccount(acc)}
                  >
                    <Copy size={12} />
                    <span>복사</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </FadeInSection>
  );
};
