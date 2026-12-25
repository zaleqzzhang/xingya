import { MODE_ORDER, MODES } from '../data/modes';
import type { CompanionStats, ModeId } from '../types';
import { Icon } from './Icon';

interface SidebarProps {
  mode: ModeId;
  stats: CompanionStats;
  onModeChange: (mode: ModeId) => void;
  onOpenInstall: () => void;
  onOpenSettings: () => void;
}

const modeIcons: Record<ModeId, string> = {
  explore: 'telescope',
  english: 'chat',
  homework: 'pencil',
  buddy: 'smile',
};

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`brand-mark ${compact ? 'is-compact' : ''}`}>
      <span className="brand-symbol" aria-hidden="true">
        <svg viewBox="0 0 44 44" role="img">
          <rect width="44" height="44" rx="14" fill="#C9F16B" />
          <path d="M22 27V15" stroke="#173C33" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M22 18c-1-5-5-7-10-6 1 5 4.5 7 10 6Z" fill="#173C33" />
          <path d="M22 16c1.2-4.6 4.8-6.6 9.5-5.8-.8 4.6-4.2 6.8-9.5 5.8Z" fill="#FF8A6D" />
          <circle cx="22" cy="31" r="6.5" fill="#FFF8E7" stroke="#173C33" strokeWidth="2.6" />
          <circle cx="19.7" cy="30.5" r="1.15" fill="#173C33" />
          <circle cx="24.3" cy="30.5" r="1.15" fill="#173C33" />
          <path d="M19.8 33.2c1.3 1.2 3.1 1.2 4.4 0" stroke="#173C33" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </span>
      {!compact && (
        <span className="brand-copy">
          <strong>星芽</strong>
          <small>小芽语音陪伴</small>
        </span>
      )}
    </div>
  );
}

export function Sidebar({ mode, stats, onModeChange, onOpenInstall, onOpenSettings }: SidebarProps) {
  const starProgress = Math.min(100, (stats.stars % 20 || (stats.stars > 0 ? 20 : 0)) * 5);
  return (
    <aside className="sidebar" aria-label="主导航">
      <div className="sidebar-glow sidebar-glow-one" aria-hidden="true" />
      <div className="sidebar-glow sidebar-glow-two" aria-hidden="true" />
      <BrandMark />

      <div className="sidebar-section-label">
        <span>选择陪伴模式</span>
        <span className="sidebar-label-hint">4 种</span>
      </div>
      <nav className="mode-nav">
        {MODE_ORDER.map((modeId) => {
          const config = MODES[modeId];
          const active = modeId === mode;
          return (
            <button
              key={modeId}
              type="button"
              className={`mode-nav-item mode-${modeId} ${active ? 'is-active' : ''}`}
              onClick={() => onModeChange(modeId)}
              aria-current={active ? 'page' : undefined}
            >
              <span className="mode-nav-icon">
                <Icon name={modeIcons[modeId]} size={21} strokeWidth={2.1} />
              </span>
              <span className="mode-nav-copy">
                <strong>{config.name}</strong>
                <small>{config.roleName}</small>
              </span>
              {active && <span className="mode-nav-active-dot" aria-hidden="true" />}
            </button>
          );
        })}
      </nav>

      <div className="sidebar-spacer" />

      <div className="sidebar-star-card">
        <div className="star-card-top">
          <span className="star-card-icon">
            <Icon name="star" size={18} />
          </span>
          <div>
            <span className="star-card-label">我的星星</span>
            <strong className="star-card-value">{stats.stars}</strong>
          </div>
          <span className="streak-pill">
            <Icon name="flame" size={13} />
            连续 {stats.streak} 天
          </span>
        </div>
        <div className="star-card-progress" aria-hidden="true">
          <span style={{ width: `${starProgress}%` }} />
        </div>
        <p>再收集 {20 - (stats.stars % 20 || (stats.stars > 0 ? 20 : 0))} 颗，点亮新徽章</p>
      </div>

      <div className="sidebar-bottom-actions">
        <button type="button" className="sidebar-install-button" onClick={onOpenInstall}>
          <span className="sidebar-install-icon">
            <Icon name="install" size={19} />
          </span>
          <span>
            <strong>安装到桌面</strong>
            <small>像 APP 一样打开</small>
          </span>
          <Icon name="arrowUpRight" size={16} />
        </button>
        <button type="button" className="sidebar-settings-button" onClick={onOpenSettings}>
          <Icon name="shield" size={17} />
          <span>家长中心</span>
          <Icon name="settings" size={16} />
        </button>
      </div>
    </aside>
  );
}

interface MobileNavProps {
  mode: ModeId;
  onModeChange: (mode: ModeId) => void;
  onOpenSettings: () => void;
}

export function MobileNav({ mode, onModeChange, onOpenSettings }: MobileNavProps) {
  return (
    <nav className="mobile-nav" aria-label="模式切换">
      {MODE_ORDER.map((modeId) => {
        const active = mode === modeId;
        return (
          <button
            key={modeId}
            type="button"
            className={`mobile-nav-item mode-${modeId} ${active ? 'is-active' : ''}`}
            onClick={() => onModeChange(modeId)}
            aria-current={active ? 'page' : undefined}
          >
            <span className="mobile-nav-icon">
              <Icon name={modeIcons[modeId]} size={20} />
            </span>
            <span>{MODES[modeId].shortName}</span>
          </button>
        );
      })}
      <button type="button" className="mobile-nav-item mobile-nav-settings" onClick={onOpenSettings}>
        <span className="mobile-nav-icon">
          <Icon name="settings" size={20} />
        </span>
        <span>家长</span>
      </button>
    </nav>
  );
}
