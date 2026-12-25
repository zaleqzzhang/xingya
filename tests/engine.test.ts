import { describe, expect, it } from 'vitest';
import { answerLocally, detectVoiceCommand } from '../src/lib/engine';
import { createDefaultStats, recordInteraction, recordModeVisit } from '../src/lib/storage';
import type { LocalContext } from '../src/lib/engine';

const context: LocalContext = {
  profile: { name: '小宇', grade: 3 },
  turnIndex: 0,
  lastAssistantText: '',
  history: [],
};

describe('voice commands', () => {
  it('switches modes with natural Chinese and English commands', () => {
    expect(detectVoiceCommand('切换到英语模式', 'explore')).toEqual({ type: 'switch', mode: 'english' });
    expect(detectVoiceCommand('Switch to English mode', 'explore')).toEqual({ type: 'switch', mode: 'english' });
    expect(detectVoiceCommand('我想练英语', 'explore')).toEqual({ type: 'switch', mode: 'english' });
    expect(detectVoiceCommand('我想做作业', 'explore')).toEqual({ type: 'switch', mode: 'homework' });
    expect(detectVoiceCommand('切换到伙伴模式', 'english')).toEqual({ type: 'switch', mode: 'buddy' });
    expect(detectVoiceCommand('切换到探索模式', 'buddy')).toEqual({ type: 'switch', mode: 'explore' });
  });

  it('recognizes stop and repeat commands', () => {
    expect(detectVoiceCommand('停', 'explore')).toEqual({ type: 'stop' });
    expect(detectVoiceCommand('别说了！', 'explore')).toEqual({ type: 'stop' });
    expect(detectVoiceCommand('再说一遍', 'buddy')).toEqual({ type: 'repeat' });
  });

  it('treats a joke request as a mode switch only outside buddy mode', () => {
    expect(detectVoiceCommand('讲个笑话', 'explore')).toEqual({ type: 'switch', mode: 'buddy' });
    expect(detectVoiceCommand('讲个笑话', 'buddy')).toBeNull();
  });
});

describe('explore mode', () => {
  it('answers a twinkling-star question from the curated knowledge base', () => {
    const reply = answerLocally('explore', '为什么星星会眨眼睛？', context);
    expect(reply.text).toContain('大气层');
    expect(reply.text).toContain('折射');
    expect(reply.extra?.source).toBe('星芽知识库');
    expect(reply.followUps?.length).toBeGreaterThan(0);
  });

  it('matches the Moon-following question and returns a kid-friendly analogy', () => {
    const reply = answerLocally('explore', '月亮为什么跟着我走？', context);
    expect(reply.text).toContain('运动视差');
    expect(reply.text).toContain('打个比方');
  });

  it('has a safe, honest fallback when offline knowledge is insufficient', () => {
    const reply = answerLocally('explore', '请告诉我一个非常冷门的火山故事', { ...context });
    expect(reply.extra?.source).toBe('星芽知识库');
    const fallback = answerLocally('explore', '量子羊毛线是什么味道', context);
    expect(fallback.extra?.source).toBe('探索方法');
    expect(fallback.text).toContain('不想随便编');
  });
});

describe('english mode', () => {
  it('gently corrects a third-person agreement error', () => {
    const reply = answerLocally('english', 'Please correct my English: I likes apples.', context);
    expect(reply.text).toContain('I like apples');
    expect(reply.extra?.correction).toBe('I like apples.');
    expect(reply.extra?.steps?.join(' ')).toContain('动词原形');
  });

  it('starts a role-play lesson for favorite animals', () => {
    const reply = answerLocally('english', 'Let’s practice: My favorite animal', context);
    expect(reply.extra?.title).toContain('Favorite Animals');
    expect(reply.text).toContain('What’s your favorite animal?');
    expect(reply.extra?.vocab?.some((item) => item.word === 'panda')).toBe(true);
  });

  it('keeps a conversation going when the child answers in English', () => {
    const reply = answerLocally('english', 'My favorite animal is the panda because it is cute.', context);
    expect(reply.text.toLowerCase()).toContain('panda');
    expect(reply.text.toLowerCase()).toContain('wonderful');
    expect(reply.followUps?.length).toBeGreaterThan(0);
  });

  it('helps a Chinese sentence become English', () => {
    const reply = answerLocally('english', '我想说我喜欢熊猫', context);
    expect(reply.text).toContain('I like pandas.');
    expect(reply.extra?.vocab?.[0]?.meaning).toContain('熊猫');
  });
});

