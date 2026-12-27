import React, { useState } from 'react';
import { Car } from 'lucide-react';
import { WEDDING_DATA } from '../../data/weddingData';
import { FadeInSection } from '../FadeInSection';

export const KcNoticeSection: React.FC = () => {
  const { notices } = WEDDING_DATA;
  const [activeId, setActiveId] = useState(notices.items[0].id);

  const activeItem =
    notices.items.find((item) => item.id === activeId) ?? notices.items[0];

  return (
    <FadeInSection className="section kc-notice-section" id="notice">
      <div className="section-header">
        <span className="section-eng">{notices.engTitle}</span>
        <h2 className="section-title">{notices.title}</h2>
      </div>

      {notices.items.length > 1 && (
        <div className="kc-notice-tabs" role="tablist">
          {notices.items.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={item.id === activeId}
              className={`kc-notice-tab ${item.id === activeId ? 'is-active' : ''}`}
              onClick={() => setActiveId(item.id)}
            >
              <Car size={13} />
              <span>{item.tabLabel}</span>
            </button>
          ))}
        </div>
      )}

      <div className="kc-notice-card" role="tabpanel">
        <h3 className="kc-notice-card-title">{activeItem.title}</h3>
        <div className="kc-notice-card-body">
          {activeItem.lines.map((line, idx) => (
            <p key={idx}>{line}</p>
          ))}
        </div>
        {activeItem.highlight && (
          <p className="kc-notice-highlight">{activeItem.highlight}</p>
        )}
      </div>
    </FadeInSection>
  );
};
