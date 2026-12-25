import { useEffect, useState } from 'react';
import { MODES } from '../data/modes';
import { getDailyFactIndex } from '../lib/engine';
import { DAILY_FACTS } from '../data/knowledge';
import type { InstallPromptEvent, ModeId } from '../types';
import { Icon } from './Icon';
import { ModalShell } from './ModalShell';

interface InstallModalProps {
  open: boolean;
  mode: ModeId;
  installPrompt: InstallPromptEvent | null;
  isStandalone: boolean;
  onClose: () => void;
  onInstall: () => Promise<void>;
  onOpenWidget: () => void;
}

type InstallTab = 'app' | 'widget';

export function InstallModal({ open, mode, installPrompt, isStandalone, onClose, onInstall, onOpenWidget }: InstallModalProps) {
  const [tab, setTab] = useState<InstallTab>('app');
  const [installing, setInstalling] = useState(false);
  const fact = DAILY_FACTS[getDailyFactIndex()];
  const config = MODES[mode];

  useEffect(() => {
    if (open) setTab('app');
  }, [open]);

  const install = async () => {
    setInstalling(true);
    try {
      await onInstall();
    } finally {
      setInstalling(false);
    }
  };

  return (
    <ModalShell open={open} onClose={onClose} className="install-modal" ariaLabel="安装星芽到桌面">
      <div className="install-header">
        <span className="modal-kicker">
          <Icon name="install" size={15} />
          带回桌面
        </span>
        <h2>让小芽住进你的桌面</h2>
        <p>不占后台、不改系统设置，像普通 APP 一样随开随用，关闭后不影响电脑或手机的其他功能。</p>
      </div>

      <div className="install-tabs" role="tablist" aria-label="安装方式">
        <button type="button" role="tab" aria-selected={tab === 'app'} className={tab === 'app' ? 'is-active' : ''} onClick={() => setTab('app')}>
          <Icon name="monitor" size={18} />
          桌面 APP
          <span>独立窗口</span>
        </button>
        <button type="button" role="tab" aria-selected={tab === 'widget'} className={tab === 'widget' ? 'is-active' : ''} onClick={() => setTab('widget')}>
          <Icon name="widget" size={18} />
          桌面组件
          <span>一键开聊</span>
        </button>
      </div>

      {tab === 'app' ? (
        <div className="install-content app-install-content">
          <div className="install-showcase app-showcase">
            <div className="install-window-mock">
              <div className="window-topbar">
                <span className="window-dots">
                  <i />
                  <i />
                  <i />
                </span>
                <span className="window-title">星芽 · 小芽语音陪伴</span>
                <span className="window-badge">PWA</span>
              </div>
              <div className="window-body">
                <img src="./images/mascot.png" alt="" aria-hidden="true" />
                <div>
                  <span className="window-hello">嗨，我是小芽</span>
                  <strong>今天想聊点什么？</strong>
                  <div className="window-mode-dots">
                    <i className="dot-explore" />
                    <i className="dot-english" />
                    <i className="dot-homework" />
                    <i className="dot-buddy" />
                  </div>
                </div>
              </div>
            </div>
            <div className="install-benefits">
              <span>
                <Icon name="check" size={14} />
                独立窗口，不挤占浏览器标签
              </span>
              <span>
                <Icon name="check" size={14} />
                离线也能打开，知识库随身带
              </span>
              <span>
                <Icon name="check" size={14} />
                图标直达，四种模式随时切换
              </span>
              <span>
                <Icon name="check" size={14} />
                无需应用商店，无广告、无捆绑
              </span>
            </div>
          </div>

          <div className="install-side">
            {isStandalone ? (
              <div className="installed-state">
                <span>
                  <Icon name="check" size={20} />
                </span>
                <div>
                  <strong>星芽已经以独立应用运行</strong>
                  <p>你正在使用已安装的桌面版，可以在桌面或开始菜单中找到星芽图标。</p>
                </div>
              </div>
            ) : installPrompt ? (
              <button type="button" className="install-primary-button" onClick={install} disabled={installing}>
                <Icon name="install" size={20} />
                {installing ? '正在唤起安装…' : '立即安装星芽'}
                <Icon name="arrowRight" size={18} />
              </button>
            ) : (
              <div className="install-browser-hint">
                <span className="hint-icon">
                  <Icon name="info" size={18} />
                </span>
                <p>当前浏览器没有弹出自动安装按钮，可以按下面的方法手动添加，步骤一样很简单。</p>
              </div>
            )}

            <div className="install-steps">
              <div className="install-step-card">
                <span className="install-device-icon phone">
                  <Icon name="phone" size={18} />
                </span>
                <div>
                  <strong>iPhone / iPad</strong>
                  <p>用 Safari 打开 → 点底部“分享” → 选择“添加到主屏幕” → 点“添加”。</p>
                </div>
              </div>
              <div className="install-step-card">
                <span className="install-device-icon android">
                  <Icon name="grid" size={18} />
                </span>
                <div>
                  <strong>Android 手机 / 平板</strong>
                  <p>用 Chrome 打开 → 右上角菜单“⋮” → 选择“安装应用”或“添加到主屏幕”。</p>
                </div>
              </div>
              <div className="install-step-card">
                <span className="install-device-icon desktop">
                  <Icon name="monitor" size={18} />
                </span>
                <div>
                  <strong>Windows / macOS 电脑</strong>
                  <p>用 Chrome 或 Edge 打开 → 点击地址栏右侧的安装图标，或菜单中的“安装星芽”。</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="install-content widget-install-content">
          <div className="install-showcase widget-showcase">
            <div className="widget-preview-shell">
              <div className="widget-preview-glow" aria-hidden="true" />
              <div className={`widget-preview-card mode-${mode}`}>
                <div className="widget-preview-top">
                  <span className="widget-brand">
                    <img src="./images/mascot.png" alt="" />
                    星芽 · 小芽
                  </span>
                  <span className="widget-mode-chip">{config.shortName}</span>
                </div>
                <span className="widget-preview-kicker">
                  <Icon name="sparkles" size={12} />
                  今日一问
                </span>
                <strong className="widget-preview-title">{fact.title}</strong>
                <p>{fact.question}</p>
                <div className="widget-preview-bottom">
                  <span>点一下，直接问小芽</span>
                  <button type="button" onClick={onOpenWidget} aria-label="打开桌面组件版">
                    <Icon name="mic" size={21} />
                  </button>
                </div>
              </div>
            </div>
            <p className="widget-preview-caption">桌面组件版实机预览 · 小窗显示，不遮挡其他应用</p>
          </div>

          <div className="install-side">
            <button type="button" className="install-primary-button widget-primary" onClick={onOpenWidget}>
              <Icon name="widget" size={20} />
              打开桌面组件版
              <Icon name="arrowUpRight" size={18} />
            </button>

            <div className="install-steps">
              <div className="install-step-card">
                <span className="install-device-icon windows">
                  <Icon name="widget" size={18} />
                </span>
                <div>
                  <strong>Windows 11 小组件面板</strong>
                  <p>将星芽安装为应用后，在系统“小组件”面板中添加“星芽 · 今日一问”。实际可用性取决于系统版本。</p>
                </div>
              </div>
              <div className="install-step-card">
                <span className="install-device-icon phone">
                  <Icon name="phone" size={18} />
                </span>
                <div>
                  <strong>手机桌面快捷入口</strong>
                  <p>安装星芽后，长按应用图标（Android）或使用“快捷指令”（iPhone），把“探索 / 英语 / 作业 / 伙伴”直接放到桌面。</p>
                </div>
              </div>
              <div className="install-step-card">
                <span className="install-device-icon desktop">
                  <Icon name="monitor" size={18} />
                </span>
                <div>
                  <strong>电脑小窗 / 桌面快捷方式</strong>
                  <p>点击“打开桌面组件版”会弹出独立小窗；也可以在浏览器中把该页面固定为标签页或创建桌面快捷方式。</p>
                </div>
              </div>
            </div>
            <p className="install-footnote">
              <Icon name="shield" size={14} />
              组件版只在点击话筒时使用麦克风；不使用摄像头、通讯录或位置，不占用后台。
            </p>
          </div>
        </div>
      )}
    </ModalShell>
  );
}