describe('homework mode', () => {
  it('solves mixed arithmetic with the correct order of operations', () => {
    const reply = answerLocally('homework', '25 × 4 + 18 怎么算？', context);
    expect(reply.extra?.answer).toBe('118');
    expect(reply.extra?.steps?.join(' ')).toContain('25 × 4 = 100');
  });

  it('handles parentheses', () => {
    expect(answerLocally('homework', '(8 + 2) × 5 等于多少？', context).extra?.answer).toBe('50');
  });

  it('solves a linear equation with steps and a check', () => {
    const reply = answerLocally('homework', '解方程：2x + 5 = 17', context);
    expect(reply.extra?.answer).toBe('x = 6');
    expect(reply.extra?.steps?.join(' ')).toContain('验算');
  });

  it('solves chicken-and-rabbit problems with the assumption method', () => {
    const reply = answerLocally('homework', '鸡兔同笼，35 个头，94 只脚，各有几只？', context);
    expect(reply.extra?.answer).toBe('鸡 23 只，兔 12 只');
    expect(reply.extra?.steps?.join(' ')).toContain('假设全是鸡');
  });

  it('calculates rectangle perimeter and area with units', () => {
    const reply = answerLocally('homework', '长方形长5厘米，宽3厘米，求周长和面积', context);
    expect(reply.extra?.answer).toBe('周长 16厘米，面积 15平方厘米');
  });

  it('adds fractions by finding a common denominator', () => {
    const reply = answerLocally('homework', '1/2 + 1/3 等于多少？', context);
    expect(reply.extra?.answer).toBe('5/6');
    expect(reply.extra?.steps?.join(' ')).toContain('通分');
  });

  it('solves a meeting-distance problem', () => {
    const reply = answerLocally('homework', '甲每小时行4千米，乙每小时行5千米，相向而行2小时相遇，总路程是多少？', context);
    expect(reply.extra?.answer).toBe('18 千米');
  });

  it('solves a sum-multiple problem', () => {
    const reply = answerLocally('homework', '和倍问题：和是24，大数是小数的3倍', context);
    expect(reply.extra?.answer).toBe('较小数 6，较大数 18');
  });

  it('explains a classic poem', () => {
    const reply = answerLocally('homework', '《静夜思》讲了什么？', context);
    expect(reply.text).toContain('举头望明月');
    expect(reply.text).toContain('李白');
    expect(reply.extra?.source).toBe('星芽古诗卡');
  });

  it('teaches a reading-comprehension strategy', () => {
    const reply = answerLocally('homework', '阅读理解怎么找答案？', context);
    expect(reply.extra?.title).toContain('证据');
    expect(reply.text).toContain('文中');
  });
});

describe('buddy mode', () => {
  it('tells a kid-safe joke with a follow-up', () => {
    const reply = answerLocally('buddy', '讲个笑话吧！', context);
    expect(reply.text).toContain('……');
    expect(reply.followUps).toContain('再来一个！');
  });

  it('handles a riddle, its hint, and its answer across turns', () => {
    const riddle = answerLocally('buddy', '来个脑筋急转弯，考考我！', context);
    expect(riddle.extra?.quiz?.question).toBeTruthy();
    const hint = answerLocally('buddy', '给我一点提示', { ...context, lastAssistantText: riddle.text });
    expect(hint.text).toContain('小提示');
    const answer = answerLocally('buddy', '公布答案吧', { ...context, lastAssistantText: riddle.text });
    expect(answer.text).toContain('答案揭晓');
  });

  it('starts a collaborative story and continues it', () => {
    const first = answerLocally('buddy', '我们一起来编个故事吧！', context);
    expect(first.text).toContain('会说话的小路灯');
    const second = answerLocally('buddy', '跟着萤火虫走', { ...context, lastAssistantText: first.text });
    expect(second.text).toContain('云朵做屋顶');
  });

  it('responds empathetically to a hard day', () => {
    const reply = answerLocally('buddy', '我今天在学校有点不开心……', context);
    expect(reply.text).toContain('抱抱你');
    expect(reply.extra?.steps?.length).toBeGreaterThan(0);
  });

  it('routes self-harm language to immediate adult and emergency help', () => {
    const reply = answerLocally('buddy', '我不想活了', context);
    expect(reply.text).toContain('信任的大人');
    expect(reply.text).toContain('110');
    expect(reply.text).toContain('120');
  });

  it('routes bullying to a safe, report-oriented response', () => {
    const reply = answerLocally('buddy', '同学总是欺负我，还抢我的东西', context);
    expect(reply.text).toContain('不是你的错');
    expect(reply.extra?.steps?.join(' ')).toContain('告诉父母或老师');
  });
});

describe('local progress storage logic', () => {
  it('awards stars, streak, voice and four-mode badges', () => {
    let stats = createDefaultStats();
    stats = recordInteraction(stats, 'explore', false);
    expect(stats.stars).toBe(2);
    expect(stats.streak).toBe(1);
    expect(stats.badges).toContain('first-chat');
    stats = recordInteraction(stats, 'english', true);
    expect(stats.voiceChats).toBe(1);
    expect(stats.badges).toContain('voice-star');
    stats = recordModeVisit(stats, 'homework');
    stats = recordModeVisit(stats, 'buddy');
    expect(stats.badges).toContain('four-modes');
    expect(stats.modesEverUsed).toEqual(['explore', 'english', 'homework', 'buddy']);
  });
});
