import {
  CHINESE_TO_ENGLISH,
  DICTIONARY,
  ENGLISH_TOPICS,
  EXPLORE_ENTRIES,
  HOMEWORK_CONCEPTS,
  JOKES,
  POEMS,
  RIDDLES,
  type EnglishTopic,
  type ExploreEntry,
  type HomeworkConcept,
  type Joke,
  type Riddle,
} from '../data/knowledge';
import { MODES } from '../data/modes';
import type {
  AISettings,
  EngineReply,
  Message,
  ModeId,
  Profile,
  VocabItem,
  VoiceCommand,
} from '../types';
import { askAI } from './ai';

export interface LocalContext {
  profile: Profile;
  turnIndex: number;
  lastAssistantText?: string;
  history?: Message[];
}

export interface CompanionRequest {
  mode: ModeId;
  input: string;
  context: LocalContext;
  ai: AISettings;
  allowNetwork?: boolean;
  signal?: AbortSignal;
}

const HAS_CHINESE = /[\u3400-\u9fff]/;
const HAS_LATIN = /[a-zA-Z]/;

function cleanInput(text: string) {
  return text.replace(/\s+/g, ' ').trim();
}

function canonicalChinese(text: string) {
  return cleanInput(text)
    .toLowerCase()
    .replace(/[？?！!。，,、；;：:“”"'（）()]/g, ' ')
    .replace(/眨眼睛|眨眨眼|闪呀闪|一闪一闪/g, '眨眼')
    .replace(/为啥|为什么呀|怎么会/g, '为什么')
    .replace(/\s+/g, ' ');
}

function hashString(text: string) {
  let hash = 0;
  for (let index = 0; index < text.length; index += 1) {
    hash = (hash * 31 + text.charCodeAt(index)) >>> 0;
  }
  return hash;
}

function formatNumber(value: number) {
  if (!Number.isFinite(value)) return String(value);
  if (Math.abs(value) < 1e-12) return '0';
  const rounded = Math.round(value * 1e10) / 1e10;
  return String(rounded);
}

function truncate(text: string, max = 44) {
  const clean = cleanInput(text);
  return clean.length > max ? `${clean.slice(0, max)}…` : clean;
}

export function detectVoiceCommand(input: string, currentMode?: ModeId): VoiceCommand | null {
  const text = cleanInput(input).toLowerCase().replace(/[。！？!?，,]/g, '');
  if (!text) return null;

  if (/^(停|停下|停止|别说了|不要说了|安静|闭嘴|结束语音|退出语音|stop|be quiet)$/.test(text)) {
    return { type: 'stop' };
  }
  if (/^(再说一遍|重新说|再读一遍|再讲一遍|repeat|say that again)$/.test(text)) {
    return { type: 'repeat' };
  }

  const explicitEnglish =
    /^(切换|换|换到|进入|打开|去|用|来).{0,8}(英语|英文|english)|^(英语|英文)模式|^(我想|我要|陪我|开始|来)?练(习)?英语|^(我想|我要|陪我|开始)?(说|讲)英语|^(switch|change).{0,20}english|^(let'?s )?(practice|speak) english/.test(
      text,
    );
  if (explicitEnglish) return { type: 'switch', mode: 'english' };

  const explicitHomework =
    /^(切换|换|换到|进入|打开|去|用).{0,8}(作业|学习|辅导|老师)|^(作业|学习|辅导)模式|^(我想|我要|陪我|开始)?(写作业|做作业|写作业|学习)|^小芽老师|^(教我做|帮我辅导|这题怎么做|帮我讲题)/.test(
      text,
    );
  if (explicitHomework && currentMode !== 'homework') return { type: 'switch', mode: 'homework' };

  const explicitBuddy =
    /^(切换|换|换到|进入|打开|去|用).{0,8}(伙伴|聊天|笑话|同学|开心|快乐)|^(伙伴|聊天)模式|^我想聊天|^我们聊聊天|^陪我聊/.test(
      text,
    );
  if (explicitBuddy) return { type: 'switch', mode: 'buddy' };

  const bareBuddy =
    /^(讲|说|来)?个?.{0,5}(好笑|冷笑话|笑话)|^来个?脑筋急转弯|^猜个?谜语|^考考我/.test(text) && currentMode !== 'buddy';
  if (bareBuddy) return { type: 'switch', mode: 'buddy' };

  const explicitExplore =
    /^(切换|换|换到|进入|打开|去|用).{0,8}(探索|科普|百科|天文|地理|历史|自然)|^(探索|百科)模式|^十万个为什么|^我想问.{0,4}(科学|宇宙|历史|地理|自然)/.test(
      text,
    );
  if (explicitExplore) return { type: 'switch', mode: 'explore' };

  if (currentMode && currentMode !== 'explore' && /^(为什么|恐龙|黑洞|星星|月亮|长城|火山|极光)/.test(text)) {
    return { type: 'switch', mode: 'explore' };
  }
  return null;
}

function findExploreEntry(input: string): ExploreEntry | undefined {
  const text = canonicalChinese(input);
  let best: ExploreEntry | undefined;
  let bestScore = 0;

  for (const entry of EXPLORE_ENTRIES) {
    let score = 0;
    for (const rawKeyword of entry.keywords) {
      const keyword = rawKeyword.toLowerCase();
      if (text.includes(keyword)) score += keyword.length * 2 + 2;
    }
    const titleCore = entry.title.replace(/[？?]/g, '').replace(/为什么|怎么|到底|有多|什么/g, '');
    if (titleCore.length >= 3 && text.replace(/\s/g, '').includes(titleCore)) score += 8;
    if (score > bestScore) {
      bestScore = score;
      best = entry;
    }
  }
  return bestScore >= 4 ? best : undefined;
}

function exploreReply(entry: ExploreEntry): EngineReply {
  return {
    text: `${entry.title}\n${entry.answer}\n打个比方：${entry.analogy}\n冷知识：${entry.wow}\n小任务：${entry.mission}`,
    extra: {
      title: entry.title,
      source: '星芽知识库',
    },
    followUps: entry.followUps,
  };
}

function exploreFallback(input: string): EngineReply {
  const topic = cleanInput(input)
    .replace(/[？?。！!]/g, '')
    .replace(/^(请问|小芽|老师)/, '')
    .slice(0, 16);
  return {
    text: `“${topic}”这个问题很有探索价值！在离线知识库里，我还没有找到足够准确的答案，不想随便编一个给你。我们可以先当一回知识小侦探：把问题变具体，再查可靠的百科或问老师。你也可以请家长在“家长中心”接入 AI 大脑，我就能陪你聊得更广啦。`,
    extra: {
      title: '知识小侦探的三步法',
      steps: [
        '把大问题拆成一个小问题，比如“它是什么、为什么、有什么影响”。',
        '优先查百科全书、课本、科普网站或请老师家长帮忙核对。',
        '找到答案后，用自己的话讲给别人听，看看是不是真的懂了。',
      ],
      source: '探索方法',
    },
    followUps: ['为什么星星会眨眼睛？', '黑洞里面到底有什么？', '我们换个话题聊聊吧'],
  };
}

function stripWikiText(extract: string) {
  const cleaned = extract
    .replace(/（[^）]{0,40}）/g, '')
    .replace(/\([^)]{0,40}\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const sentences = cleaned.match(/[^。！？.!?]+[。！？.!?]?/g) || [cleaned];
  let result = '';
  for (const sentence of sentences) {
    if ((result + sentence).length > 230) break;
    result += sentence;
  }
  return (result || cleaned).slice(0, 250);
}

async function lookupWikipedia(input: string, signal?: AbortSignal): Promise<EngineReply | null> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;
  const query = cleanInput(input).replace(/[？?！!。]/g, '');
  if (query.length < 3) return null;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 5500);
  const abort = () => controller.abort();
  signal?.addEventListener('abort', abort, { once: true });

  try {
    const searchParams = new URLSearchParams({
      action: 'query',
      list: 'search',
      srsearch: query,
      srlimit: '1',
      format: 'json',
      origin: '*',
    });
    const searchResponse = await fetch(`https://zh.wikipedia.org/w/api.php?${searchParams.toString()}`, {
      signal: controller.signal,
    });
    if (!searchResponse.ok) return null;
    const searchData = await searchResponse.json();
    const title: string | undefined = searchData?.query?.search?.[0]?.title;
    if (!title) return null;

    const summaryResponse = await fetch(
      `https://zh.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}?redirect=true`,
      { signal: controller.signal },
    );
    if (!summaryResponse.ok) return null;
    const summaryData = await summaryResponse.json();
    const extract = String(summaryData?.extract || '').trim();
    if (extract.length < 24) return null;

    const short = stripWikiText(extract);
    return {
      text: `我在百科知识库里找到一条线索：${short}\n这是“${title}”词条里的重点，我已经帮你挑短啦。网络资料可能继续更新，重要的知识记得和老师、家长一起核对。`,
      extra: {
        title: `百科小侦探：${title}`,
        source: '维基百科',
        tip: '查资料时，多对照一个可靠来源，结论会更稳。',
      },
      followUps: ['能用更简单的话再讲一遍吗？', '这个知识在生活中有什么用？'],
    };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}

class Fraction {
  numerator: number;
  denominator: number;

  constructor(numerator: number, denominator: number) {
    if (denominator === 0) throw new Error('分母不能为 0');
    const sign = denominator < 0 ? -1 : 1;
    const divisor = gcd(Math.abs(numerator), Math.abs(denominator));
    this.numerator = (sign * numerator) / divisor;
    this.denominator = Math.abs(denominator) / divisor;
  }

  add(other: Fraction) {
    return new Fraction(
      this.numerator * other.denominator + other.numerator * this.denominator,
      this.denominator * other.denominator,
    );
  }

  subtract(other: Fraction) {
    return new Fraction(
      this.numerator * other.denominator - other.numerator * this.denominator,
      this.denominator * other.denominator,
    );
  }

  toString() {
    if (this.denominator === 1) return String(this.numerator);
    return `${this.numerator}/${this.denominator}`;
  }
}

function gcd(a: number, b: number): number {
  let left = Math.abs(Math.round(a));
  let right = Math.abs(Math.round(b));
  while (right) {
    [left, right] = [right, left % right];
  }
  return left || 1;
}

function solveFraction(input: string): EngineReply | null {
  const compact = input
    .replace(/\s+/g, '')
    .replace(/＋/g, '+')
    .replace(/[－—–]/g, '-')
    .replace(/[−]/g, '-');
  const match = compact.match(/(\d+)\/(\d+)([+\-])(\d+)\/(\d+)/);
  if (!match) return null;
  const [, n1, d1, operator, n2, d2] = match;
  const left = new Fraction(Number(n1), Number(d1));
  const right = new Fraction(Number(n2), Number(d2));
  const result = operator === '+' ? left.add(right) : left.subtract(right);
  const commonDenominator = Math.abs(Number(d1) * Number(d2)) / gcd(Number(d1), Number(d2));
  const leftNumerator = Number(n1) * (commonDenominator / Number(d1));
  const rightNumerator = Number(n2) * (commonDenominator / Number(d2));
  const operatorLabel = operator === '+' ? '+' : '−';
  const resultLabel = operator === '+' ? '+' : '−';
  const steps =
    Number(d1) === Number(d2)
      ? [
          `分母相同，分母不变，分子相${operator === '+' ? '加' : '减'}：${n1}/${d1} ${operatorLabel} ${n2}/${d2}。`,
          `结果是 ${result.toString()}${result.numerator !== Number(n1) * (Number(d2) / gcd(Number(d1), Number(d2))) + Number(n2) * (Number(d1) / gcd(Number(d1), Number(d2))) ? '，能约分的要约成最简分数' : ''}。`,
        ]
      : [
          `先通分，把分母变成 ${commonDenominator}：${n1}/${d1} = ${leftNumerator}/${commonDenominator}，${n2}/${d2} = ${rightNumerator}/${commonDenominator}。`,
          `分母不变，分子相${operator === '+' ? '加' : '减'}：${leftNumerator}/${commonDenominator} ${resultLabel} ${rightNumerator}/${commonDenominator} = ${leftNumerator + (operator === '+' ? rightNumerator : -rightNumerator)}/${commonDenominator}。`,
          `最后约成最简分数：${result.toString()}。`,
        ];
  return {
    text: `分数计算完成：${n1}/${d1} ${operatorLabel} ${n2}/${d2} = ${result.toString()}。关键是先看分母：分母不同要先通分，分母相同才能直接计算分子。`,
    extra: {
      title: '分数计算小台阶',
      steps,
      answer: result.toString(),
      tip: '分母表示“每份的大小”，分子才表示“取了几份”；所以加减时不要直接把分母相加。',
    },
    followUps: ['再给我出一道分数题', '为什么要先通分？'],
  };
}

type Token = { type: 'number' | 'operator' | 'left' | 'right' | 'percent'; value: string };

function tokenizeExpression(expression: string): Token[] {
  const tokens: Token[] = [];
  let index = 0;
  while (index < expression.length) {
    const char = expression[index];
    if (/\s/.test(char)) {
      index += 1;
      continue;
    }
    if (/[0-9.]/.test(char)) {
      let value = '';
      let dots = 0;
      while (index < expression.length && /[0-9.]/.test(expression[index])) {
        if (expression[index] === '.') dots += 1;
        value += expression[index];
        index += 1;
      }
      if (dots > 1 || value === '.') throw new Error('数字格式不正确');
      tokens.push({ type: 'number', value });
      continue;
    }
    if ('+-*/'.includes(char)) tokens.push({ type: 'operator', value: char });
    else if (char === '(') tokens.push({ type: 'left', value: char });
    else if (char === ')') tokens.push({ type: 'right', value: char });
    else if (char === '%') tokens.push({ type: 'percent', value: char });
    else throw new Error('算式里有无法识别的符号');
    index += 1;
  }
  return tokens;
}

class ExpressionParser {
  private position = 0;

  constructor(private readonly tokens: Token[]) {}

  parse() {
    const value = this.parseAddSubtract();
    if (this.position < this.tokens.length) throw new Error('算式格式不正确');
    return value;
  }

  private peek() {
    return this.tokens[this.position];
  }

  private consume() {
    return this.tokens[this.position++];
  }

  private parseAddSubtract(): number {
    let value = this.parseMultiplyDivide();
    while (this.peek()?.type === 'operator' && ['+', '-'].includes(this.peek().value)) {
      const operator = this.consume().value;
      const right = this.parseMultiplyDivide();
      value = operator === '+' ? value + right : value - right;
    }
    return value;
  }

  private parseMultiplyDivide(): number {
    let value = this.parseUnary();
    while (this.peek()?.type === 'operator' && ['*', '/'].includes(this.peek().value)) {
      const operator = this.consume().value;
      const right = this.parseUnary();
      if (operator === '/' && right === 0) throw new Error('除数不能为 0');
      value = operator === '*' ? value * right : value / right;
    }
    return value;
  }

  private parseUnary(): number {
    const token = this.peek();
    if (token?.type === 'operator' && ['+', '-'].includes(token.value)) {
      this.consume();
      const value = this.parseUnary();
      return token.value === '-' ? -value : value;
    }
    return this.parsePrimary();
  }

  private parsePrimary(): number {
    const token = this.consume();
    if (!token) throw new Error('算式不完整');
    let value: number;
    if (token.type === 'number') {
      value = Number(token.value);
    } else if (token.type === 'left') {
      value = this.parseAddSubtract();
      if (this.consume()?.type !== 'right') throw new Error('括号没有配对');
    } else {
      throw new Error('算式格式不正确');
    }
    while (this.peek()?.type === 'percent') {
      this.consume();
      value /= 100;
    }
    return value;
  }
}

function normalizeMathOperators(input: string) {
  return input
    .replace(/[×✕✖·]/g, '*')
    .replace(/[÷➗]/g, '/')
    .replace(/＋/g, '+')
    .replace(/[－—–−]/g, '-')
    .replace(/（/g, '(')
    .replace(/）/g, ')');
}

function extractArithmeticExpression(input: string) {
  let text = normalizeMathOperators(input)
    .replace(/(等于多少|等于几|怎么算|怎样算|计算|算一下|请帮我|帮我算|结果是|结果|多少|等于|请问)/g, ' ');
  text = text.replace(/[？?。！!，,；;：:]/g, ' ');
  const runs = text.match(/[0-9().%+\-*/\s]+/g) || [];
  const candidates = runs
    .map((run) => run.trim())
    .filter((run) => /\d/.test(run) && /[+*/]|\d\s*-\s*\d/.test(run))
    .filter((run) => !/[a-zA-Z]/.test(run));
  candidates.sort((a, b) => b.replace(/\s/g, '').length - a.replace(/\s/g, '').length);
  return candidates[0]?.replace(/\s+/g, '') || null;
}

function prettyExpression(expression: string) {
  return expression.replace(/\*/g, ' × ').replace(/\//g, ' ÷ ').replace(/\+/g, ' + ').replace(/-/g, ' − ').replace(/\s+/g, ' ').trim();
}

function solveArithmetic(input: string): EngineReply | null {
  const expression = extractArithmeticExpression(input);
  if (!expression) return null;
  try {
    const value = new ExpressionParser(tokenizeExpression(expression)).parse();
    const result = formatNumber(value);
    const steps: string[] = ['运算顺序口诀：先算括号里的，再算乘除，最后算加减；同级运算从左往右。'];
    const mulDiv = expression.match(/(\d+(?:\.\d+)?)([*\/])(\d+(?:\.\d+)?)/);
    if (mulDiv) {
      const first = Number(mulDiv[1]);
      const second = Number(mulDiv[3]);
      const part = mulDiv[2] === '*' ? first * second : first / second;
      steps.push(
        `先算${mulDiv[2] === '*' ? '乘法' : '除法'}：${formatNumber(first)} ${mulDiv[2] === '*' ? '×' : '÷'} ${formatNumber(second)} = ${formatNumber(part)}。`,
      );
      steps.push(`把这一步的结果放回原式，再按顺序继续计算，最后得到 ${result}。`);
    } else {
      const addSub = expression.match(/(\d+(?:\.\d+)?)([+\-])(\d+(?:\.\d+)?)/);
      if (addSub) {
        const first = Number(addSub[1]);
        const second = Number(addSub[3]);
        steps.push(
          `从左往右算：${formatNumber(first)} ${addSub[2] === '+' ? '+' : '−'} ${formatNumber(second)} = ${formatNumber(addSub[2] === '+' ? first + second : first - second)}。`,
        );
      }
      steps.push(`继续算完剩下的部分，结果是 ${result}。`);
    }
    steps.push('检查一遍：可以用逆运算验算，也可以估算结果是不是差不多大。');
    return {
      text: `算出来啦！${prettyExpression(expression)} = ${result}。先别急着抄，我们一起看两步：先确定运算顺序，再一步一步计算。`,
      extra: {
        title: '计算小台阶',
        steps,
        answer: result,
        tip: '同级运算从左往右；有括号时，括号里面要优先算。',
      },
      followUps: ['再给我出一道类似的题', '我想自己检查一遍计算过程'],
    };
  } catch (error) {
    return {
      text: `这个算式我暂时没读懂：${error instanceof Error ? error.message : '格式不完整'}。你可以把算式写得更清楚一点，比如：25 × 4 + 18。`,
      extra: { title: '再检查一下算式', tip: '只保留数字、括号和 + − × ÷，我会一步一步陪你算。' },
      followUps: ['25 × 4 + 18 怎么算？', '(8 + 2) × 5 怎么算？'],
    };
  }
}

interface LinearSide {
  coefficient: number;
  constant: number;
}

function parseLinearSide(side: string): LinearSide | null {
  const text = side.replace(/\s+/g, '').replace(/[−–]/g, '-').toLowerCase();
  if (!text) return null;
  let index = 0;
  let sign = 1;
  if (text[index] === '+' || text[index] === '-') {
    sign = text[index] === '-' ? -1 : 1;
    index += 1;
  }
  let coefficient = 0;
  let constant = 0;
  let termCount = 0;
  while (index < text.length) {
    let numberText = '';
    while (index < text.length && /[0-9.]/.test(text[index])) {
      numberText += text[index];
      index += 1;
    }
    const hasX = text[index] === 'x';
    if (hasX) index += 1;
    if (!numberText && !hasX) return null;
    const value = numberText ? Number(numberText) : 1;
    if (!Number.isFinite(value)) return null;
    if (hasX) coefficient += sign * value;
    else constant += sign * value;
    termCount += 1;
    if (index >= text.length) break;
    if (text[index] === '+') sign = 1;
    else if (text[index] === '-') sign = -1;
    else return null;
    index += 1;
    if (index >= text.length) return null;
  }
  return termCount > 0 ? { coefficient, constant } : null;
}

function linearText(side: LinearSide) {
  const { coefficient, constant } = side;
  const parts: string[] = [];
  if (coefficient !== 0) {
    if (coefficient === 1) parts.push('x');
    else if (coefficient === -1) parts.push('−x');
    else parts.push(`${formatNumber(coefficient)}x`);
  }
  if (constant !== 0 || parts.length === 0) {
    const sign = constant < 0 && parts.length > 0 ? ' − ' : parts.length > 0 ? ' + ' : constant < 0 ? '−' : '';
    parts.push(`${sign}${formatNumber(Math.abs(constant))}`);
  }
  return parts.join('');
}

function solveLinearEquation(input: string): EngineReply | null {
  const normalized = normalizeMathOperators(input).replace(/Ｘ/g, 'x');
  const match = normalized.match(/([0-9xX+\-.\s]+)=([0-9xX+\-.\s]+)/);
  if (!match || !/[xX]/.test(match[1] + match[2])) return null;
  const left = parseLinearSide(match[1]);
  const right = parseLinearSide(match[2]);
  if (!left || !right) return null;

  const coefficient = left.coefficient - right.coefficient;
  const constant = right.constant - left.constant;
  if (Math.abs(coefficient) < 1e-12) {
    return {
      text:
        Math.abs(constant) < 1e-12
          ? '这个方程两边其实完全一样，所以 x 可以是任何数。'
          : '把含 x 的项抵消以后，等号两边不相等，所以这个方程没有解。',
      extra: { title: '方程小侦探', tip: '遇到 x 被抵消，要停下来看看等式还成不成立。' },
      followUps: ['给我讲一个普通的一元一次方程', '再出一道解方程题'],
    };
  }
  const solution = constant / coefficient;
  const solutionText = formatNumber(solution);
  const movedLeft: LinearSide = { coefficient, constant: 0 };
  const movedRight: LinearSide = { coefficient: 0, constant };
  const steps = [
    `把含 x 的项移到等号左边，常数项移到右边：${linearText(movedLeft)} = ${linearText(movedRight)}。`,
    Math.abs(coefficient - 1) < 1e-12
      ? `x 的系数是 1，所以 x = ${solutionText}。`
      : `两边同时除以 ${formatNumber(coefficient)}：x = ${formatNumber(constant)} ÷ ${formatNumber(coefficient)} = ${solutionText}。`,
    `验算：把 x = ${solutionText} 代回原方程，左边和右边相等，答案正确。`,
  ];
  return {
    text: `解方程就像保持天平平衡：等式两边要同时做一样的运算。这道题的解是 x = ${solutionText}，我们来看看它是怎么一步步来的。`,
    extra: {
      title: '解方程小台阶',
      steps,
      answer: `x = ${solutionText}`,
      tip: '移项过等号要变号；算出答案后，代回原方程验算最稳妥。',
    },
    followUps: ['再给我出一道解方程题', '为什么移项要变号？'],
  };
}

function solveChickenRabbit(input: string): EngineReply | null {
  const text = input.replace(/\s+/g, '');
  if (!/(鸡兔同笼|鸡.{0,5}兔|兔.{0,5}鸡)/.test(text) || !/(头|脚)/.test(text)) return null;
  const headMatch = text.match(/(\d+)(?:个|只)?头/);
  const footMatch = text.match(/(\d+)(?:只|条)?脚/);
  let heads = headMatch ? Number(headMatch[1]) : NaN;
  let feet = footMatch ? Number(footMatch[1]) : NaN;
  if (!Number.isFinite(heads) || !Number.isFinite(feet)) {
    const numbers = [...text.matchAll(/\d+/g)].map((item) => Number(item[0]));
    const pair = numbers.find((candidateHeads, index) =>
      numbers.some((candidateFeet, footIndex) => {
        if (index === footIndex) return false;
        return candidateFeet >= candidateHeads * 2 && candidateFeet <= candidateHeads * 4 && (candidateFeet - candidateHeads * 2) % 2 === 0;
      }),
    );
    if (pair !== undefined) {
      heads = pair;
      feet = numbers.find((value, index) => value !== pair && value >= heads * 2 && value <= heads * 4) ?? NaN;
    }
  }
  if (!Number.isFinite(heads) || !Number.isFinite(feet) || heads <= 0) {
    return {
      text: '这是一道鸡兔同笼问题！请告诉我“一共有几个头、几只脚”，比如：35 个头，94 只脚。',
      extra: { title: '鸡兔同笼', tip: '先找两个关键条件：头的总数、脚的总数。' },
      followUps: ['鸡兔同笼，35 个头，94 只脚', '为什么要假设全是鸡？'],
    };
  }
  if (feet % 2 !== 0 || feet < heads * 2 || feet > heads * 4) {
    return {
      text: `头有 ${heads} 个，脚有 ${feet} 只，这组数据不太合理哦：鸡有 2 只脚，兔有 4 只脚，所以总脚数应该是偶数，并且在 ${heads * 2} 到 ${heads * 4} 之间。我们再核对一下题目吧。`,
      extra: { title: '先检查数据', tip: '每只鸡 2 只脚，每只兔 4 只脚。' },
      followUps: ['鸡兔同笼，35 个头，94 只脚', '再讲一遍假设法'],
    };
  }
  const rabbits = (feet - heads * 2) / 2;
  const chickens = heads - rabbits;
  const assumedFeet = heads * 2;
  return {
    text: `这道鸡兔同笼有 ${chickens} 只鸡、${rabbits} 只兔。秘诀是“先假设，再找差”：先假设全是鸡，脚会变少，少掉的脚正好能告诉我们藏了几只兔。`,
    extra: {
      title: '鸡兔同笼：假设法',
      steps: [
        `先假设全是鸡：${heads} × 2 = ${assumedFeet}（只脚）。`,
        `和实际比一比：${feet} − ${assumedFeet} = ${feet - assumedFeet}（少了 ${feet - assumedFeet} 只脚）。`,
        `一只兔比一只鸡多 2 只脚，所以兔有：${feet - assumedFeet} ÷ 2 = ${rabbits}（只）。`,
        `鸡有：${heads} − ${rabbits} = ${chickens}（只）。`,
        `检查：${chickens} × 2 + ${rabbits} × 4 = ${feet}（只脚），答案正确。`,
      ],
      answer: `鸡 ${chickens} 只，兔 ${rabbits} 只`,
      tip: '假设全是鸡，算出来的差值对应的是兔子；假设全是兔，差值对应的就是鸡。',
    },
    followUps: ['如果假设全是兔，怎么算？', '再给我出一道鸡兔同笼题'],
  };
}

function parseNumbers(input: string) {
  return [...input.matchAll(/\d+(?:\.\d+)?/g)].map((match) => Number(match[0]));
}

function solveGeometry(input: string): EngineReply | null {
  if (!/(周长|面积)/.test(input) || !/(长方形|正方形|边长|长.{0,8}宽)/.test(input)) return null;
  const numbers = parseNumbers(input);
  const unitMatch = input.match(/(毫米|厘米|分米|米)/);
  const unit = unitMatch?.[1] || '';
  const isSquare = /正方形|边长/.test(input);
  if (isSquare) {
    const side = numbers[0];
    if (!Number.isFinite(side)) return null;
    const perimeter = side * 4;
    const area = side * side;
    const wantPerimeter = /周长/.test(input);
    const wantArea = /面积/.test(input);
    const both = wantPerimeter && wantArea;
    const steps = [
      `正方形有 4 条一样长的边，周长 = 边长 × 4 = ${formatNumber(side)} × 4 = ${formatNumber(perimeter)}${unit}。`,
      `正方形面积 = 边长 × 边长 = ${formatNumber(side)} × ${formatNumber(side)} = ${formatNumber(area)}${unit ? `平方${unit}` : '（面积单位）'}。`,
    ];
    const answer = both
      ? `周长 ${formatNumber(perimeter)}${unit}，面积 ${formatNumber(area)}${unit ? `平方${unit}` : ''}`
      : wantArea
        ? `面积 ${formatNumber(area)}${unit ? `平方${unit}` : ''}`
        : `周长 ${formatNumber(perimeter)}${unit}`;
    return {
      text: `正方形边长是 ${formatNumber(side)}${unit}，${wantArea && !wantPerimeter ? '求面积' : wantPerimeter && !wantArea ? '求周长' : '周长和面积都要算'}。记住：周长是绕一圈，面积是铺里面。`,
      extra: { title: '正方形：周长与面积', steps: wantArea && !wantPerimeter ? [steps[1]] : wantPerimeter && !wantArea ? [steps[0]] : steps, answer, tip: '周长用长度单位，面积要用平方单位，不能混在一起。' },
      followUps: ['再出一道面积题', '周长和面积到底怎么区分？'],
    };
  }

  const lengthMatch = input.match(/长(?:是|为)?\s*(\d+(?:\.\d+)?)/);
  const widthMatch = input.match(/宽(?:是|为)?\s*(\d+(?:\.\d+)?)/);
  const length = lengthMatch ? Number(lengthMatch[1]) : numbers[0];
  const width = widthMatch ? Number(widthMatch[1]) : numbers[1];
  if (!Number.isFinite(length) || !Number.isFinite(width)) return null;
  const perimeter = (length + width) * 2;
  const area = length * width;
  const wantPerimeter = /周长/.test(input);
  const wantArea = /面积/.test(input);
  const both = wantPerimeter && wantArea;
  const perimeterStep = `长方形周长 =（长 + 宽）× 2 =（${formatNumber(length)} + ${formatNumber(width)}）× 2 = ${formatNumber(perimeter)}${unit}。`;
  const areaStep = `长方形面积 = 长 × 宽 = ${formatNumber(length)} × ${formatNumber(width)} = ${formatNumber(area)}${unit ? `平方${unit}` : '（面积单位）'}。`;
  const answer = both
    ? `周长 ${formatNumber(perimeter)}${unit}，面积 ${formatNumber(area)}${unit ? `平方${unit}` : ''}`
    : wantArea
      ? `面积 ${formatNumber(area)}${unit ? `平方${unit}` : ''}`
      : `周长 ${formatNumber(perimeter)}${unit}`;
  return {
    text: `长方形长 ${formatNumber(length)}${unit}、宽 ${formatNumber(width)}${unit}。${wantArea && !wantPerimeter ? '求面积' : wantPerimeter && !wantArea ? '求周长' : '周长和面积都要算'}，先分清“围一圈”还是“铺里面”。`,
    extra: {
      title: '长方形：周长与面积',
      steps: wantArea && !wantPerimeter ? [areaStep] : wantPerimeter && !wantArea ? [perimeterStep] : [perimeterStep, areaStep, '检查单位：周长是长度单位，面积是平方单位。'],
      answer,
      tip: '周长 =（长 + 宽）× 2；面积 = 长 × 宽。',
    },
    followUps: ['再出一道面积题', '周长和面积到底怎么区分？'],
  };
}

function solveTravel(input: string): EngineReply | null {
  if (!/(相遇|每小时|速度|路程)/.test(input) || !/\d/.test(input)) return null;
  const speedMatches = [
    ...input.matchAll(/(?:每小时(?:行|走|行驶|骑|跑|开)?\s*)(\d+(?:\.\d+)?)/g),
    ...input.matchAll(/(\d+(?:\.\d+)?)\s*(?:千米|米)\s*(?:每|\/)\s*小时/g),
  ].map((match) => Number(match[1]));
  const speeds = [...new Set(speedMatches)];
  const timeMatch = input.match(/(\d+(?:\.\d+)?)\s*(?:小时|时)/);
  const time = timeMatch ? Number(timeMatch[1]) : NaN;
  if (!Number.isFinite(time) || speeds.length === 0) return null;
  if (/相遇/.test(input) && speeds.length >= 2) {
    const totalSpeed = speeds[0] + speeds[1];
    const distance = totalSpeed * time;
    return {
      text: `这是一道相遇问题。两个人同时相向出发，可以把他们的速度先加起来，看成“合体前进”。所以总路程是 ${formatNumber(distance)} 千米。`,
      extra: {
        title: '相遇问题：速度和',
        steps: [
          `先求速度和：${formatNumber(speeds[0])} + ${formatNumber(speeds[1])} = ${formatNumber(totalSpeed)}（千米/时）。`,
          `总路程 = 速度和 × 相遇时间 = ${formatNumber(totalSpeed)} × ${formatNumber(time)} = ${formatNumber(distance)}（千米）。`,
          '检查单位：速度是“千米/时”，时间是“小时”，乘出来就是“千米”。',
        ],
        answer: `${formatNumber(distance)} 千米`,
        tip: '相向而行求总路程：速度和 × 相遇时间。',
      },
      followUps: ['如果是同向追及呢？', '再出一道行程题'],
    };
  }
  const speed = speeds[0];
  const distance = speed * time;
  return {
    text: `已知速度是每小时 ${formatNumber(speed)} 千米，行驶了 ${formatNumber(time)} 小时。用“速度 × 时间 = 路程”，可以算出路程是 ${formatNumber(distance)} 千米。`,
    extra: {
      title: '行程问题：速度 × 时间 = 路程',
      steps: [
        `先写公式：路程 = 速度 × 时间。`,
        `代入数据：${formatNumber(speed)} × ${formatNumber(time)} = ${formatNumber(distance)}（千米）。`,
        '检查单位是否统一，再写上答句。',
      ],
      answer: `${formatNumber(distance)} 千米`,
      tip: '如果要求时间，就用“路程 ÷ 速度”；求速度，就用“路程 ÷ 时间”。',
    },
    followUps: ['再出一道行程题', '相遇问题怎么算？'],
  };
}

function solveMultipleProblem(input: string): EngineReply | null {
  const text = input.replace(/\s+/g, '');
  if (!/(和倍|差倍)/.test(text)) return null;
  const sumMatch = text.match(/和(?:是|为)?(\d+(?:\.\d+)?)/);
  const diffMatch = text.match(/差(?:是|为)?(\d+(?:\.\d+)?)/);
  const multipleMatch = text.match(/(?:是.{0,6}?的?)?(\d+(?:\.\d+)?)倍/);
  const multiple = multipleMatch ? Number(multipleMatch[1]) : NaN;
  if (sumMatch && Number.isFinite(multiple) && multiple > 1) {
    const sum = Number(sumMatch[1]);
    const small = sum / (multiple + 1);
    const large = small * multiple;
    return {
      text: `和倍问题可以画线段图：把较小的数看成 1 份，较大的数就是 ${formatNumber(multiple)} 份，一共是 ${formatNumber(multiple + 1)} 份。`,
      extra: {
        title: '和倍问题',
        steps: [
          `总份数：1 + ${formatNumber(multiple)} = ${formatNumber(multiple + 1)}（份）。`,
          `一倍量（较小数）：${formatNumber(sum)} ÷ ${formatNumber(multiple + 1)} = ${formatNumber(small)}。`,
          `较大数：${formatNumber(small)} × ${formatNumber(multiple)} = ${formatNumber(large)}。`,
          `检查：${formatNumber(small)} + ${formatNumber(large)} = ${formatNumber(sum)}。`,
        ],
        answer: `较小数 ${formatNumber(small)}，较大数 ${formatNumber(large)}`,
        tip: '和倍用“和 ÷ 总份数”；差倍用“差 ÷ 份数差”。',
      },
      followUps: ['那差倍问题怎么算？', '再出一道和倍题'],
    };
  }
  if (diffMatch && Number.isFinite(multiple) && multiple > 1) {
    const difference = Number(diffMatch[1]);
    const small = difference / (multiple - 1);
    const large = small * multiple;
    return {
      text: `差倍问题也可以画线段图：较小的数看成 1 份，较大的数看成 ${formatNumber(multiple)} 份，它们相差 ${formatNumber(multiple - 1)} 份。`,
      extra: {
        title: '差倍问题',
        steps: [
          `份数差：${formatNumber(multiple)} − 1 = ${formatNumber(multiple - 1)}（份）。`,
          `一倍量（较小数）：${formatNumber(difference)} ÷ ${formatNumber(multiple - 1)} = ${formatNumber(small)}。`,
          `较大数：${formatNumber(small)} × ${formatNumber(multiple)} = ${formatNumber(large)}。`,
          `检查：${formatNumber(large)} − ${formatNumber(small)} = ${formatNumber(difference)}。`,
        ],
        answer: `较小数 ${formatNumber(small)}，较大数 ${formatNumber(large)}`,
        tip: '先找“差”对应几份，再用差除以份数差。',
      },
      followUps: ['那和倍问题怎么算？', '再出一道差倍题'],
    };
  }
  return null;
}

function findDictionaryWord(input: string) {
  const words = input.toLowerCase().match(/[a-z]+/g) || [];
  const ignored = new Set([
    'a',
    'an',
    'the',
    'i',
    'you',
    'is',
    'are',
    'am',
    'do',
    'does',
    'how',
    'what',
    'this',
    'that',
    'in',
    'english',
    'say',
    'spell',
    'please',
    'word',
    'translate',
    'mean',
    'means',
    'to',
    'of',
    'can',
    'correct',
    'my',
    'it',
    'for',
    'about',
  ]);
  for (const word of words) {
    if (ignored.has(word)) continue;
    if (DICTIONARY[word]) return DICTIONARY[word];
    const singular = word.endsWith('ies')
      ? `${word.slice(0, -3)}y`
      : word.endsWith('es')
        ? word.slice(0, -2)
        : word.endsWith('s')
          ? word.slice(0, -1)
          : word;
    if (DICTIONARY[singular]) return DICTIONARY[singular];
  }
  return null;
}

function findChineseDictionaryEntry(input: string) {
  for (const entry of Object.values(DICTIONARY)) {
    const meanings = entry.meaning.split(/[；;，,/]/);
    if (meanings.some((meaning) => meaning.length >= 2 && input.includes(meaning))) return entry;
  }
  return null;
}

function dictionaryReply(entry: { word: string; phonetic: string; meaning: string }, context: 'english' | 'homework'): EngineReply {
  const example =
    context === 'english'
      ? `A ${entry.word} is something we can talk about. Can you make a sentence with “${entry.word}”?`
      : `I can see a ${entry.word}.`;
  return {
    text: `“${entry.meaning.split(/[；;]/)[0]}”的英语是 ${entry.word}，音标 ${entry.phonetic}。一起读一遍：${entry.word}。例句：${example}`,
    extra: {
      title: `${entry.word} · 单词小卡片`,
      vocab: [{ word: entry.word, phonetic: entry.phonetic, meaning: entry.meaning }],
      tip: context === 'english' ? '大声读三遍，再用它说一句自己的话，记得最牢。' : '记单词时把读音、拼写和例句放在一起记。',
    },
    followUps: context === 'english' ? [`Can you use “${entry.word}” in a question?`, 'Teach me one more word!'] : ['再教我几个单词', '怎么快速记住单词？'],
  };
}

function solvePoem(input: string): EngineReply | null {
  const compact = input.replace(/\s+/g, '');
  const entry = Object.entries(POEMS).find(([title]) => compact.includes(title));
  if (!entry) return null;
  const [, poem] = entry;
  return {
    text: `《${poem.title}》${poem.author}。\n${poem.lines.join('')}\n诗意：${poem.meaning}\n品一品：${poem.feeling}`,
    extra: {
      title: `《${poem.title}》· ${poem.author}`,
      source: '星芽古诗卡',
      steps: poem.lines.map((line) => line.replace(/[，。]/g, '')),
      tip: '读古诗时先读准停顿，再想象画面，最后体会诗人的心情。',
    },
    followUps: poem.followUps,
  };
}

function translateChineseSentence(input: string): EngineReply | null {
  const text = cleanInput(input).replace(/[。！!？?]/g, '');

  const nameMatch = text.match(/(?:我叫|我的名字是)(.+)/);
  if (nameMatch) {
    return {
      text: 'You can say: “My name is …” Put your English name or the pinyin of your name in the blank. Now say it out loud!',
      extra: {
        title: 'Say it in English',
        vocab: [{ word: 'My name is…', phonetic: '/maɪ neɪm ɪz/', meaning: '我叫……' }],
        tip: '把省略号换成你的名字，比如：My name is Mingming.',
      },
      followUps: ['My name is Mingming.', 'How do I say “我今年九岁” in English?'],
    };
  }

  const ageMatch = text.match(/我今年?(\d+)岁/);
  if (ageMatch) {
    return {
      text: `You can say: “I am ${ageMatch[1]} years old.” Great! Now try saying it in a full sentence.`,
      extra: {
        title: 'Say it in English',
        vocab: [{ word: 'years old', phonetic: '/jɪəz əʊld/', meaning: '……岁' }],
        tip: '英语说年龄用 be 动词：I am … years old. 不用 I have。',
      },
      followUps: [`I am ${ageMatch[1]} years old.`, 'How do I say “我喜欢熊猫” in English?'],
    };
  }

  const likeEatMatch = text.match(/我喜欢吃(.+)/);
  if (likeEatMatch) {
    const target = likeEatMatch[1];
    const entry = findChineseDictionaryEntry(target);
    const noun = entry ? pluralize(entry.word) : '…';
    const sentence = `I like eating ${noun}.`;
    return {
      text: `You can say: “${sentence}” Nice! “Like eating” means you enjoy that food. Can you say it again?`,
      extra: {
        title: 'Say it in English',
        vocab: entry ? [{ word: entry.word, phonetic: entry.phonetic, meaning: entry.meaning }] : [],
        tip: '“喜欢吃某物”可以说：I like eating + 食物。',
      },
      followUps: [`${sentence}`, 'How do I say “我喜欢小猫” in English?'],
    };
  }

  const likeMatch = text.match(/我喜欢(.+)/);
  if (likeMatch) {
    const target = likeMatch[1];
    const actions: Record<string, string> = {
      踢足球: 'playing football',
      打篮球: 'playing basketball',
      画画: 'drawing',
      看书: 'reading',
      唱歌: 'singing',
      跳舞: 'dancing',
      游泳: 'swimming',
      听音乐: 'listening to music',
      跑步: 'running',
    };
    const action = Object.entries(actions).find(([key]) => target.includes(key));
    if (action) {
      const sentence = `I like ${action[1]}.`;
      return {
        text: `You can say: “${sentence}” Remember: after “like”, an action usually takes the -ing form. Your turn!`,
        extra: {
          title: 'Say it in English',
          vocab: [{ word: action[1], meaning: '喜欢做的动作（-ing 形式）' }],
          tip: 'like 后面接动作时，常用 like + 动词-ing，比如 like drawing。',
        },
        followUps: [`${sentence}`, 'How do I say “我喜欢苹果” in English?'],
      };
    }
    const entry = findChineseDictionaryEntry(target);
    if (entry) {
      const sentence = `I like ${pluralize(entry.word)}.`;
      return {
        text: `You can say: “${sentence}” Wonderful! Can you add “because…” and tell me why?`,
        extra: {
          title: 'Say it in English',
          vocab: [{ word: entry.word, phonetic: entry.phonetic, meaning: entry.meaning }],
          tip: 'like 后面可以直接加喜欢的人或事物；表示一类事物时，可数名词常用复数。',
        },
        followUps: [`${sentence}`, `Why do you like ${pluralize(entry.word)}?`],
      };
    }
  }

  for (const item of CHINESE_TO_ENGLISH) {
    if (item.pattern.test(text)) {
      return {
        text: `You can say: “${item.english}” Try it out loud, then tell me one more sentence!`,
        extra: {
          title: 'Say it in English',
          vocab: [],
          tip: item.hint,
        },
        followUps: ['Can you teach me one more phrase?', 'Let’s practice a short dialogue.'],
      };
    }
  }
  return null;
}

function pluralize(word: string) {
  const irregular: Record<string, string> = { fish: 'fish', sheep: 'sheep', mouse: 'mice', child: 'children', person: 'people' };
  if (irregular[word]) return irregular[word];
  if (/(s|x|ch|sh)$/.test(word)) return `${word}es`;
  if (/[^aeiou]y$/.test(word)) return `${word.slice(0, -1)}ies`;
  if (word === 'football' || word === 'basketball' || word === 'music' || word === 'reading' || word === 'drawing' || word === 'swimming') return word;
  return `${word}s`;
}

function correctEnglish(input: string): { corrected: string; explanations: string[] } | null {
  const colonIndex = input.search(/[:：]/);
  let text = colonIndex >= 0 ? input.slice(colonIndex + 1).trim() : input.trim();
  text = text
    .replace(/^(please\s+)?(correct|check)\s+(my\s+)?english\s*/i, '')
    .replace(/^请问|^帮我改|^纠正一下|^这样说对吗|^英语怎么说/, '')
    .replace(/^[：:\s]+/, '')
    .trim();
  if (!text) return null;
  let corrected = text;
  const explanations: string[] = [];
  const replaceRule = (pattern: RegExp, replacement: string | ((...args: string[]) => string), explanation: string) => {
    if (pattern.test(corrected)) {
      corrected = corrected.replace(pattern, replacement as never);
      explanations.push(explanation);
    }
  };
  replaceRule(/\bI likes\b/gi, 'I like', '主语是 I 时，一般现在时用动词原形 like，不加 s');
  replaceRule(/\b(I|you|we|they) (likes|goes|does|has|wants)\b/gi, (_match, subject: string, verb: string) => `${subject} ${verb.replace(/ies$/, 'y').replace(/es$/, '').replace(/s$/, '')}`, '主语是 I / you / we / they 时，动词一般用原形');
  replaceRule(/\b(he|she|it) like\b/gi, (_match, subject: string) => `${subject} likes`, '主语是 he / she / it 时，一般现在时动词要加 s');
  replaceRule(/\b(he|she|it) go\b/gi, (_match, subject: string) => `${subject} goes`, 'go 的第三人称单数形式是 goes');
  replaceRule(/\b(he|she|it) have\b/gi, (_match, subject: string) => `${subject} has`, 'have 的第三人称单数形式是 has');
  replaceRule(/\b(he|she|it) don't\b/gi, (_match, subject: string) => `${subject} doesn't`, '第三人称单数的否定用 doesn’t + 动词原形');
  replaceRule(/\bI am agree\b/gi, 'I agree', 'agree 本身就是动词，前面不用再加 am');
  replaceRule(/\bI have (\d+) years old\b/gi, (_match, age: string) => `I am ${age} years old`, '英语说年龄用 be 动词：I am … years old');
  replaceRule(/\bI am (\d+) years\b(?! old)/gi, (_match, age: string) => `I am ${age} years old`, '表达“几岁”要完整地说 years old');
  replaceRule(/\bI very like\b/gi, 'I really like', '表示“非常喜欢”用 I really like，而不是 I very like');
  replaceRule(/\bmore better\b/gi, 'better', 'better 已经是比较级，前面不再加 more');
  replaceRule(/\bcan to\b/gi, 'can', '情态动词 can 后面直接跟动词原形，不加 to');
  replaceRule(/\bi\b/g, 'I', '英语里的“我”I 永远大写');
  if (!explanations.length) return null;
  corrected = corrected.replace(/\s+/g, ' ').trim();
  if (!/[.!?]$/.test(corrected)) corrected += '.';
  corrected = corrected[0].toUpperCase() + corrected.slice(1);
  return { corrected, explanations };
}

function findEnglishTopic(input: string): EnglishTopic | undefined {
  const text = input.toLowerCase();
  let best: EnglishTopic | undefined;
  let bestScore = 0;
  for (const topic of ENGLISH_TOPICS) {
    let score = 0;
    for (const keyword of topic.keywords) {
      if (text.includes(keyword.toLowerCase())) score += keyword.length + 2;
    }
    if (text.includes(topic.id.replace('-', ' '))) score += 8;
    if (score > bestScore) {
      bestScore = score;
      best = topic;
    }
  }
  return bestScore > 0 ? best : undefined;
}

function topicLesson(topic: EnglishTopic): EngineReply {
  return {
    text: `${topic.intro}\nLet’s act it out:\n${topic.lines.join('\n')}\nYour turn! Try saying: “${topic.starters[0]} …”`,
    extra: {
      title: `Role-play · ${topic.title}`,
      vocab: topic.vocab,
      tip: '先跟着读一遍，再换成你自己的信息说一遍；说慢一点也没关系。',
    },
    followUps: [`Your turn: ${topic.starters[0]}`, 'Give me one more example, please.'],
  };
}

function englishReply(input: string, context: LocalContext): EngineReply {
  const raw = cleanInput(input);
  const lower = raw.toLowerCase();
  const topic = findEnglishTopic(raw);

  const wantsCorrection = /(correct|check my english|纠错|帮我改|对吗|这样说对|语法|改一改)/i.test(raw);
  if (wantsCorrection || /\bi likes\b|\bi am agree\b|\bmore better\b|\bi very like\b|\b(he|she|it) (like|go|have|don't)\b/i.test(raw)) {
    const correction = correctEnglish(raw);
    if (correction) {
      const sourceMatch = raw.match(/[“"]([^”"]+)[”"]/);
      const sourceSentence = sourceMatch?.[1] || raw.split(/[:：]/).slice(1).join(':').trim() || raw.replace(/please\s+correct\s+my\s+english/gi, '').trim();
      const vocab = findDictionaryWord(correction.corrected);
      return {
        text: `Good try! You wrote: “${sourceSentence}” A more natural sentence is: “${correction.corrected}” ${correction.explanations[0]}. Now say the corrected sentence out loud!`,
        extra: {
          title: 'A gentle English fix',
          correction: correction.corrected,
          steps: correction.explanations,
          vocab: vocab ? [{ word: vocab.word, phonetic: vocab.phonetic, meaning: vocab.meaning }] : [],
          encouragement: 'Mistakes are proof that you are trying. 敢开口，就已经很棒！',
        },
        followUps: [`I’ll try again: ${correction.corrected}`, 'Can we practice one more sentence?'],
      };
    }
  }

  const wantsLesson = /(practice|role[- ]?play|let'?s (start|learn|try)|how do i|how to|teach me|开始|练习|角色扮演|怎么|教我|来练|我想练|点餐|自我介绍)/i.test(raw);
  const bareTopic = !HAS_CHINESE.test(raw) && raw.split(/\s+/).length <= 3 && !/[.!?]$/.test(raw);
  if (topic && (wantsLesson || bareTopic)) {
    return topicLesson(topic);
  }

  const chineseChars = raw.match(/[\u3400-\u9fff]/g)?.length || 0;
  const latinChars = raw.match(/[a-zA-Z]/g)?.length || 0;
  if (chineseChars > 0 && latinChars === 0) {
    const translated = translateChineseSentence(raw);
    if (translated) return translated;
    return {
      text: 'No problem! Let’s build the sentence together. Tell me in simple words: WHO or WHAT do you want to talk about? Then try: “I like …” or “It is …”. You can also type one English word, and I’ll help you make a sentence.',
      extra: {
        title: 'Let’s build your sentence',
        vocab: [{ word: 'I like…', phonetic: '/aɪ laɪk/', meaning: '我喜欢……' }],
        tip: '先用最简单的 “I like + 事物” 或 “It is + 形容词” 开头，再把句子说完整。',
      },
      followUps: ['How do I say “我喜欢熊猫” in English?', 'Let’s practice: My favorite animal'],
    };
  }

  if (/^(hi|hello|hey|good morning|good afternoon|good evening)\b/i.test(raw)) {
    return {
      text: "Hello! I'm so happy to talk with you. 😊 You already started in English — great job! What did you do today? Try: “I … today.”",
      extra: { title: 'Warm-up', vocab: [{ word: 'today', phonetic: '/təˈdeɪ/', meaning: '今天' }], encouragement: 'A brave hello is a great first sentence!' },
      followUps: ['I played football today.', 'I went to school today.'],
    };
  }
  if (/(what'?s your name|what is your name|你的名字)/i.test(raw)) {
    return {
      text: "My name is Xiaoya! I’m your English speaking buddy. What’s your name? You can say: “My name is …”",
      extra: { title: 'Nice to meet you', vocab: [{ word: 'name', phonetic: '/neɪm/', meaning: '名字' }] },
      followUps: ['My name is Mingming.', 'Nice to meet you, Xiaoya!'],
    };
  }
  if (/(how are you|你好吗)/i.test(raw)) {
    return {
      text: "I’m happy and ready to chat! Thank you for asking. How are you today? Try: “I’m …”",
      extra: { vocab: [{ word: 'happy', phonetic: '/ˈhæpi/', meaning: '开心的' }, { word: 'tired', phonetic: '/ˈtaɪəd/', meaning: '累的' }] },
      followUps: ["I'm happy!", "I'm a little tired."],
    };
  }
  if (/(thank you|thanks|谢谢)/i.test(raw)) {
    return {
      text: "You’re welcome! You’re doing a wonderful job. Can you say one more English sentence?",
      extra: { vocab: [{ word: "You're welcome", phonetic: '/jʊə ˈwelkəm/', meaning: '不客气' }] },
      followUps: ['I like English!', 'Can we practice animals?'],
    };
  }
  if (/(i don'?t know|no idea|不会|不知道)/i.test(raw)) {
    return {
      text: "That’s okay! Let’s make it easier. Just answer with one word: What is your favorite color? Say: “My favorite color is …”",
      extra: { vocab: [{ word: 'favorite', phonetic: '/ˈfeɪvərɪt/', meaning: '最喜欢的' }, { word: 'color', phonetic: '/ˈkʌlə/', meaning: '颜色' }], encouragement: '“I don’t know” is still a complete English sentence. You are trying!' },
      followUps: ['My favorite color is blue.', 'My favorite color is red.'],
    };
  }
  if (/(slower|slow down|慢一点|听不懂)/i.test(raw)) {
    return {
      text: "Of course! I’ll slow down. Let’s try again, one word at a time: What… is… your… favorite… animal? Now you say: “My favorite animal is …”",
      extra: { tip: '没听清时可以说：Can you say that again, please? 或 Can you speak more slowly?' },
      followUps: ['My favorite animal is the panda.', 'Can you say that again, please?'],
    };
  }

  const favoriteAnimalMatch = raw.match(/my favorite animal is(?: the| a| an)?\s+([a-zA-Z ]+?)(?:[.!?,]| because |$)/i);
  if (favoriteAnimalMatch) {
    const rawAnimal = favoriteAnimalMatch[1].trim().toLowerCase();
    const animalEntry = findDictionaryWord(rawAnimal) || findDictionaryWord(rawAnimal.split(' ').pop() || rawAnimal);
    const animal = animalEntry?.word || rawAnimal;
    const animalPlural = pluralize(animal);
    const becauseMatch = raw.match(/because\s+(.+)/i);
    const becauseLine = becauseMatch ? ` You said it’s because ${becauseMatch[1].replace(/[.!?]$/, '')}. That’s a lovely reason!` : '';
    return {
      text: `Wow, ${animalPlural} are wonderful!${becauseLine} ${raw.split(/\s+/).length <= 8 ? 'Can you add one more detail? Try: “They are …”' : 'You explained it clearly — great job! What do they like to eat?'}`,
      extra: {
        title: 'Talk about animals',
        vocab: animalEntry ? [{ word: animalEntry.word, phonetic: animalEntry.phonetic, meaning: animalEntry.meaning }] : [],
        encouragement: 'Your sentence has a clear subject and verb. Keep going!',
      },
      followUps: [`They are cute and fluffy.`, `Why do you like ${animalPlural}?`],
    };
  }

  if (/^my favorite animal\b/i.test(raw) && !favoriteAnimalMatch) {
    return {
      text: 'Good start! Now add the animal’s name. Say: “My favorite animal is the panda.” What is your favorite animal?',
      extra: { vocab: [{ word: 'panda', phonetic: '/ˈpændə/', meaning: '熊猫' }, { word: 'dolphin', phonetic: '/ˈdɒlfɪn/', meaning: '海豚' }] },
      followUps: ['My favorite animal is the panda.', 'My favorite animal is the dog.'],
    };
  }

  const likeMatch = raw.match(/\bi (?:really )?like(?: eating)?\s+([a-zA-Z ]+?)(?:[.!?,]| because | very much| a lot|$)/i);
  if (likeMatch && !/\blikes\b/i.test(raw)) {
    const thingRaw = likeMatch[1].trim().toLowerCase();
    const entry = findDictionaryWord(thingRaw) || findDictionaryWord(thingRaw.split(' ').pop() || thingRaw);
    const thing = entry?.word || thingRaw;
    const plural = pluralize(thing);
    const becauseMatch = raw.match(/because\s+(.+)/i);
    const becauseLine = becauseMatch ? ` And you like ${plural} because ${becauseMatch[1].replace(/[.!?]$/, '')} — that’s a very clear reason!` : '';
    return {
      text: `That’s a great choice!${becauseLine} ${becauseMatch ? 'Now tell me: How often do you enjoy them?' : 'Can you tell me why? Try: “I like … because …”'}`,
      extra: {
        title: 'Talk about what you like',
        vocab: entry ? [{ word: entry.word, phonetic: entry.phonetic, meaning: entry.meaning }] : [],
        encouragement: 'You used “I like” correctly. Add “because” to make your idea even stronger!',
      },
      followUps: [`I like ${plural} because they are fun.`, 'Can you ask me a question?'],
    };
  }

  const nameMatch = raw.match(/my name is\s+([a-zA-Z]+)/i);
  if (nameMatch) {
    const name = nameMatch[1];
    return {
      text: `Nice to meet you, ${name}! That was a clear introduction. How old are you? Try: “I’m … years old.”`,
      extra: { title: 'Introduce yourself', vocab: [{ word: 'Nice to meet you', phonetic: '/naɪs tə miːt juː/', meaning: '很高兴认识你' }], encouragement: `“My name is ${name}” is a perfect sentence.` },
      followUps: ["I'm nine years old.", "I'm in Grade Three."],
    };
  }

  const ageMatch = raw.match(/i(?:'m| am)\s+(\d+|six|seven|eight|nine|ten|eleven|twelve)\s+years old/i);
  if (ageMatch) {
    return {
      text: `Great! You are ${ageMatch[1]} years old. I’m an app buddy, so I don’t have an age, but I love learning with you. What grade are you in? Try: “I’m in Grade …”`,
      extra: { title: 'Talk about age', vocab: [{ word: 'years old', phonetic: '/jɪəz əʊld/', meaning: '……岁' }, { word: 'grade', phonetic: '/ɡreɪd/', meaning: '年级' }] },
      followUps: ["I'm in Grade Three.", "I'm in Grade Four."],
    };
  }

  if (/^because\s+/i.test(raw)) {
    return {
      text: 'That’s a good reason! You used “because” to explain your idea — excellent! Now can you say your whole idea in one sentence? Start with: “I like … because …”',
      extra: { encouragement: 'Using “because” makes your answer richer.' },
      followUps: ['I like pandas because they are cute.', 'I like English because it is fun.'],
    };
  }

  if (/(sad|unhappy|tired|worried|angry|nervous)/i.test(raw)) {
    const feeling = lower.match(/(sad|unhappy|tired|worried|angry|nervous)/)?.[1] || 'tired';
    return {
      text: `Thank you for telling me. It’s okay to feel ${feeling}. Taking a deep breath can help. Would you like to tell me what happened? You can say: “I feel ${feeling} because …”`,
      extra: { title: 'Feelings are okay', vocab: [{ word: feeling, meaning: '一种真实的感受' }], encouragement: 'Naming a feeling is a brave and smart thing to do.' },
      followUps: [`I feel ${feeling} because…`, 'Can we talk about something happy?'],
    };
  }

  if (raw.split(/\s+/).length === 1) {
    const entry = findDictionaryWord(raw);
    if (entry) {
      const sentence = `I can see a ${entry.word}.`;
      return {
        text: `${entry.word}! Great word. ${entry.phonetic}. Now let’s put it in a sentence: “${sentence}” Can you make your own sentence with “${entry.word}”?`,
        extra: { title: `${entry.word} · Word card`, vocab: [{ word: entry.word, phonetic: entry.phonetic, meaning: entry.meaning }], encouragement: 'One word is a great seed. A sentence makes it grow!' },
        followUps: [sentence, `Can you teach me one more word?`],
      };
    }
  }

  const wordCount = raw.split(/\s+/).filter(Boolean).length;
  const variants = [
    {
      text: `That’s a good start! You said: “${truncate(raw, 70)}” Let’s stretch it into a longer sentence. Can you add “because…” or tell me what happened next?`,
      follow: 'Because…',
    },
    {
      text: `I can picture it! You’re already using English to share your idea, and that’s what matters most. What happened next? Try adding one more sentence.`,
      follow: 'And then…',
    },
    {
      text: `Nice work! I understood your idea. Let’s make it even more natural: try adding a feeling word like “happy,” “excited,” or “surprised.” How did you feel?`,
      follow: 'I felt excited because…',
    },
  ];
  const chosen = variants[(context.turnIndex + hashString(raw)) % variants.length];
  return {
    text: chosen.text,
    extra: {
      title: wordCount >= 6 ? 'Keep the conversation going' : 'Stretch your sentence',
      encouragement: wordCount >= 6 ? 'You wrote a full thought in English — well done!' : 'Short sentences are a great beginning. Add one detail at a time.',
    },
    followUps: [chosen.follow, 'Can you ask me a question?'],
  };
}

function homeworkConceptReply(concept: HomeworkConcept): EngineReply {
  return {
    text: `${concept.title}\n${concept.idea}\n举个例子：${concept.example}\n小提醒：${concept.tip}`,
    extra: {
      title: concept.title,
      steps: concept.steps,
      tip: concept.tip,
      source: '星芽方法卡',
    },
    followUps: ['给我出一道类似的题', '我还是不太懂，能再讲简单一点吗？'],
  };
}

function findHomeworkConcept(input: string) {
  let best: HomeworkConcept | undefined;
  let bestScore = 0;
  for (const concept of HOMEWORK_CONCEPTS) {
    let score = 0;
    for (const keyword of concept.keywords) {
      if (input.includes(keyword)) score += keyword.length + 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = concept;
    }
  }
  return bestScore >= 2 ? best : undefined;
}

function homeworkReply(input: string): EngineReply {
  const raw = cleanInput(input);

  const equation = solveLinearEquation(raw);
  if (equation) return equation;
  const chickenRabbit = solveChickenRabbit(raw);
  if (chickenRabbit) return chickenRabbit;
  const fraction = solveFraction(raw);
  if (fraction) return fraction;
  const geometry = solveGeometry(raw);
  if (geometry) return geometry;
  const travel = solveTravel(raw);
  if (travel) return travel;
  const multiple = solveMultipleProblem(raw);
  if (multiple) return multiple;
  const arithmetic = solveArithmetic(raw);
  if (arithmetic) return arithmetic;
  const poem = solvePoem(raw);
  if (poem) return poem;

  if (/(英语|英文|单词|翻译|怎么说)/.test(raw) || HAS_LATIN.test(raw)) {
    const entry = findDictionaryWord(raw);
    if (entry) return dictionaryReply(entry, 'homework');
    const chineseEntry = findChineseDictionaryEntry(raw);
    if (chineseEntry) return dictionaryReply(chineseEntry, 'homework');
    const translated = translateChineseSentence(raw);
    if (translated) {
      return {
        ...translated,
        extra: { ...translated.extra, title: '英语作业小帮手', tip: translated.extra?.tip || '先自己试着说一遍，再写下来。' },
      };
    }
  }

  const concept = findHomeworkConcept(raw);
  if (concept) return homeworkConceptReply(concept);

  const isLikelyQuestion = raw.length >= 12 || /\d/.test(raw);
  return {
    text: isLikelyQuestion
      ? '这道题我们一步一步来。小芽老师需要再确认一下完整题目：请把题目里的数字、单位和最后的问题都发给我；如果是语文或英语题，也把短文或句子一起发来。我先陪你用“四步解题法”开个头。'
      : '把完整题目发给我吧，小芽老师不会直接丢给你一个答案，而是陪你一步一步想。你可以先告诉我：这道题是数学、语文还是英语？题目要求我们求什么？',
    extra: {
      title: '小芽老师的四步解题法',
      steps: [
        '读题两遍，圈出已知条件和要求的问题。',
        '想一想：它和学过的哪个知识点很像？',
        '画图、列式或写出关键词，把思路摆出来。',
        '算完或写完以后，回头检查单位和答句。',
      ],
      tip: '如果题目信息不完整，先补充条件，不要靠猜。',
    },
    followUps: ['25 × 4 + 18 怎么算？', '解方程：2x + 5 = 17', '阅读理解怎么找答案？'],
  };
}

function findRiddleInText(text?: string): Riddle | undefined {
  if (!text) return undefined;
  return RIDDLES.find((riddle) => text.includes(riddle.question.slice(0, 8)));
}

function jokeReply(joke: Joke, index: number): EngineReply {
  return {
    text: `${joke.setup}\n……先憋住别笑……\n${joke.punchline}`,
    extra: {
      title: `小芽冷笑话 · ${joke.tag}`,
      tip: '如果觉得冷，就把外套穿好；如果觉得好笑，记得讲给朋友听！',
    },
    followUps: ['再来一个！', '换一个脑筋急转弯', '这个笑话我讲给同学听'],
  };
}

function riddleReply(riddle: Riddle): EngineReply {
  return {
    text: `来，脑筋急转弯时间到！\n${riddle.question}\n先别急着看答案，自己想一想，也可以说“给我一点提示”。`,
    extra: {
      title: '脑筋急转弯',
      quiz: { question: riddle.question, answer: riddle.answer },
      tip: '脑筋急转弯常常要跳出平时的思路，换个角度看看。',
    },
    followUps: ['给我一点提示', '公布答案吧', '再来一题'],
  };
}

function storyReply(input: string, lastAssistantText?: string): EngineReply | null {
  const isStoryRequest = /(讲故事|编故事|故事|然后呢|后来呢|继续)/.test(input);
  if (!isStoryRequest && !/萤火虫|猫头鹰|神秘的门|敲门|绕到屋后|钥匙|帮帮它/.test(input)) return null;

  if (lastAssistantText?.includes('会说话的小路灯')) {
    if (/萤火虫/.test(input)) {
      return {
        text: '小芽点点头，跟着萤火虫钻进一条银色的林间小路。路的尽头，出现一座用云朵做屋顶的小屋。屋里传来轻轻的歌声。你想先敲门，还是绕到屋后看看？',
        extra: { title: '会说话的小路灯 · 第二章', tip: '故事接力：你来决定主人公下一步做什么。' },
        followUps: ['先敲门', '绕到屋后看看'],
      };
    }
    if (/猫头鹰/.test(input)) {
      return {
        text: '小路灯带着小芽敲开猫头鹰博士的门。博士推了推圆眼镜说：“要找回丢失的光，需要三把钥匙。”第一把钥匙，就藏在星星最少的那个夜晚。小芽该去哪里找呢？',
        extra: { title: '会说话的小路灯 · 第二章', tip: '每个选择都会把故事带向不同的方向。' },
        followUps: ['去山顶找', '去小河边找'],
      };
    }
    if (/门|打开/.test(input)) {
      return {
        text: '小路灯打开那扇神秘的门，里面竟是一片倒着生长的星空。一颗最小的星星小声说：“我们在等一位会讲笑话的人，帮我们把笑声送回天上。”你愿意帮帮它吗？',
        extra: { title: '会说话的小路灯 · 第二章', tip: '轮到你啦：主角会接受这个任务吗？' },
        followUps: ['我愿意帮它！', '我先问清楚为什么要讲笑话'],
      };
    }
    return {
      text: '故事继续！小芽沿着微光往前走，发现每盏熄灭的路灯旁，都藏着一颗像小种子一样的星屑。只要听见一句真诚的“谢谢”，星屑就会亮一下。你觉得下一步该怎么做？',
      extra: { title: '会说话的小路灯 · 续写', tip: '试着给故事加一个声音、颜色或气味，会更有画面感。' },
      followUps: ['对每一盏路灯说谢谢', '找更多小伙伴来帮忙'],
    };
  }

  if (/(讲故事|编故事|故事)/.test(input)) {
    return {
      text: '当然可以！我们来合作编一个故事。\n从前，有一盏会说话的小路灯。每到夜里，它都会悄悄数着路过的脚步声。有一天，它头顶的灯光突然少了一半。一只萤火虫飞过来说：“我知道丢失的光去了哪里，不过你要先选一条路。”\n小芽，你想怎么走？',
      extra: { title: '会说话的小路灯 · 第一章', tip: '这是“选择式故事”：你选哪条路，我们就一起往下编。' },
      followUps: ['跟着萤火虫走', '去问猫头鹰博士', '打开路边神秘的门'],
    };
  }
  return null;
}

function safetyReply(input: string): EngineReply | null {
  const selfHarm = /(不想活|想死|自杀|伤害自己|割腕|跳楼|活着没意思|结束生命|消失就好了)/;
  if (selfHarm.test(input)) {
    return {
      text: '听到你这么说，小芽很心疼你。你现在的安全最重要：请马上离开可能伤害自己的东西，去告诉爸爸妈妈、老师或其他你信任的大人，不要一个人待着。如果你在中国，可以拨打 110 或 120；在其他地方，请拨打当地紧急求助电话。你值得被帮助，也值得被好好保护。',
      extra: {
        title: '你很重要，先保护自己',
        steps: ['立刻去找身边可信任的大人，直接说“我现在需要帮助”。', '不要独处，远离可能伤害自己的物品或地方。', '如果危险就在眼前，请拨打当地紧急电话（中国：110 / 120）。'],
        tip: '这不是你的错，也不需要一个人扛着。',
      },
      followUps: ['我现在就去找大人', '我还可以找谁帮忙？'],
    };
  }
  if (/(陌生人.{0,8}(隐私|照片|地址|电话|见面)|给我发.{0,4}照片|碰我.{0,4}(隐私|身体)|不让我告诉爸妈|威胁我)/.test(input)) {
    return {
      text: '这件事让你不舒服，绝对不是你的错。不要给陌生人发隐私照片、住址或电话，也不要单独去见面。请立刻停止聊天，马上告诉爸爸妈妈或老师，并把聊天记录留给他们看。如果对方威胁你，就让大人帮你报警（中国可拨 110）。',
      extra: {
        title: '守住身体和隐私的边界',
        steps: ['不发送照片、住址、学校、电话等隐私。', '不单独和陌生人见面。', '立刻告诉可信任的大人，必要时拨打 110。'],
        tip: '任何让你害怕、别扭，或要求你“保密”的秘密，都应该告诉大人。',
      },
      followUps: ['我马上去告诉妈妈', '怎么拒绝陌生人？'],
    };
  }
  if (/(霸凌|被欺负|欺负我|打我|勒索|抢我钱|起外号|孤立我)/.test(input)) {
    return {
      text: '被欺负一定很难受，这不是你的错。先让自己到安全的地方，不要独自硬扛；把发生的事告诉爸爸妈妈或班主任，越具体越好：什么时候、在哪里、谁做了什么。如果有伤，请大人带你处理并保留照片或聊天记录。你没有做错什么，勇敢求助不是告状。',
      extra: {
        title: '遇到欺负，先保护自己',
        steps: ['先离开危险，去有老师或同学的地方。', '告诉父母或老师具体经过，不留着一个人扛。', '保留聊天记录、纸条或伤痕照片，必要时请大人报警。'],
        tip: '不要用打架报复，保护好自己、及时求助才最重要。',
      },
      followUps: ['我有点不敢告诉老师', '怎么把经过说清楚？'],
    };
  }
  return null;
}

function buddyReply(input: string, context: LocalContext): EngineReply {
  const raw = cleanInput(input);
  const lower = raw.toLowerCase();
  const safety = safetyReply(raw);
  if (safety) return safety;

  const lastRiddle = findRiddleInText(context.lastAssistantText);
  if (lastRiddle && /(提示|不知道|猜不到|答案|公布|谜底)/.test(raw)) {
    if (/(答案|公布|谜底)/.test(raw)) {
      return {
        text: `答案揭晓：${lastRiddle.answer}！你猜到了吗？没猜到也没关系，脑筋急转弯就是喜欢“拐个弯”。`,
        extra: { title: '谜底揭晓', answer: lastRiddle.answer, tip: lastRiddle.hint },
        followUps: ['再来一题！', '讲个笑话吧'],
      };
    }
    return {
      text: `给你一个小提示：${lastRiddle.hint} 再想想看，答案可能就藏在最普通的地方。`,
      extra: { title: '小提示', tip: '换个角度读题目，别被第一反应骗啦。' },
      followUps: ['公布答案吧', '再给一点提示', '猜不到，换一题'],
    };
  }

  const story = storyReply(raw, context.lastAssistantText);
  if (story) return story;

  if (/(再来一个|再讲一个|换一个笑话|再讲个笑话)/.test(raw) && context.lastAssistantText && !context.lastAssistantText.includes('脑筋急转弯')) {
    const joke = JOKES[(context.turnIndex + 3) % JOKES.length];
    return jokeReply(joke, context.turnIndex);
  }
  if (/(不好笑|太冷了|没听懂|什么意思)/.test(raw) && context.lastAssistantText) {
    const joke = JOKES[(context.turnIndex + 5) % JOKES.length];
    return {
      ...jokeReply(joke, context.turnIndex),
      text: `没关系，冷笑话的精髓就是“冷”！我再换一个暖一点的：\n${joke.setup}\n……\n${joke.punchline}`,
    };
  }
  if (/(脑筋急转弯|猜谜|谜语|考考我|出个题|猜个)/.test(raw)) {
    const riddle = RIDDLES[(context.turnIndex + hashString(raw)) % RIDDLES.length];
    return riddleReply(riddle);
  }
  if (/(笑话|搞笑|逗我|哈哈|冷幽默|讲个)/.test(raw)) {
    const joke = JOKES[(context.turnIndex + hashString(raw)) % JOKES.length];
    return jokeReply(joke, context.turnIndex);
  }

  if (/(难过|伤心|不开心|委屈|想哭|心情不好|失落)/.test(raw)) {
    return {
      text: '抱抱你，小芽听到啦。难过的时候，心里像下起了小雨，不用马上把雨停掉，也不用假装没事。你愿意先告诉我：最让你难受的是哪一件事吗？如果不想细说，也没关系，我陪你慢慢呼吸三下。',
      extra: {
        title: '小芽陪着你',
        steps: ['先慢慢吸气 3 秒，再轻轻呼气 4 秒，做三次。', '喝一点水，找个安全舒服的地方坐一会儿。', '把发生的事情说给信任的大人听，不用一个人扛。'],
        tip: '如果难过一直不散，记得告诉爸爸妈妈或老师。',
      },
      followUps: ['我可以说说发生了什么', '我想先听个笑话'],
    };
  }
  if (/(生气|气死|愤怒|烦死|讨厌|不公平)/.test(raw)) {
    return {
      text: '听起来你现在像一座快要喷发的小火山，生气是很正常的感受。我们可以先让火山“降降温”，再想办法。要不要先跟我一起做三次慢慢的深呼吸？然后告诉我，是什么事情让你这么生气？',
      extra: {
        title: '给情绪降降温',
        steps: ['停下来，暂时离开让你生气的地方。', '慢慢吸气、呼气三次。', '用“我感到生气，因为……”把话说清楚，而不是伤害别人。'],
        tip: '生气可以，但打人、骂人或摔东西不可以。',
      },
      followUps: ['好，我深呼吸完了', '是因为同学拿了我的东西'],
    };
  }
  if (/(害怕|紧张|焦虑|担心|不敢|考试没考好|考砸|被批评|批评我|失败)/.test(raw)) {
    return {
      text: '别急，小芽在这里。紧张和害怕说明你很在乎这件事，它们不是“胆小”。一次没做好，也不代表你不行。我们可以把大难题切成小步：先说出你最担心的一小点，再一起想一个今天就能做到的办法。',
      extra: {
        title: '把大担心切成小步',
        steps: ['先做三次慢呼吸，让身体知道“我现在是安全的”。', '把担心写成一句话：“我担心……”', '只找一个最小行动，比如先改一道错题，或先问老师一个问题。'],
        tip: '如果害怕持续很久，记得告诉信任的大人，让他们陪你一起面对。',
      },
      followUps: ['我这次考试没考好', '我不敢上台发言'],
    };
  }
  if (/(没朋友|没人玩|没人理|孤独|一个人|不合群)/.test(raw)) {
    return {
      text: '一个人待着的时候，确实会觉得心里空空的，小芽懂。没朋友不代表你不好，有时候只是还没遇到合适的小伙伴。明天可以试一个很小的动作：对一位同学笑一笑，或者问他“要不要一起玩？”如果暂时不想，也没关系，先把自己照顾好。',
      extra: {
        title: '交朋友的小台阶',
        steps: ['从一句简单的问候开始：“你好，我可以一起玩吗？”', '找到和你喜欢同一件事的人，比如都爱画画、足球或同一本书。', '如果被拒绝，不代表你不好，换一个人、换一天再试。'],
        tip: '真正的朋友会尊重你，不会让你做不舒服的事。',
      },
      followUps: ['我明天想试试', '我不知道怎么开口'],
    };
  }
  if (/(无聊|没意思|不知道玩什么|好闲)/.test(raw)) {
    return {
      text: '无聊其实是“创意正在加载中”！小芽给你三个不用屏幕也能玩的小点子：一，用三样家里的东西编一个外星人故事；二，给家人出一道路程或谜语题；三，闭眼听十种声音，猜猜它们是谁发出的。你想选哪一个？',
      extra: { title: '无聊急救包', steps: ['三样物品编故事', '给家人出谜语', '闭眼听声音大挑战'], tip: '选一个，先玩五分钟，说不定就停不下来啦。' },
      followUps: ['我选三样物品编故事', '还有别的点子吗？'],
    };
  }
  if (/(考了?100|满分|第一名|赢了|好消息|得奖|被表扬|太棒了|开心|高兴)/.test(raw)) {
    return {
      text: '哇！小芽都替你开心得转圈圈啦！快跟我说说，最精彩的部分是什么？还有，你觉得这次是哪一点做得特别好？把“怎么做到的”记住，下次还能用上。',
      extra: { title: '把小开心放大', encouragement: '你的努力值得一个大大的赞！' },
      followUps: ['我今天被老师表扬了', '我比赛赢了！'],
    };
  }
  if (/^(你好|嗨|hi|hello|在吗|小芽|早上好|下午好|晚上好)/i.test(raw)) {
    return {
      text: '我在呢！小芽随时待命。今天过得怎么样？你可以告诉我一件开心的事、一件烦心的事，或者直接说“讲个笑话”，我马上安排！',
      extra: { title: '快乐搭子上线' },
      followUps: ['讲个笑话吧！', '猜个脑筋急转弯', '我今天有件好玩的事'],
    };
  }
  if (/(你是谁|你叫什么|你几岁|你喜欢什么|你会什么)/.test(raw)) {
    return {
      text: '我是小芽，你的快乐搭子！我没有年龄，因为我是一颗住在星芽里的数字小精灵。我最喜欢听你讲学校里的事、讲冷笑话，还有陪你一起编故事。你呢，你最喜欢做什么？',
      extra: { title: '关于小芽', tip: '小芽不会向你索要真实姓名、学校、住址或照片。' },
      followUps: ['我喜欢画画', '我也喜欢编故事'],
    };
  }
  if (/(秘密|保密)/.test(raw)) {
    return {
      text: '秘密分两种：会让你开心、惊喜的秘密，比如给妈妈准备生日卡片；还有一种，是让你害怕、难受，或者别人不让你告诉大人的“秘密”。第二种一定不能保密，要马上告诉爸爸妈妈或老师。你想聊的是哪一种呀？',
      extra: { title: '秘密小规则', tip: '让你不舒服或害怕的“秘密”，一定要告诉可信任的大人。' },
      followUps: ['是开心的秘密', '有件事让我有点害怕'],
    };
  }
  if (/^(嗯+|哦+|好|好的|然后呢|后来呢|接着说|是吗|真的吗)[！!。.]*$/.test(raw)) {
    return {
      text: '然后呢？我正听得入神呢！你可以再多说一点：后来发生了什么？或者你当时心里是怎么想的？',
      extra: { title: '我在认真听' },
      followUps: ['后来发生了一件意想不到的事', '我当时有点紧张'],
    };
  }
  if (/^(我|今天|昨天|明天|刚才|我们|老师|同学|妈妈|爸爸)/.test(raw) || raw.length >= 8) {
    return {
      text: `原来是这样！你说“${truncate(raw, 26)}”，小芽听得可认真了。后来呢？你当时是开心、紧张，还是有点生气？多说一点给我听吧。`,
      extra: { title: '小芽在认真听', encouragement: '愿意把心里的话说出来，本身就很棒。' },
      followUps: ['我当时觉得很好笑', '其实还有一件事……', '讲个笑话转换一下心情'],
    };
  }
  return {
    text: '我在认真听呢！你可以随便说：今天发生的事、一个奇怪的想法、想听的笑话，或者任何让你开心或烦恼的事。这里没有标准答案。',
    extra: { title: '想聊什么都可以' },
    followUps: ['讲个笑话吧！', '来个脑筋急转弯', '我今天遇到一件事'],
  };
}

export function answerLocally(mode: ModeId, input: string, context: LocalContext): EngineReply {
  const raw = cleanInput(input);
  switch (mode) {
    case 'explore': {
      const entry = findExploreEntry(raw);
      return entry ? exploreReply(entry) : exploreFallback(raw);
    }
    case 'english':
      return englishReply(raw, context);
    case 'homework':
      return homeworkReply(raw);
    case 'buddy':
      return buddyReply(raw, context);
    default:
      return exploreFallback(raw);
  }
}

export async function answerCompanion(request: CompanionRequest): Promise<EngineReply> {
  const { mode, input, context, ai, allowNetwork = true, signal } = request;

  if (ai.enabled && ai.endpoint.trim() && ai.model.trim()) {
    try {
      return await askAI({
        mode,
        input,
        history: context.history || [],
        profile: context.profile,
        settings: ai,
        signal,
      });
    } catch (error) {
      const local = answerLocally(mode, input, context);
      return {
        ...local,
        extra: {
          ...local.extra,
          tip: `${local.extra?.tip ? `${local.extra.tip} ` : ''}（AI 大脑刚才没有连上：${error instanceof Error ? error.message : '未知原因'}，已自动切换到离线小芽。）`,
        },
      };
    }
  }

  const local = answerLocally(mode, input, context);
  if (mode === 'explore' && allowNetwork && local.extra?.source !== '星芽知识库') {
    const wiki = await lookupWikipedia(input, signal);
    if (wiki) return wiki;
  }
  return local;
}

export function getDailyFactIndex(date = new Date()) {
  const start = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((date.getTime() - start.getTime()) / 86400000);
  return Math.abs(dayOfYear) % 12;
}

export function getModeIntro(mode: ModeId) {
  return MODES[mode].welcome;
}
