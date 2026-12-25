import { useEffect, useState } from 'react';
import { MODES, MODE_ORDER } from '../data/modes';
import type { Profile } from '../types';
import { Icon } from './Icon';
import { BrandMark } from './Sidebar';

interface OnboardingModalProps {
  open: boolean;
  initialProfile: Profile;
  onComplete: (profile: Profile) => void;
  onSkip: () => void;
}

const modeIcons = { explore: 'telescope', english: 'chat', homework: 'pencil', buddy: 'smile' };
const grades = [1, 2, 3, 4, 5, 6];

export function OnboardingModal({ open, initialProfile, onComplete, onSkip }: OnboardingModalProps) {
  const [name, setName] = useState(initialProfile.name);
  const [grade, setGrade] = useState(initialProfile.grade || 3);

  useEffect(() => {
    if (open) {
      setName(initialProfile.name);
      setGrade(initialProfile.grade || 3);
    }
  }, [open, initialProfile]);

  if (!open) return null;

  const complete = () => onComplete({ name: name.trim().slice(0, 12), grade });

  return (
    <div className="onboarding-backdrop">
      <section className="onboarding-card" role="dialog" aria-modal="true" aria-label="欢迎来到星芽">
        <div className="onboarding-visual">
          <div className="onboarding-brand">
            <BrandMark />
          </div>
          <span className="onboarding-orbit orbit-one" aria-hidden="true" />
          <span className="onboarding-orbit orbit-two" aria-hidden="true" />
          <span className="onboarding-spark spark-one" aria-hidden="true">
            <Icon name="sparkles" size={24} />
          </span>
          <span className="onboarding-spark spark-two" aria-hidden="true">
            <Icon name="star" size={19} />
          </span>
          <img className="onboarding-mascot" src="./images/mascot.png" alt="小芽：戴星星耳机的小芽精灵" draggable={false} />
          <div className="onboarding-speech-bubble">
            <span>嗨，我是小芽！</span>
            <strong>今天想从哪一种陪伴开始？</strong>
          </div>
          <div className="onboarding-visual-footer">
            <div className="onboarding-avatar-row" aria-hidden="true">
              <span>探</span>
              <span>英</span>
              <span>学</span>
              <span>玩</span>
            </div>
            <p>会听、会讲、会陪伴的成长小伙伴</p>
          </div>
        </div>

        <div className="onboarding-form">
          <div className="onboarding-step-pill">
            <span>1</span>
            先认识一下你
          </div>
          <h2>怎么称呼你呀？</h2>
          <p className="onboarding-lead">告诉小芽一个昵称就好，不需要真实姓名。之后每一种模式都会用更亲切的方式陪你。</p>

          <label className="field-label" htmlFor="onboarding-name">
            我的昵称
          </label>
          <div className="onboarding-input-wrap">
            <Icon name="smile" size={19} />
            <input
              id="onboarding-name"
              value={name}
              onChange={(event) => setName(event.target.value.slice(0, 12))}
              placeholder="比如：小宇、豆豆、Mia"
              maxLength={12}
              autoComplete="off"
              onKeyDown={(event) => event.key === 'Enter' && complete()}
            />
            <span>{name.length}/12</span>
          </div>

          <span className="field-label">我读几年级</span>
          <div className="grade-picker" role="group" aria-label="选择年级">
            {grades.map((item) => (
              <button key={item} type="button" className={grade === item ? 'is-selected' : ''} onClick={() => setGrade(item)} aria-pressed={grade === item}>
                {item}
                <small>年级</small>
              </button>
            ))}
          </div>

          <div className="onboarding-modes-preview">
            {MODE_ORDER.map((modeId) => (
              <div key={modeId} className={`onboarding-mode-chip mode-${modeId}`}>
                <span>
                  <Icon name={modeIcons[modeId]} size={15} />
                </span>
                {MODES[modeId].shortName}
              </div>
            ))}
          </div>

          <button type="button" className="onboarding-primary-button" onClick={complete}>
            出发，认识小芽
            <Icon name="arrowRight" size={19} />
          </button>
          <button type="button" className="onboarding-skip-button" onClick={onSkip}>
            先随便看看，不设置昵称
          </button>
          <p className="onboarding-privacy-note">
            <Icon name="shield" size={13} />
            无广告、无陌生人社交；设置只保存在这台设备上
          </p>
        </div>
      </section>
    </div>
  );
}
