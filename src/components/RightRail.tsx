import { DAILY_FACTS } from '../data/knowledge';
import { MODES } from '../data/modes';
import { getDailyFactIndex } from '../lib/engine';
import type { CompanionStats, ModeId } from '../types';
import { Icon } from './Icon';

interface RightRailProps {
  mode: ModeId;
  stats: CompanionStats;
  dailyGoal: number;
  onPrompt: (text: string) => void;
  onOpenSettings: () => void;
}

const badgeDefinitions: Record<string, { label: string; icon: string; tone: string }> = {
  'first-chat': { label: '第一次聊天', icon: 'chat', tone: 'mint' },
  'voice-star': { label: '勇敢开麦', icon: 'mic', tone: 'coral' },
  'four-modes': { label: '四模式全能', icon: 'grid', tone: 'sky' },
  'star-collector': { label: '星星收藏家', icon: 'star', tone: 'gold' },
  'three-day-streak': { label: '三日坚持', icon: 'flame', tone: 'violet' },
};

export function RightRail({ mode, stats, dailyGoal, onPrompt, onOpenSettings }: RightRailProps) {
  const config = MODES[mode];
  const fact = DAILY_FACTS[getDailyFactIndex()];
  const chatTarget = Math.max(3, Math.ceil(dailyGoal / 5));
  const tasks = [
    { label: '完成今天第一次对话', done: stats.dailyChats >= 1 },
    { label: '体验 2 种不同的模式', done: stats.modesUsedToday.length >= 2 },
    { label: `今天聊满 ${chatTarget} 轮`, done: stats.dailyChats >= chatTarget },
  ];
  const doneCount = tasks.filter((task) => task.done).length;
  const progress = Math.round((doneCount / tasks.length) * 100);
  const earnedBadges = Object.keys(badgeDefinitions).filter((badge) => stats.badges.includes(badge));
  const nextBadge = Object.keys(badgeDefinitions).find((badge) => !stats.badges.includes(badge));
  const streakDots = Array.from({ length: 7 }, (_, index) => index < Math.min(7, stats.streak));

  return (
    <aside className="right-rail" aria-label="探索锦囊">
      <section className="rail-card daily-fact-card">
        <div className="rail-card-heading">
          <span className="rail-heading-icon fact-icon">
            <Icon name="bulb" size={17} />
          </span>
          <div>
            <span className="rail-eyebrow">今日冷知识</span>
            <h3>{fact.title}</h3>
          </div>
          <span className="fact-tag">{fact.tag}</span>
        </div>
        <p>{fact.text}</p>
        <button type="button" className="fact-question-button" onClick={() => onPrompt(fact.question)}>
          <span>{fact.question}</span>
          <Icon name="arrowUpRight" size={16} />
        </button>
      </section>

      <section className="rail-card topics-card">
        <div className="rail-card-heading simple">
          <span className="rail-heading-icon topics-icon">
            <Icon name="sparkles" size={17} />
          </span>
          <div>
            <span className="rail-eyebrow">不知道聊什么？</span>
            <h3>今天聊什么</h3>
          </div>
          <span className="topics-mode-dot" aria-hidden="true" />
        </div>
        <div className="topic-list">
          {config.suggestions.map((suggestion, index) => (
            <button key={suggestion.text} type="button" className="topic-item" onClick={() => onPrompt(suggestion.text)}>
              <span className={`topic-icon topic-icon-${index + 1}`}>
                <Icon name={suggestion.icon || 'sparkles'} size={18} />
              </span>
              <span className="topic-copy">
                <small>{suggestion.label}</small>
                <strong>{suggestion.text}</strong>
              </span>
              <Icon name="arrowRight" size={15} className="topic-arrow" />
            </button>
          ))}
        </div>
      </section>

      <section className="rail-card quest-card">
        <div className="quest-top">
          <div>
            <span className="rail-eyebrow">每天进步一点点</span>
            <h3>今日小任务</h3>
          </div>
          <div className="quest-progress-ring" style={{ '--quest-progress': `${progress * 3.6}deg` } as React.CSSProperties}>
            <span>{doneCount}/3</span>
          </div>
        </div>
        <div className="quest-list">
          {tasks.map((task) => (
            <div key={task.label} className={`quest-item ${task.done ? 'is-done' : ''}`}>
              <span className="quest-check">
                {task.done && <Icon name="check" size={13} strokeWidth={2.8} />}
              </span>
              <span>{task.label}</span>
            </div>
          ))}
        </div>
        <div className="quest-reward-row">
          <span>
            <Icon name="star" size={14} />
            每聊一轮 +2 星
          </span>
          <div className="streak-dots" aria-label={`已连续陪伴 ${stats.streak} 天`}>
            {streakDots.map((filled, index) => (
              <i key={index} className={filled ? 'is-filled' : ''} />
            ))}
          </div>
        </div>
        <div className="badges-row">
          <div className="badges-list">
            {earnedBadges.slice(-4).map((badge) => {
              const definition = badgeDefinitions[badge];
              return (
                <span key={badge} className={`badge-chip tone-${definition.tone}`} title={definition.label}>
                  <Icon name={definition.icon} size={15} />
                  <span>{definition.label}</span>
                </span>
              );
            })}
            {earnedBadges.length === 0 && (
              <span className="badge-empty">
                <Icon name="trophy" size={15} />
                第一枚徽章等你点亮
              </span>
            )}
          </div>
          <button type="button" className="quest-more-button" onClick={onOpenSettings} title="查看成长设置">
            <Icon name="settings" size={15} />
          </button>
        </div>
        {nextBadge && earnedBadges.length > 0 && (
          <p className="next-badge-hint">下一枚：{badgeDefinitions[nextBadge].label}</p>
        )}
      </section>
    </aside>
  );
}
