import { Icon } from './Icon';

interface HeaderProps {
  profileName: string;
  isOnline: boolean;
  isStandalone: boolean;
  onOpenInstall: () => void;
  onOpenWidget: () => void;
  onOpenSettings: () => void;
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 6) return '夜深了';
  if (hour < 11) return '早上好';
  if (hour < 14) return '中午好';
  if (hour < 18) return '下午好';
  return '晚上好';
}

export function Header({ profileName, isOnline, isStandalone, onOpenInstall, onOpenWidget, onOpenSettings }: HeaderProps) {
  const displayName = profileName.trim() || '小小探索家';
  return (
    <header className="topbar">
      <div className="topbar-greeting">
        <span className="topbar-kicker">
          {getGreeting()}，{displayName}
          <span className="topbar-wave" aria-hidden="true">👋</span>
        </span>
        <h1>今天，想和小芽聊点什么？</h1>
      </div>
      <div className="topbar-actions">
        <span className={`online-pill ${isOnline ? 'is-online' : 'is-offline'}`}>
          <span className="online-dot" />
          {isOnline ? '小芽在线' : '离线也能聊'}
        </span>
        <button type="button" className="topbar-action-button hide-on-small" onClick={onOpenWidget} title="打开桌面组件版">
          <Icon name="widget" size={17} />
          <span>桌面组件</span>
        </button>
        {!isStandalone && (
          <button type="button" className="topbar-action-button hide-on-small" onClick={onOpenInstall} title="安装星芽应用">
            <Icon name="install" size={17} />
            <span>安装应用</span>
          </button>
        )}
        <button type="button" className="profile-avatar" onClick={onOpenSettings} aria-label="打开家长中心">
          <span>{displayName.slice(0, 1)}</span>
          <i aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
