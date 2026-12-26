import React, { useEffect, useState } from 'react';
import { WEDDING_DATA } from '../data/weddingData';
import { FadeInSection } from './FadeInSection';

interface Countdown {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
  isToday: boolean;
}

function getCountdown(targetIso: string): Countdown {
  const target = new Date(targetIso).getTime();
  const now = Date.now();
  const diff = target - now;

  if (diff <= 0) {
    const passedDays = Math.floor(Math.abs(diff) / (1000 * 60 * 60 * 24));
    return {
      days: passedDays,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isPast: passedDays > 0,
      isToday: passedDays === 0,
    };
  }

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);

  return { days, hours, minutes, seconds, isPast: false, isToday: false };
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

// May 2027: May 1 is Saturday (index 6), 31 days total
function buildMay2027Cells(): (number | null)[] {
  const firstDayOfWeek = new Date(2027, 4, 1).getDay(); // 6 (Saturday)
  const totalDays = 31;
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDayOfWeek; i++) {
    cells.push(null);
  }
  for (let d = 1; d <= totalDays; d++) {
    cells.push(d);
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return cells;
}

const MAY_2027_CELLS = buildMay2027Cells();

export const CalendarSection: React.FC = () => {
  const { date, couple } = WEDDING_DATA;
  const [countdown, setCountdown] = useState<Countdown>(() =>
    getCountdown(date.iso)
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdown(getCountdown(date.iso));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [date.iso]);

  const pad = (n: number) => String(n).padStart(2, '0');

  return (
    <FadeInSection className="section calendar-section" id="calendar">
      <div className="section-header">
        <span className="section-eng">WEDDING DAY</span>
        <h2 className="calendar-date-heading">{date.formattedDot}</h2>
        <p className="calendar-time-sub">
          {date.weekdayKo} {date.timeKo}
        </p>
      </div>

      <div className="calendar-card">
        <div className="calendar-month-label">MAY 2027</div>

        <div className="calendar-grid calendar-weekdays">
          {WEEKDAYS.map((day, idx) => (
            <div
              key={day}
              className={`calendar-weekday ${idx === 0 ? 'is-sun' : ''}`}
            >
              {day}
            </div>
          ))}
        </div>

        <div className="calendar-grid calendar-days">
          {MAY_2027_CELLS.map((day, idx) => {
            const isSunday = idx % 7 === 0;
            const isWeddingDay = day === date.day;
            return (
              <div
                key={idx}
                className={`calendar-cell ${isSunday ? 'is-sun' : ''} ${
                  isWeddingDay ? 'is-wedding-day' : ''
                }`}
              >
                {day !== null && (
                  <>
                    <span className="calendar-day-num">{day}</span>
                    {isWeddingDay && (
                      <span className="calendar-day-time">1:30 PM</span>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="dday-box">
        <div className="dday-counters">
          <div className="dday-unit">
            <span className="dday-num">{countdown.days}</span>
            <span className="dday-label">DAYS</span>
          </div>
          <span className="dday-colon">:</span>
          <div className="dday-unit">
            <span className="dday-num">{pad(countdown.hours)}</span>
            <span className="dday-label">HOUR</span>
          </div>
          <span className="dday-colon">:</span>
          <div className="dday-unit">
            <span className="dday-num">{pad(countdown.minutes)}</span>
            <span className="dday-label">MIN</span>
          </div>
          <span className="dday-colon">:</span>
          <div className="dday-unit">
            <span className="dday-num">{pad(countdown.seconds)}</span>
            <span className="dday-label">SEC</span>
          </div>
        </div>

        <p className="dday-caption">
          {countdown.isToday ? (
            <>
              <strong>
                {couple.groom.givenName} ♥ {couple.bride.givenName}
              </strong>
              의 결혼식이 바로 오늘입니다.
            </>
          ) : countdown.isPast ? (
            <>
              {couple.groom.givenName} ♥ {couple.bride.givenName}의 결혼식으로부터{' '}
              <strong>{countdown.days}일</strong>이 지났습니다.
            </>
          ) : (
            <>
              {couple.groom.givenName} ♥ {couple.bride.givenName}의 결혼식이{' '}
              <strong>{countdown.days}일</strong> 남았습니다.
            </>
          )}
        </p>
      </div>
    </FadeInSection>
  );
};
