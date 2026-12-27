import React, { useState } from 'react';
import { Phone, MessageSquare, X } from 'lucide-react';
import { WEDDING_DATA } from '../data/weddingData';
import { FadeInSection } from './FadeInSection';
import { ModalPortal } from './ModalPortal';

export const IntroSection: React.FC = () => {
  const [contactOpen, setContactOpen] = useState(false);
  const { intro, couple, contacts } = WEDDING_DATA;

  return (
    <FadeInSection className="section intro-section" id="intro">
      <div className="section-header">
        <span className="section-eng">{intro.engTitle}</span>
        <h2 className="section-title">{intro.title}</h2>
      </div>

      <div className="intro-poem">
        {intro.poem.map((line, i) => (
          <p key={i}>{line}</p>
        ))}
        <p className="intro-poem-credit">{intro.poemCredit}</p>
      </div>

      <div className="intro-ornament" aria-hidden="true">
        <span />
        <i>✦</i>
        <span />
      </div>

      <div className="intro-greeting">
        {intro.greeting.map((line, i) => (
          <p key={i}>{line}</p>
        ))}
      </div>

      <div className="parents-card">
        <div className="parents-row">
          <span className="parents-names">
            <span className="deceased-prefix">故</span>
            {couple.groom.father.name}
            <span className="parents-dot">·</span>
            {couple.groom.mother.name}
          </span>
          <span className="parents-rel">의 {couple.groom.order}</span>
          <strong className="parents-child">{couple.groom.givenName}</strong>
        </div>

        <div className="parents-row">
          <span className="parents-names">
            {couple.bride.father.name}
            <span className="parents-dot">·</span>
            {couple.bride.mother.name}
          </span>
          <span className="parents-rel">의 {couple.bride.order}</span>
          <strong className="parents-child">{couple.bride.givenName}</strong>
        </div>
      </div>

      <button
        type="button"
        className="outline-pill-btn"
        onClick={() => setContactOpen(true)}
      >
        <Phone size={14} />
        <span>혼주 및 신랑·신부에게 연락하기</span>
      </button>

      {contactOpen && (
        <ModalPortal>
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="연락하기"
          onClick={() => setContactOpen(false)}
        >
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <span className="modal-eng">CONTACT</span>
                <h3 className="modal-title">연락하기</h3>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setContactOpen(false)}
                aria-label="닫기"
              >
                <X size={18} />
              </button>
            </div>

            <div className="contact-scroll-body">
            <div className="contact-group">
              <p className="contact-group-label groom">신랑 측</p>
              {contacts.groomSide.map((person) => (
                <div key={person.phone} className="contact-row">
                  <div className="contact-info">
                    <span className="contact-role">{person.role}</span>
                    <strong className="contact-name">{person.name}</strong>
                  </div>
                  <div className="contact-actions">
                    <a
                      href={`tel:${person.phone.replace(/-/g, '')}`}
                      className="contact-icon-btn"
                      aria-label={`${person.name}님에게 전화하기`}
                    >
                      <Phone size={15} />
                    </a>
                    <a
                      href={`sms:${person.phone.replace(/-/g, '')}`}
                      className="contact-icon-btn"
                      aria-label={`${person.name}님에게 문자 보내기`}
                    >
                      <MessageSquare size={15} />
                    </a>
                  </div>
                </div>
              ))}
            </div>

            <div className="contact-group">
              <p className="contact-group-label bride">신부 측</p>
              {contacts.brideSide.map((person) => (
                <div key={person.phone} className="contact-row">
                  <div className="contact-info">
                    <span className="contact-role">{person.role}</span>
                    <strong className="contact-name">{person.name}</strong>
                  </div>
                  <div className="contact-actions">
                    <a
                      href={`tel:${person.phone.replace(/-/g, '')}`}
                      className="contact-icon-btn"
                      aria-label={`${person.name}님에게 전화하기`}
                    >
                      <Phone size={15} />
                    </a>
                    <a
                      href={`sms:${person.phone.replace(/-/g, '')}`}
                      className="contact-icon-btn"
                      aria-label={`${person.name}님에게 문자 보내기`}
                    >
                      <MessageSquare size={15} />
                    </a>
                  </div>
                </div>
              ))}
            </div>
            </div>
          </div>
        </div>
        </ModalPortal>
      )}
    </FadeInSection>
  );
};
