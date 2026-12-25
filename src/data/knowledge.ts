export interface ExploreEntry {
  id: string;
  keywords: string[];
  title: string;
  answer: string;
  analogy: string;
  wow: string;
  mission: string;
  followUps: string[];
}

export interface DailyFact {
  tag: string;
  title: string;
  text: string;
  question: string;
}

export interface Joke {
  setup: string;
  punchline: string;
  tag: string;
}

export interface Riddle {
  question: string;
  answer: string;
  hint: string;
}

export interface EnglishTopic {
  id: string;
  title: string;
  keywords: string[];
  intro: string;
  lines: string[];
  starters: string[];
  vocab: { word: string; phonetic: string; meaning: string }[];
}

export const EXPLORE_ENTRIES: ExploreEntry[] = [
  {
    id: 'twinkling-stars',
    keywords: ['星星', '眨眼', '闪烁', '一闪一闪', 'star', 'twinkle'],
    title: '星星为什么一闪一闪？',
    answer:
      '星星的光要穿过厚厚的大气层，才能到达我们的眼睛。空气在流动，冷热也不均匀，光线穿过时会被不停地折射，就像透过晃动的水面看灯光，所以星星看起来在一闪一闪。',
    analogy: '把大气层想成一层轻轻晃动的“空气毛玻璃”，星光穿过它时，方向会发生细小的变化。',
    wow: '离我们很近的行星通常没那么爱“眨眼”，很多闪得厉害的，其实是遥远的恒星。',
    mission: '今晚找一颗最亮的星，盯着看十秒，看看它是不是也会悄悄变色。',
    followUps: ['为什么白天看不到星星？', '行星和恒星有什么不一样？'],
  },
  {
    id: 'black-hole',
    keywords: ['黑洞', 'black hole', '事件视界', '奇点'],
    title: '黑洞里面到底有什么？',
    answer:
      '黑洞不是“空空的洞”，而是一块引力强到连光都逃不出去的区域。它的边界叫“事件视界”。视界里面可能藏着密度极高的奇点，但那里的物理规律我们还没完全弄明白。科学家主要靠观察黑洞周围的物质和引力波来研究它。',
    analogy: '想象一条瀑布：在某个边界之外，小船还能划走；一旦越过边界，连最快的“光快艇”也冲不回来。',
    wow: '黑洞并不像吸尘器那样到处乱吸东西。如果太阳突然变成同样质量的黑洞，地球也不会被“吸进去”。',
    mission: '下次看到吸尘器，记得告诉自己：黑洞可没有这么“贪吃”哦。',
    followUps: ['科学家怎么发现黑洞？', '掉进黑洞会发生什么？'],
  },
  {
    id: 'dinosaur-extinction',
    keywords: ['恐龙', '消失', '灭绝', 'dinosaur', '陨石', '小行星'],
    title: '恐龙为什么会消失？',
    answer:
      '大约 6600 万年前，一颗直径约 10 公里的小行星撞上了今天的墨西哥尤卡坦半岛。撞击带来大火、海啸和遮天蔽日的尘埃，阳光被挡住，植物大量减少，食物链随之崩溃，大多数非鸟类恐龙因此灭绝。',
    analogy: '就像教室里突然关灯、还断了粮，原本依赖阳光和植物生活的“食物链多米诺骨牌”一块接一块倒下。',
    wow: '恐龙没有完全消失！鸟类就是恐龙的后代，所以今天窗外的麻雀，其实也算“小恐龙”。',
    mission: '观察一只小鸟：它的羽毛、喙和走路姿势，有没有一点恐龙的味道？',
    followUps: ['恐龙都吃什么呢？', '如果小行星没撞地球会怎样？'],
  },
  {
    id: 'great-wall',
    keywords: ['长城', '万里长城', 'great wall', '城墙'],
    title: '长城到底有多长？',
    answer:
      '我们今天看到的长城，主要是明朝修建的，总长约 8851.8 公里。如果把战国到明朝历代修建的长城、壕沟和天然险阻都算上，2012 年公布的调查总长度是 21196.18 公里。它横跨许多山谷和沙漠，并不是一条笔直到底的墙。',
    analogy: '它更像一张由城墙、关隘、烽火台和天然山险连成的巨大“防护网”，而不是一根直线。',
    wow: '长城不是一天建成的，也不是一个朝代单独完成的，它像一部层层叠叠的历史书。',
    mission: '在地图上找一找山海关和嘉峪关，看看它们分别在长城的哪一头。',
    followUps: ['长城上的烽火台有什么用？', '为什么长城有的地方断了？'],
  },
  {
    id: 'moon-follow',
    keywords: ['月亮', '跟着我', '跟着走', 'moon', '视差'],
    title: '月亮为什么总跟着我走？',
    answer:
      '月亮其实没有跟着你，它离我们大约 38 万公里，实在太远了。你走路时，近处的树和房子飞快地从视野里退后，而远处的月亮在视野里几乎没怎么移动，大脑就会产生“它一直跟着我”的感觉，这叫运动视差。',
    analogy: '坐车时，路边的树一闪而过，远处的山却像一直停在窗外，是同一种道理。',
    wow: '月亮并没有追你，它正以大约每秒 1 公里的速度绕地球公转呢。',
    mission: '下次散步时，分别盯着近处的大树和远处的月亮走十步，看看谁“跑”得更快。',
    followUps: ['月亮为什么有圆有缺？', '人类第一次登月是什么时候？'],
  },
  {
    id: 'blue-sky',
    keywords: ['天空', '蓝色', '蓝的', 'sky', 'blue sky', '瑞利散射'],
    title: '天空为什么是蓝色的？',
    answer:
      '太阳光看起来是白色，其实混着红、橙、黄、绿、蓝、紫等颜色。空气里的小分子会把波长较短的蓝光向四面八方散射得更厉害，这叫“瑞利散射”。所以我们抬头时，看到的是被空气撒得到处都是的蓝光。',
    analogy: '蓝光像一群特别爱蹦跳的小弹珠，遇到空气分子就四处弹开；红光更像沉稳的大球，更容易直直穿过去。',
    wow: '紫光其实也会被散射，但太阳光里的紫光较少，人眼对紫色也不太敏感，所以天空看上去是蓝色。',
    mission: '傍晚再看一眼天空：太阳快落山时，光要穿过更厚的空气，天空会变成什么颜色？',
    followUps: ['为什么晚霞是红色的？', '海水为什么是蓝色的？'],
  },
  {
    id: 'volcano',
    keywords: ['火山', '喷发', '岩浆', 'volcano', '熔岩'],
    title: '火山为什么会喷发？',
    answer:
      '地球内部很热，一些岩石会熔化成岩浆。岩浆比周围岩石轻，会沿着地壳的裂缝向上挤。当岩浆里的气体越积越多、压力越来越大，就会连同火山灰、石块一起冲出地面，形成火山喷发。',
    analogy: '可以把它想成摇晃过的汽水：气泡带着液体往上冲，只差一个开口。',
    wow: '海底也有火山！有些海底火山慢慢长高，露出海面后还会变成岛屿，夏威夷群岛就是这样形成的。',
    mission: '用橡皮泥捏一座锥形山，在顶部留一个小口，看看“火山”长什么样。',
    followUps: ['岩浆和熔岩有什么不同？', '火山附近为什么还有人住？'],
  },
  {
    id: 'earthquake',
    keywords: ['地震', 'earthquake', '板块', '震源'],
    title: '地震是怎么发生的？',
    answer:
      '地球最外面的岩石圈不是一整块，而是分成许多“板块”。板块会非常缓慢地移动，在交界处互相挤压、摩擦。岩石被卡住时不断积累力量，某一天突然错动、释放能量，就产生了地震波，传到地面就是我们感觉到的地震。',
    analogy: '像两块粗糙的积木被用力推着：一开始推不动，力量越攒越多，突然“咔”地滑一下，桌子也跟着抖。',
    wow: '地震仪记录的是地面震动。科学家还能用地震波“给地球做 CT”，推测地核和地幔的样子。',
    mission: '和家人一起记住三个动作：伏地、遮挡、手抓牢。',
    followUps: ['为什么有的地方地震多？', '地震预警是怎么做到的？'],
  },
  {
    id: 'rainbow',
    keywords: ['彩虹', 'rainbow', '七种颜色', '雨后'],
    title: '彩虹是怎么挂到天上的？',
    answer:
      '雨后的空气里还留着许多小水滴。阳光斜着进入水滴时会折射、反射，再折射出来。不同颜色的光弯曲程度不同，就被分开，形成从外到内红、橙、黄、绿、蓝、靛、紫的彩带。',
    analogy: '每一颗小水滴都像一个迷你三棱镜，把白光拆成七种颜色，许多水滴一起合作，就拼出了彩虹。',
    wow: '看彩虹时要背对太阳。如果你坐飞机，有时还能看到一整圈圆形的彩虹！',
    mission: '晴天背对太阳，用喷壶向空中喷出水雾，试着造一道属于你的迷你彩虹。',
    followUps: ['为什么彩虹是弯的？', '双彩虹是怎么来的？'],
  },
  {
    id: 'blue-whale',
    keywords: ['蓝鲸', '鲸鱼', '最大', 'blue whale', '磷虾'],
    title: '蓝鲸到底有多大？',
    answer:
      '蓝鲸是地球上已知出现过的最大的动物，体长可达 30 米左右，体重可超过 150 吨。它的心脏大得像一辆小汽车，舌头就有一头大象那么重。虽然这么大，它主要吃小小的磷虾，每天能吃掉数吨。',
    analogy: '如果让一个小朋友沿着蓝鲸的背走，从尾巴走到头顶，差不多要走上二三十步。',
    wow: '蓝鲸是哺乳动物，要用肺呼吸，所以它会浮到海面喷气；它的声音很大，能在海里传播很远。',
    mission: '用一根 30 厘米的绳子代表蓝鲸的 3 米，再想一想：30 米需要多少根这样的绳子？',
    followUps: ['鲸鱼为什么会喷水？', '蓝鲸睡觉的时候会淹死吗？'],
  },
  {
    id: 'bee-dance',
    keywords: ['蜜蜂', '跳舞', '8字舞', 'bee', '蜂蜜'],
    title: '蜜蜂真的会跳舞报信吗？',
    answer:
      '真的！工蜂找到花蜜后，会回蜂巢跳“摇摆舞”。舞蹈直直摇摆的方向告诉同伴花朵相对于太阳的方向，摇摆持续的时间暗示距离。同伴用触角感受振动，就能按“舞步地图”找到花丛。',
    analogy: '就像在操场上用一套只有蜜蜂看得懂的广播体操，告诉同学：“往太阳右边走，大约 300 米，有零食！”',
    wow: '一只工蜂一生只能酿出大约十二分之一茶匙的蜂蜜，所以每一滴蜂蜜都很珍贵。',
    mission: '下次吃蜂蜜时，想一想：这甜甜的一勺，背后有多少只小蜜蜂在合作？',
    followUps: ['蜜蜂为什么重要？', '蜂巢为什么是六边形的？'],
  },
  {
    id: 'penguin',
    keywords: ['企鹅', '南极', 'penguin', '不会飞'],
    title: '企鹅为什么不怕冷？',
    answer:
      '企鹅有厚厚的脂肪层、密不透风的羽毛和绒羽，就像穿着高级羽绒服。它们还会抱团取暖，轮流站到背风的内圈。企鹅的翅膀变成了适合游泳的鳍状肢，所以它们不会飞，却是游泳高手。',
    analogy: '企鹅群就像一个会慢慢转动的“大暖炉”，每只企鹅都在帮别人挡风，也在被别人温暖。',
    wow: '企鹅并不都住在冰天雪地里。加拉帕戈斯企鹅就生活在赤道附近，不过那里有凉爽的洋流。',
    mission: '把手套和薄纸巾叠在一起吹气，感受一下“多层保温”的威力。',
    followUps: ['帝企鹅怎么孵蛋？', '企鹅游泳有多快？'],
  },
  {
    id: 'aurora',
    keywords: ['极光', 'aurora', '北极光', '南极光', '太阳风'],
    title: '天空为什么会发光跳舞？',
    answer:
      '太阳不断吹出带电粒子流，叫“太阳风”。它们到达地球附近时，会被地球磁场引向南北极上空，撞击高层大气里的氧和氮等气体，让气体发光：氧常发出绿色或红色光，氮会发出蓝紫色光，这就是极光。',
    analogy: '地球磁场像一把巨大的保护伞，把太阳风引向南北两端；高空气体则像会发光的荧光笔，被粒子一碰就亮起来。',
    wow: '国际空间站上的宇航员能从太空俯瞰极光，它像一圈会流动的绿色光幕。',
    mission: '记住一个词：太阳风。它不是普通的风，而是从太阳跑出来的带电粒子流。',
    followUps: ['在哪里最容易看到极光？', '地球磁场还有什么作用？'],
  },
  {
    id: 'saturn-rings',
    keywords: ['土星', '土星环', 'saturn', '行星环', '光环'],
    title: '土星环是什么做的？',
    answer:
      '土星环主要由无数冰块、岩石碎块和尘埃组成，也含有少量其他物质。它们大小不一，从沙粒到房子那么大都有，各自沿着轨道绕土星旋转。环看起来很宽，其实非常薄，平均厚度往往只有几十米到几百米。',
    analogy: '想象把无数颗大小不一的冰汤圆撒在一个巨大的操场上，让它们一起绕圈跑——这就是土星环的简化版。',
    wow: '土星环从一端到另一端可延伸约 28 万公里，但厚度相对于宽度，比一张纸还要薄得多。',
    mission: '把一张纸摊开，再想想“宽度像足球场、厚度像纸”的土星环，感受一下比例。',
    followUps: ['土星能浮在水上吗？', '其他行星也有环吗？'],
  },
  {
    id: 'sun',
    keywords: ['太阳', 'sun', '恒星', '核聚变', '阳光'],
    title: '太阳为什么会发光发热？',
    answer:
      '太阳是一颗恒星。它核心的温度约 1500 万摄氏度，压力极大，氢原子核在那里聚变成氦，同时释放出巨大能量。能量慢慢传到太阳表面，再以光和热的形式射向太空，地球上的阳光大约要走 8 分 20 秒才能到达。',
    analogy: '太阳内部像一座超级“核聚变发电站”，不过它靠的不是烧煤，而是原子核的合并。',
    wow: '太阳的直径约是地球的 109 倍，体积能装下大约 130 万个地球。',
    mission: '用手在阳光下和树荫下各放一会儿，感受颜色深浅与温度的关系。',
    followUps: ['太阳还能燃烧多久？', '太阳系是怎么形成的？'],
  },
  {
    id: 'earth-layers',
    keywords: ['地球内部', '地核', '地幔', '地壳', 'earth layer'],
    title: '地球里面藏着什么？',
    answer:
      '地球像一颗分层的“大鸡蛋”：最外面是薄薄的地壳；中间是很厚的地幔，里面的岩石能缓慢流动；再往里是液态的外核和固态的内核，主要成分是铁和镍。外核的流动还帮助地球产生磁场。',
    analogy: '如果把地球缩小成一个桃子，地壳薄得像桃皮，地幔像厚厚的果肉，地核就是最里面的桃核。',
    wow: '人类挖得最深的井也只有大约 12 公里，连地壳都没有挖穿。我们对地球内部的了解，很多来自地震波。',
    mission: '找一个熟鸡蛋，轻轻敲裂蛋壳，想一想：蛋壳、蛋白、蛋黄分别像地球的哪一层？',
    followUps: ['地球磁场有什么用？', '地震波怎么帮科学家“看”地球？'],
  },
  {
    id: 'mariana-trench',
    keywords: ['马里亚纳海沟', '海洋最深', '深海', '挑战者深渊', 'mariana'],
    title: '海洋最深的地方有多深？',
    answer:
      '海洋最深处是太平洋西部的马里亚纳海沟，其中“挑战者深渊”的深度大约有 10900 米，具体数字会随测量方法略有不同。把珠穆朗玛峰放进去，峰顶离海面还会空出 2000 多米。',
    analogy: '那里的水压相当于在你指甲盖上站着一头小汽车，所以只有特别设计的深潜器才能到达。',
    wow: '阳光几乎到不了那么深的地方，但深海并不是没有生命：那里还有靠海底热泉生活的奇特生物。',
    mission: '用“珠峰 8848 米 + 2000 多米”算一算，挑战者深渊大约有多深？',
    followUps: ['深海生物吃什么？', '人类去过马里亚纳海沟吗？'],
  },
  {
    id: 'everest',
    keywords: ['珠穆朗玛峰', '珠峰', '最高峰', 'everest', '喜马拉雅'],
    title: '珠穆朗玛峰有多高？',
    answer:
      '2020 年中国和尼泊尔联合公布，珠穆朗玛峰的雪面高程是 8848.86 米，它是世界上海拔最高的山峰。它位于喜马拉雅山脉，是印度洋板块挤压亚欧板块、让地壳隆升形成的。',
    analogy: '两块巨大的“岩石地毯”慢慢撞在一起，边缘被挤得拱起来，就成了高大的山脉。',
    wow: '珠峰还在缓慢长高，不过地震也可能让它暂时变矮一点。若从山脚到山顶量，夏威夷的冒纳凯阿火山其实更高。',
    mission: '在纸上画一座 8.8 厘米的小山，再标上 8848.86 米，感受一下比例。',
    followUps: ['登山者为什么要带氧气瓶？', '喜马拉雅山是怎么形成的？'],
  },
  {
    id: 'sahara',
    keywords: ['撒哈拉', '沙漠', 'sahara', '最大的沙漠'],
    title: '撒哈拉沙漠有多大？',
    answer:
      '撒哈拉沙漠位于非洲北部，面积约 920 万平方公里，和整个中国差不多大，是世界上最大的热带沙漠。不过，世界上最大的沙漠其实是南极洲——它降水极少，是“寒带沙漠”。',
    analogy: '撒哈拉像非洲头上戴的一顶巨大的金色帽子，不过它有过湿润的过去，岩画里还留着长颈鹿和河流的痕迹。',
    wow: '撒哈拉地下藏着巨大的淡水层，有些地方挖井就能得到水。沙漠里的绿洲，就是地下水靠近地表的地方。',
    mission: '在世界地图上找到非洲北部，用手指比一比撒哈拉和中国的面积。',
    followUps: ['沙漠里的动物怎么喝水？', '绿洲是怎么形成的？'],
  },
  {
    id: 'silk-road',
    keywords: ['丝绸之路', '张骞', 'silk road', '古代贸易', '长安'],
    title: '丝绸之路是一条路吗？',
    answer:
      '丝绸之路不是一条单独的路，而是一张连接亚洲、欧洲和非洲的古代贸易与交流网络。西汉时张骞出使西域，让中原与西域的联系更加紧密。商队沿着绿洲和山口前行，交换丝绸、瓷器、香料、玻璃、葡萄，也传播了音乐、技术和想法。',
    analogy: '它更像一张跨越沙漠和草原的“古代互联网”，只不过传递信息的不是电信号，而是骆驼商队和旅行者。',
    wow: '“丝绸之路”这个名字是后来德国地理学家李希霍芬在 19 世纪提出的，古代商旅并不会举着写有这四个字的牌子。',
    mission: '找一找餐桌上的葡萄、胡萝卜和核桃，它们都曾沿着丝绸之路旅行。',
    followUps: ['张骞是谁？', '海上丝绸之路是什么？'],
  },
  {
    id: 'pyramids',
    keywords: ['金字塔', '古埃及', 'pyramid', '胡夫', '狮身人面像'],
    title: '金字塔是怎么建成的？',
    answer:
      '古埃及金字塔是法老的陵墓，最著名的是吉萨金字塔群。胡夫金字塔原高约 146.6 米，大约建于 4500 多年前。考古发现表明，大量熟练工匠使用铜制工具、木橇、绳索、坡道和尼罗河运输，靠严密组织完成了建造，并不是外星人帮忙。',
    analogy: '就像一项古代“超级工程”：采石场是材料仓库，尼罗河是运输高速，工地上的工人则是工程师和建造者。',
    wow: '胡夫金字塔在将近 4000 年里都是世界上最高的人造建筑，直到中世纪英国建起更高的教堂尖塔。',
    mission: '用积木搭一座四棱锥，数一数它有几个面、几条棱、几个顶点。',
    followUps: ['木乃伊是怎么制作的？', '埃及人为什么要建金字塔？'],
  },
  {
    id: 'terracotta-army',
    keywords: ['兵马俑', '秦始皇', 'terracotta', '陶俑'],
    title: '兵马俑为什么被称为“世界第八大奇迹”？',
    answer:
      '兵马俑是秦始皇陵的陪葬坑，位于陕西西安临潼。1974 年，当地农民打井时发现了它们。坑里有成千上万件真人大小、排列整齐的陶制士兵、战马和战车，许多陶俑的发型、表情和姿势各不相同，为研究秦朝军队、服饰和工艺提供了珍贵资料。',
    analogy: '它像一支被时间按了“暂停键”的地下军团，泥土把它们藏了两千多年。',
    wow: '兵马俑原本有鲜艳的彩绘，但出土后接触空气，颜料中的一些成分很快脱落，所以保护工作特别重要。',
    mission: '画一个你自己的“小陶俑”，给它设计一个独一无二的发型。',
    followUps: ['秦始皇是谁？', '兵马俑是怎么被发现的？'],
  },
  {
    id: 'photosynthesis',
    keywords: ['光合作用', '植物', '叶子', '氧气', 'photosynthesis'],
    title: '植物真的会“吃饭”吗？',
    answer:
      '植物会自己制造食物！叶片里的叶绿体含有叶绿素，能吸收阳光，把根吸来的水和叶片吸收的二氧化碳变成葡萄糖，并释放氧气，这个过程叫光合作用。植物制造的糖，既供自己生长，也成了许多动物食物的起点。',
    analogy: '叶子像一座微型“太阳能厨房”：阳光是炉火，水和二氧化碳是食材，糖是成品，氧气是送出的“小礼物”。',
    wow: '我们呼吸的氧气，很大一部分来自海洋里的浮游植物。它们虽然很小，却是地球重要的“供氧员”。',
    mission: '把一片绿叶放在阳光下观察，想一想：它今天“开工做饭”需要哪三样东西？',
    followUps: ['为什么叶子是绿色的？', '晚上植物也会释放氧气吗？'],
  },
  {
    id: 'giraffe',
    keywords: ['长颈鹿', '脖子', 'giraffe', '舌头'],
    title: '长颈鹿的脖子为什么那么长？',
    answer:
      '长颈鹿的脖子大约有 1.8 到 2.4 米长，但它的颈椎骨和人类一样，只有 7 块，只是每一块都特别长。长脖子帮助它吃到高处的树叶、及时发现危险，也在争夺配偶时派上用场。它的舌头可长达约 45 厘米，颜色偏紫黑。',
    analogy: '不是多长出了很多块积木，而是把原来的 7 块积木每一块都拉长了。',
    wow: '长颈鹿的舌头又长又灵活，还能卷住带刺的金合欢树叶。深色舌头被认为有助于防晒。',
    mission: '摸摸自己的脖子后方，数一数你低头和抬头时，颈椎是怎样带着头转动的。',
    followUps: ['长颈鹿怎么睡觉？', '长颈鹿跑得有多快？'],
  },
  {
    id: 'ant',
    keywords: ['蚂蚁', '团队', 'ant', '信息素'],
    title: '蚂蚁为什么能排着队搬东西？',
    answer:
      '蚂蚁是群居昆虫。找到食物的蚂蚁回巢时，会沿途留下少量“信息素”，同伴用触角闻到后就会跟上来。走得越多，气味路线越明显，于是形成长长的队伍。它们还会通过触碰触角、分享食物来传递信息，是了不起的团队合作者。',
    analogy: '蚂蚁像在用“气味面包屑”画导航路线，后面的同伴只要顺着香味走，就不会迷路。',
    wow: '蚂蚁能举起比自己重很多倍的东西，但更厉害的是：一群蚂蚁能合作搬动比单只蚂蚁大得多的食物。',
    mission: '在安全的地方观察一队蚂蚁，注意它们碰面时会不会用触角“打招呼”。',
    followUps: ['蚂蚁有国王吗？', '蚂蚁为什么不会迷路？'],
  },
  {
    id: 'lightning',
    keywords: ['闪电', '打雷', '雷声', 'lightning', 'thunder'],
    title: '先看到闪电，还是先听到雷声？',
    answer:
      '先看到闪电。闪电是云里正负电荷分离后产生的强烈放电，温度极高，使周围空气瞬间膨胀，发出“雷声”。光跑得极快，每秒约 30 万公里；声音在空气里每秒大约只跑 340 米，所以光先到，声音后到。',
    analogy: '闪电和雷声其实几乎同时出发，只是“光选手”跑得太快，“声音选手”慢得多。',
    wow: '看到闪电后开始数秒，大约每过 3 秒，就说明雷声传来的距离多了 1 公里。如果雷声紧跟着闪电，就要赶紧到室内安全的地方。',
    mission: '记住：打雷时不要躲在大树下，也不要站在空旷高处的金属杆旁。',
    followUps: ['闪电为什么是弯弯曲曲的？', '雷雨天为什么不能躲在大树下？'],
  },
  {
    id: 'seasons',
    keywords: ['四季', '季节', '冬天', '夏天', '为什么有四季', 'season'],
    title: '四季是怎么来的？',
    answer:
      '四季主要由地球自转轴的倾斜造成。地轴相对于公转轨道平面倾斜约 23.5°，地球绕太阳公转时，不同半球得到的阳光直射程度和白天长短不断变化。北半球倾向太阳时是夏天，背离太阳时是冬天；南半球正好相反。',
    analogy: '拿着一盏台灯当地球，倾斜着绕另一盏“太阳灯”转圈，你会发现光有时直直照在北半球，有时斜斜照过来。',
    wow: '地球其实在 1 月初离太阳最近，但那时北半球正是冬天，所以四季不是由离太阳远近决定的。',
    mission: '用手电筒直照和斜照桌面，比一比哪块光斑更亮、更集中。',
    followUps: ['为什么夏天白天更长？', '南极和北极有四季吗？'],
  },
  {
    id: 'space-station',
    keywords: ['空间站', '宇航员', '失重', '太空站', 'iss', '国际空间站'],
    title: '宇航员在空间站里为什么会飘起来？',
    answer:
      '空间站里的“失重”不是因为没有引力，而是因为空间站和里面的宇航员一直在绕地球“自由下落”，同时又有很快的横向速度，于是不断“错过”地面。他们和空间站一起下落，彼此之间就感觉不到支持力，看起来像飘着。',
    analogy: '在快速下降的电梯里，你会短暂感觉身体轻飘飘的；空间站只是把这种“下落”变成了绕着地球持续转圈。',
    wow: '国际空间站大约每 90 分钟绕地球一圈，宇航员一天能看到约 16 次日出和日落。',
    mission: '把一个小球水平轻轻扔出，它划出弧线落地；扔得越快，它落得越远。这就是“绕地球转”的入门版。',
    followUps: ['宇航员在太空怎么喝水？', '空间站会不会掉下来？'],
  },
  {
    id: 'meteor',
    keywords: ['流星', '许愿', '陨石', 'meteor', '流星雨'],
    title: '流星是星星掉下来了吗？',
    answer:
      '不是。流星通常是太空中的小石块或尘埃——叫“流星体”——高速闯入地球大气层。它压缩前方的空气，产生高温并发光，划过天空形成一条亮线。大部分流星体在大气里就烧完了，少数落到地面才叫陨石。',
    analogy: '它更像一粒宇宙“小沙砾”冲进空气时摩擦发热，划出的一根闪亮火柴，而不是一颗大恒星掉下来。',
    wow: '流星雨常常来自彗星留下的尘埃带。地球每年经过这些“尘埃轨道”时，就会遇上成群的小颗粒。',
    mission: '查一查下一次适合观看的流星雨，记得到光污染少、视野开阔的地方，并让大人陪同。',
    followUps: ['流星雨是怎么形成的？', '陨石坑有多大？'],
  },
  {
    id: 'milky-way',
    keywords: ['银河系', '银河', 'milky way', '星系'],
    title: '银河系到底有多大？',
    answer:
      '银河系是一个棒旋星系，直径大约在 10 万到 20 万光年之间，包含约 1000 亿到 4000 亿颗恒星。我们的太阳只是其中一颗普通恒星，位于距离银河系中心约 2.6 万光年的猎户臂附近。',
    analogy: '如果银河系是一座巨大的旋转城市，太阳系只是郊区里一个不起眼的小街区，而地球是其中一栋小房子。',
    wow: '晴朗无月的夜晚，你看到横跨天空的淡淡光带，就是我们从银河系内部望向盘面时看到的星光。',
    mission: '下次在乡村或山顶的夜空，找一找那条朦胧的“牛奶路”。',
    followUps: ['宇宙里还有别的银河系吗？', '光年是什么单位？'],
  },
  {
    id: 'compass',
    keywords: ['指南针', '磁铁', '磁场', 'compass', '方向'],
    title: '指南针为什么总指向南北？',
    answer:
      '地球内部外核的液态铁镍流动，产生了地球磁场。指南针的磁针本身是一块小磁铁，会受到地磁场作用，大致沿着南北方向排列。严格来说，它指向的是地磁的磁极，和地理上的北极、南极有一点点偏差。',
    analogy: '地球像一块藏在行星内部的巨大磁铁，小小磁针只是顺着它的“磁场道路”排队站好。',
    wow: '地磁场一直在缓慢变化，甚至发生过磁极倒转。候鸟、海龟等动物也能感知地磁场，用来辨认方向。',
    mission: '拿一块条形磁铁和一枚回形针，试试隔着纸移动回形针，感受看不见的磁场。',
    followUps: ['地磁北极会移动吗？', '动物怎么利用磁场导航？'],
  },
];

export const DAILY_FACTS: DailyFact[] = [
  {
    tag: '宇宙',
    title: '金星上的一天比一年还长',
    text: '金星自转一圈约 243 个地球日，绕太阳一圈却只要约 225 个地球日。而且在金星上，太阳是从西边升起的。',
    question: '如果去金星过生日，你会先长一岁，还是先过完一天？',
  },
  {
    tag: '动物',
    title: '章鱼有“三个心脏”',
    text: '章鱼有两个心脏负责把血液送到鳃，另一个把血液送往全身。它的血液因含有血蓝蛋白而呈淡蓝色。',
    question: '为什么章鱼需要这么多心脏来帮它“泵血”？',
  },
  {
    tag: '自然',
    title: '蜂蜜可以保存很久',
    text: '蜂蜜含糖量高、水分少，又偏酸性，微生物很难在里面生长。考古学家曾在古埃及墓葬中发现仍可食用的蜂蜜。',
    question: '为什么面包放久了会发霉，蜂蜜却不容易坏？',
  },
  {
    tag: '地理',
    title: '珠峰不是“从山脚算起”最高的山',
    text: '珠穆朗玛峰是海拔最高的山；但如果从山脚到山顶量，夏威夷的冒纳凯阿火山更高，它的大部分山体藏在海里。',
    question: '“海拔最高”和“从山脚算最高”有什么不一样？',
  },
  {
    tag: '历史',
    title: '古罗马人用尿液刷牙？',
    text: '古罗马曾有人把尿液当作清洁牙齿的材料，因为其中的氨能帮助去污。不过这只是当时部分人的做法，并不是人人都这样。',
    question: '如果没有牙膏，你会用什么办法保持牙齿清洁？',
  },
  {
    tag: '身体',
    title: '你的骨头比钢铁还“扛压”',
    text: '同样重量下，骨骼的抗压能力很出色。骨头由胶原蛋白和矿物质组成，既坚硬又有韧性，不是越硬越好。',
    question: '为什么又硬又有弹性的材料，比单纯很硬的材料更不容易断？',
  },
  {
    tag: '科技',
    title: '第一张照片曝光了 8 小时',
    text: '1826 年，法国发明家涅普斯拍下《勒格拉的窗外景色》，曝光时间长达约 8 小时。今天手机按一下快门只要不到一秒。',
    question: '如果让你拍一张要等 8 小时的照片，你最想拍什么？',
  },
  {
    tag: '地理',
    title: '南极洲是最大的沙漠',
    text: '沙漠的关键是降水很少，而不是一定很热。南极洲几乎终年不化的冰雪让它成为地球上最大的沙漠。',
    question: '沙漠一定要很热吗？说说你的理由。',
  },
  {
    tag: '动物',
    title: '海獭睡觉时会手拉手',
    text: '海獭常仰面漂在水上休息，有时会互相拉住前爪，或抓住海藻，免得被水流冲散。',
    question: '如果你在海面漂流，会用什么办法不和小伙伴走散？',
  },
  {
    tag: '太空',
    title: '在太空里，水会变成圆球',
    text: '因为失重，水的表面张力会把它拉成近似球形。宇航员常常把漂浮的小水球含进嘴里，或者用吸管喝袋装水。',
    question: '如果一滴水没有重力往下拉，它为什么会自己缩成圆球？',
  },
  {
    tag: '植物',
    title: '向日葵并不是一直朝着太阳',
    text: '年轻向日葵在生长时，白天会跟着太阳转；成熟后，花盘通常固定朝东，帮助它吸收早晨的阳光、吸引传粉昆虫。',
    question: '向日葵成熟后为什么更愿意面向东方？',
  },
  {
    tag: '历史',
    title: '古代也有“快递驿站”',
    text: '中国秦汉时期已有较完善的邮驿制度，唐代驿站网络更加发达。信使换马、换人，让文书和军情能更快传递。',
    question: '没有手机和汽车，古人怎样让一封急信跑得更快？',
  },
];

export const JOKES: Joke[] = [
  { tag: '动物', setup: '为什么企鹅只有肚子是白的？', punchline: '因为它手太短，只洗得到肚子！' },
  { tag: '食物', setup: '面包走着走着，突然觉得肚子好饿。你猜它变成了什么？', punchline: '它变成了“饿”面包——法棍！' },
  { tag: '数字', setup: '0 对 8 说了一句话，8 立刻吓得倒下了。0 说了什么？', punchline: '“胖就胖呗，还系什么腰带！”' },
  { tag: '动物', setup: '什么动物最爱问“为什么”？', punchline: '猪——因为它总是“哼哼，为什么”！（猪：这锅我不背）' },
  { tag: '校园', setup: '为什么数学书总是很忧郁？', punchline: '因为它的“问题”太多了！' },
  { tag: '食物', setup: '香蕉为什么去上学？', punchline: '因为它想变成“香蕉博士”——不然就要被“剥皮”啦！' },
  { tag: '自然', setup: '风为什么跑得那么快？', punchline: '因为它不想被“抓住”呀！' },
  { tag: '动物', setup: '一只蚂蚁掉进了牛奶里，为什么没有被淹死？', punchline: '因为它游得一手好“蚁”泳！' },
  { tag: '数字', setup: '为什么 6 害怕 7？', punchline: '因为 7、8、9——7 把 9 吃了！（经典冷笑话，冷到要穿外套）' },
  { tag: '太空', setup: '宇航员为什么从不迷路？', punchline: '因为他们走到哪儿都有“星”光指路！' },
  { tag: '校园', setup: '铅笔为什么考试总拿第一名？', punchline: '因为它特别会“写”题！' },
  { tag: '动物', setup: '熊猫为什么总是顶着黑眼圈？', punchline: '因为它熬夜看“竹”本！' },
  { tag: '食物', setup: '鸡蛋为什么不敢迟到？', punchline: '因为它怕被老师“炒鱿鱼”！' },
  { tag: '自然', setup: '海浪为什么总爱拍沙滩？', punchline: '因为它想和沙滩“击个掌”！' },
  { tag: '动物', setup: '猫为什么不喜欢运动？', punchline: '因为它要保留体力，晚上继续“喵”准时机抓老鼠！' },
  { tag: '校园', setup: '字典爷爷为什么知识渊博？', punchline: '因为它肚子里全是“字”！' },
  { tag: '太空', setup: '月亮为什么不爱减肥？', punchline: '因为它怕瘦成一道“月牙”！' },
  { tag: '食物', setup: '玉米为什么很受欢迎？', punchline: '因为它走到哪儿都“粒粒皆辛苦”，还自带“爆”点！' },
];

export const RIDDLES: Riddle[] = [
  { question: '什么东西越洗越脏？', answer: '水', hint: '洗东西的时候，它把脏东西带走了。' },
  { question: '什么东西有头、有尾、有身体，却没有腿？', answer: '硬币', hint: '它常常住在你的零钱包里。' },
  { question: '什么东西白天工作，晚上休息，还会滴答滴答唱歌？', answer: '钟表', hint: '它负责提醒你时间。' },
  { question: '什么东西越分越多？', answer: '快乐', hint: '和别人分享它，不会变少。' },
  { question: '一个东西圆又圆，白天看不见，晚上挂天边。是什么？', answer: '月亮', hint: '它会变圆变弯。' },
  { question: '什么东西有很多牙齿，却从不咬人？', answer: '梳子', hint: '每天早上可能都会用到。' },
  { question: '什么东西越晒越湿？', answer: '毛巾（晾湿毛巾时，水被太阳晒得蒸发到空气里；若是湿毛巾，晒的是它本身）', hint: '这题是个小小的语言陷阱。' },
  { question: '有风不动，无风自动。是什么？', answer: '扇子', hint: '夏天很需要它。' },
  { question: '什么东西你能看见，却永远抓不住？', answer: '影子', hint: '有光的时候它才会出现。' },
  { question: '一个房间有四面墙，每个墙角都坐着一只猫，每只猫对面还有三只猫。房间里一共有几只猫？', answer: '4 只', hint: '每只猫对面的三只，其实就是另外三只猫。' },
  { question: '什么东西有耳朵，却听不见声音？', answer: '杯子（杯耳）', hint: '它常用来装水。' },
  { question: '小明的妈妈有三个孩子，老大叫大毛，老二叫二毛，老三叫什么？', answer: '小明', hint: '题目开头已经告诉你啦。' },
  { question: '什么东西没有翅膀，却能飞上天空？', answer: '时间（“时光飞逝”）或风筝（答案不唯一）', hint: '想想哪个词里有“飞”字。' },
  { question: '一根绳子对折两次后剪一刀，会变成几段？', answer: '3 段', hint: '在纸上画一画折痕，再剪剪看。' },
];

export const ENGLISH_TOPICS: EnglishTopic[] = [
  {
    id: 'animals',
    title: 'Favorite Animals',
    keywords: ['animal', 'animals', 'pet', 'cat', 'dog', 'panda', '动物', '宠物'],
    intro: "Great choice! Let's talk about animals. 🐼",
    lines: [
      'A: What’s your favorite animal?',
      'B: My favorite animal is the panda. It’s black and white and very cute.',
      'A: Why do you like it?',
      'B: Because it eats bamboo and looks like a fluffy ball!',
    ],
    starters: ['My favorite animal is…', 'I like … because …', 'It is … and …'],
    vocab: [
      { word: 'panda', phonetic: '/ˈpændə/', meaning: '熊猫' },
      { word: 'fluffy', phonetic: '/ˈflʌfi/', meaning: '毛茸茸的' },
      { word: 'bamboo', phonetic: '/ˌbæmˈbuː/', meaning: '竹子' },
    ],
  },
  {
    id: 'food',
    title: 'Yummy Food',
    keywords: ['food', 'eat', 'restaurant', 'order', 'noodle', 'rice', 'apple', '食物', '点餐', '吃'],
    intro: 'Welcome to Xiaoya’s Little Café! 🍎 What would you like today?',
    lines: [
      'Waiter: Hello! What would you like?',
      'You: I’d like a bowl of noodles, please.',
      'Waiter: Anything to drink?',
      'You: Yes, I’d like some apple juice. Thank you!',
    ],
    starters: ['I’d like…, please.', 'Can I have…?', 'It tastes…'],
    vocab: [
      { word: 'menu', phonetic: '/ˈmenjuː/', meaning: '菜单' },
      { word: 'delicious', phonetic: '/dɪˈlɪʃəs/', meaning: '美味的' },
      { word: 'juice', phonetic: '/dʒuːs/', meaning: '果汁' },
    ],
  },
  {
    id: 'self-intro',
    title: 'About Me',
    keywords: ['introduce', 'introduction', 'myself', 'self', 'name', '自我介绍', '介绍自己'],
    intro: "Let's make a bright self-introduction! 🌟",
    lines: [
      'Hello! My name is Mingming.',
      'I am nine years old. I am in Grade Three.',
      'I like reading and playing basketball.',
      'Nice to meet you!',
    ],
    starters: ['My name is…', 'I am … years old.', 'I like…'],
    vocab: [
      { word: 'grade', phonetic: '/ɡreɪd/', meaning: '年级' },
      { word: 'hobby', phonetic: '/ˈhɒbi/', meaning: '爱好' },
      { word: 'friendly', phonetic: '/ˈfrendli/', meaning: '友好的' },
    ],
  },
  {
    id: 'school',
    title: 'My School Day',
    keywords: ['school', 'class', 'teacher', 'subject', 'math', 'english', '学校', '课程'],
    intro: "Let's chat about your school day! 🎒",
    lines: [
      'A: What’s your favorite subject?',
      'B: My favorite subject is science.',
      'A: Why do you like it?',
      'B: Because we do fun experiments!',
    ],
    starters: ['My favorite subject is…', 'We have … on Mondays.', 'I like … because…'],
    vocab: [
      { word: 'subject', phonetic: '/ˈsʌbdʒɪkt/', meaning: '学科' },
      { word: 'experiment', phonetic: '/ɪkˈsperɪmənt/', meaning: '实验' },
      { word: 'library', phonetic: '/ˈlaɪbrəri/', meaning: '图书馆' },
    ],
  },
  {
    id: 'weather',
    title: 'Weather & Seasons',
    keywords: ['weather', 'sunny', 'rainy', 'season', 'spring', 'summer', 'winter', '天气', '季节'],
    intro: "Let's talk about today’s weather! ☀️",
    lines: [
      'A: What’s the weather like today?',
      'B: It’s sunny and warm.',
      'A: What do you like to do on sunny days?',
      'B: I like to ride my bike in the park.',
    ],
    starters: ['It’s … today.', 'I like … days.', 'In spring, I …'],
    vocab: [
      { word: 'sunny', phonetic: '/ˈsʌni/', meaning: '晴朗的' },
      { word: 'rainy', phonetic: '/ˈreɪni/', meaning: '下雨的' },
      { word: 'windy', phonetic: '/ˈwɪndi/', meaning: '有风的' },
    ],
  },
  {
    id: 'hobbies',
    title: 'My Hobbies',
    keywords: ['hobby', 'hobbies', 'like', 'reading', 'drawing', 'football', 'basketball', '爱好', '喜欢'],
    intro: "I love hearing about what you enjoy! 🎨",
    lines: [
      'A: What do you like doing after school?',
      'B: I like drawing pictures and playing football.',
      'A: That sounds fun! Who do you play with?',
      'B: I play with my friends in the park.',
    ],
    starters: ['I like + doing…', 'I’m good at…', 'I usually … after school.'],
    vocab: [
      { word: 'drawing', phonetic: '/ˈdrɔːɪŋ/', meaning: '画画' },
      { word: 'practice', phonetic: '/ˈpræktɪs/', meaning: '练习' },
      { word: 'after school', phonetic: '/ˈɑːftə skuːl/', meaning: '放学后' },
    ],
  },
  {
    id: 'family',
    title: 'My Family',
    keywords: ['family', 'mother', 'father', 'sister', 'brother', '家人', '爸爸', '妈妈'],
    intro: "Let's talk about your family! 👨‍👩‍👧",
    lines: [
      'A: How many people are there in your family?',
      'B: There are four people: my dad, my mum, my sister and me.',
      'A: What do you like doing together?',
      'B: We like cooking and going to the park together.',
    ],
    starters: ['There are … people in my family.', 'My … is …', 'We like … together.'],
    vocab: [
      { word: 'parents', phonetic: '/ˈpeərənts/', meaning: '父母' },
      { word: 'cousin', phonetic: '/ˈkʌzn/', meaning: '堂/表兄弟姐妹' },
      { word: 'together', phonetic: '/təˈɡeðə/', meaning: '一起' },
    ],
  },
  {
    id: 'travel',
    title: 'A Happy Trip',
    keywords: ['travel', 'trip', 'holiday', 'vacation', 'park', 'zoo', '旅行', '假期', '动物园'],
    intro: "Where would you like to go? Let's take an imaginary trip! ✈️",
    lines: [
      'A: Where did you go on your last holiday?',
      'B: I went to the zoo with my family.',
      'A: What did you see there?',
      'B: I saw two pandas and a tall giraffe. It was amazing!',
    ],
    starters: ['I went to…', 'I saw…', 'It was …!'],
    vocab: [
      { word: 'holiday', phonetic: '/ˈhɒlədeɪ/', meaning: '假期' },
      { word: 'amazing', phonetic: '/əˈmeɪzɪŋ/', meaning: '令人惊叹的' },
      { word: 'ticket', phonetic: '/ˈtɪkɪt/', meaning: '票' },
    ],
  },
];

export const DICTIONARY: Record<string, { word: string; phonetic: string; meaning: string }> = {
  apple: { word: 'apple', phonetic: '/ˈæpl/', meaning: '苹果' },
  banana: { word: 'banana', phonetic: '/bəˈnɑːnə/', meaning: '香蕉' },
  orange: { word: 'orange', phonetic: '/ˈɒrɪndʒ/', meaning: '橙子；橙色' },
  panda: { word: 'panda', phonetic: '/ˈpændə/', meaning: '熊猫' },
  dog: { word: 'dog', phonetic: '/dɒɡ/', meaning: '狗' },
  cat: { word: 'cat', phonetic: '/kæt/', meaning: '猫' },
  rabbit: { word: 'rabbit', phonetic: '/ˈræbɪt/', meaning: '兔子' },
  elephant: { word: 'elephant', phonetic: '/ˈelɪfənt/', meaning: '大象' },
  giraffe: { word: 'giraffe', phonetic: '/dʒəˈrɑːf/', meaning: '长颈鹿' },
  dolphin: { word: 'dolphin', phonetic: '/ˈdɒlfɪn/', meaning: '海豚' },
  penguin: { word: 'penguin', phonetic: '/ˈpeŋɡwɪn/', meaning: '企鹅' },
  dinosaur: { word: 'dinosaur', phonetic: '/ˈdaɪnəsɔː/', meaning: '恐龙' },
  book: { word: 'book', phonetic: '/bʊk/', meaning: '书' },
  pencil: { word: 'pencil', phonetic: '/ˈpensl/', meaning: '铅笔' },
  school: { word: 'school', phonetic: '/skuːl/', meaning: '学校' },
  teacher: { word: 'teacher', phonetic: '/ˈtiːtʃə/', meaning: '老师' },
  student: { word: 'student', phonetic: '/ˈstjuːdnt/', meaning: '学生' },
  friend: { word: 'friend', phonetic: '/frend/', meaning: '朋友' },
  family: { word: 'family', phonetic: '/ˈfæməli/', meaning: '家庭' },
  mother: { word: 'mother', phonetic: '/ˈmʌðə/', meaning: '妈妈' },
  father: { word: 'father', phonetic: '/ˈfɑːðə/', meaning: '爸爸' },
  happy: { word: 'happy', phonetic: '/ˈhæpi/', meaning: '开心的' },
  sad: { word: 'sad', phonetic: '/sæd/', meaning: '难过的' },
  excited: { word: 'excited', phonetic: '/ɪkˈsaɪtɪd/', meaning: '兴奋的' },
  beautiful: { word: 'beautiful', phonetic: '/ˈbjuːtɪfl/', meaning: '美丽的' },
  brave: { word: 'brave', phonetic: '/breɪv/', meaning: '勇敢的' },
  curious: { word: 'curious', phonetic: '/ˈkjʊəriəs/', meaning: '好奇的' },
  delicious: { word: 'delicious', phonetic: '/dɪˈlɪʃəs/', meaning: '美味的' },
  sunny: { word: 'sunny', phonetic: '/ˈsʌni/', meaning: '晴朗的' },
  rainbow: { word: 'rainbow', phonetic: '/ˈreɪnbəʊ/', meaning: '彩虹' },
  mountain: { word: 'mountain', phonetic: '/ˈmaʊntən/', meaning: '山' },
  river: { word: 'river', phonetic: '/ˈrɪvə/', meaning: '河流' },
  ocean: { word: 'ocean', phonetic: '/ˈəʊʃn/', meaning: '海洋' },
  forest: { word: 'forest', phonetic: '/ˈfɒrɪst/', meaning: '森林' },
  planet: { word: 'planet', phonetic: '/ˈplænɪt/', meaning: '行星' },
  star: { word: 'star', phonetic: '/stɑː/', meaning: '星星' },
  moon: { word: 'moon', phonetic: '/muːn/', meaning: '月亮' },
  sun: { word: 'sun', phonetic: '/sʌn/', meaning: '太阳' },
  space: { word: 'space', phonetic: '/speɪs/', meaning: '太空' },
  robot: { word: 'robot', phonetic: '/ˈrəʊbɒt/', meaning: '机器人' },
  music: { word: 'music', phonetic: '/ˈmjuːzɪk/', meaning: '音乐' },
  football: { word: 'football', phonetic: '/ˈfʊtbɔːl/', meaning: '足球' },
  basketball: { word: 'basketball', phonetic: '/ˈbɑːskɪtbɔːl/', meaning: '篮球' },
  swimming: { word: 'swimming', phonetic: '/ˈswɪmɪŋ/', meaning: '游泳' },
  reading: { word: 'reading', phonetic: '/ˈriːdɪŋ/', meaning: '阅读' },
  drawing: { word: 'drawing', phonetic: '/ˈdrɔːɪŋ/', meaning: '画画' },
};

export const CHINESE_TO_ENGLISH: { pattern: RegExp; english: string; hint: string }[] = [
  { pattern: /我喜欢(熊猫|小猫|小狗|苹果|香蕉|足球|篮球|画画|看书|音乐)/, english: 'I like …', hint: 'like 后面直接加上你喜欢的东西；如果是一个动作，常用“like + 动词-ing”。' },
  { pattern: /我的名字是|我叫/, english: 'My name is …', hint: '介绍名字最简单、最自然的说法。' },
  { pattern: /我今年.*岁/, english: 'I am … years old.', hint: '英语里说年龄用 be 动词 am，不用 have。' },
  { pattern: /我喜欢吃/, english: 'I like eating … / I like to eat …', hint: '表达“喜欢吃某物”的两种常用说法。' },
  { pattern: /你好|嗨/, english: 'Hello! / Hi!', hint: '和同学、老师打招呼都可以用。' },
  { pattern: /谢谢/, english: 'Thank you! / Thanks!', hint: '别人帮助你以后，别忘了说一句。' },
  { pattern: /我不知道/, english: "I don't know.", hint: 'don’t 是 do not 的缩写。' },
  { pattern: /再说一遍/, english: 'Can you say that again, please?', hint: '没听清时，礼貌地请对方重复。' },
  { pattern: /我(很)?开心/, english: "I'm happy. / I'm very happy.", hint: 'happy 表示开心。' },
  { pattern: /我(很)?难过/, english: "I'm sad.", hint: 'sad 表示难过。' },
  { pattern: /今天天气很好/, english: "The weather is nice today. / It's a nice day today.", hint: '聊天气的开场白。' },
];

export const POEMS: Record<string, { title: string; author: string; lines: string[]; meaning: string; feeling: string; followUps: string[] }> = {
  静夜思: {
    title: '静夜思',
    author: '唐 · 李白',
    lines: ['床前明月光，', '疑是地上霜。', '举头望明月，', '低头思故乡。'],
    meaning: '明亮的月光洒在床前，好像地上结了一层白霜。诗人抬头望着天上的明月，低下头就想起了远方的故乡。',
    feeling: '诗人用“举头”和“低头”两个动作，把看见月亮到思念家乡的感情自然地连了起来。一个“疑”字，写出月光太亮、太像霜的恍惚感。',
    followUps: ['“疑是地上霜”的“疑”是什么意思？', '还有哪些写月亮的古诗？'],
  },
  咏鹅: {
    title: '咏鹅',
    author: '唐 · 骆宾王',
    lines: ['鹅，鹅，鹅，', '曲项向天歌。', '白毛浮绿水，', '红掌拨清波。'],
    meaning: '大白鹅弯着脖子朝天空唱歌，雪白的羽毛浮在碧绿的水面上，红红的脚掌拨动着清清的水波。',
    feeling: '诗人从声音写到颜色，再写到动作：“白毛、绿水、红掌、清波”像一幅会动的画。开头连用三个“鹅”字，读出惊喜和喜爱。',
    followUps: ['“曲项”是什么意思？', '诗人写这首诗时只有七岁，他是怎么观察鹅的？'],
  },
  春晓: {
    title: '春晓',
    author: '唐 · 孟浩然',
    lines: ['春眠不觉晓，', '处处闻啼鸟。', '夜来风雨声，', '花落知多少。'],
    meaning: '春天睡得香甜，不知不觉天已经亮了。醒来听见到处都有鸟儿在叫。想起昨夜的风雨声，不知道有多少花儿被吹落了。',
    feeling: '前两句写听觉里的春天，后两句由眼前想到昨夜。诗人既喜爱春天，又对落花有一点点惋惜，读的时候可以前两句轻快、后两句放慢。',
    followUps: ['“不觉晓”的“晓”是什么意思？', '诗人是怎么知道夜里刮风下雨的？'],
  },
  登鹳雀楼: {
    title: '登鹳雀楼',
    author: '唐 · 王之涣',
    lines: ['白日依山尽，', '黄河入海流。', '欲穷千里目，', '更上一层楼。'],
    meaning: '夕阳靠着群山慢慢落下，黄河奔腾着流向大海。想要看到更远更美的风景，就要再登上一层楼。',
    feeling: '前两句写眼前的壮阔景色，后两句写出了积极向上的道理。今天人们常用“更上一层楼”来祝愿别人取得更大的进步。',
    followUps: ['鹳雀楼在哪里？', '“欲穷千里目”的“穷”是什么意思？'],
  },
};

export interface HomeworkConcept {
  id: string;
  keywords: string[];
  title: string;
  idea: string;
  steps: string[];
  example: string;
  tip: string;
}

export const HOMEWORK_CONCEPTS: HomeworkConcept[] = [
  {
    id: 'fraction',
    keywords: ['分数', '分母', '分子', '通分', '约分', '几分之几'],
    title: '分数加减法：先看“分母”是不是一家人',
    idea: '分母相同，表示每一份一样大，可以直接把分子相加减；分母不同，要先通分，把它们变成一样大的“小份”。',
    steps: ['看清分母是否相同。', '不同就先找最小公倍数通分。', '分母不变，分子相加减。', '结果能约分的要约成最简分数。'],
    example: '1/2 + 1/3 = 3/6 + 2/6 = 5/6。',
    tip: '分数加减法中，分母不能直接相加；它只是“份的大小”，不是被数的份数。',
  },
  {
    id: 'decimal',
    keywords: ['小数', '小数点', '进位', '退位'],
    title: '小数加减法：小数点一定要对齐',
    idea: '小数点对齐，就是把相同数位对齐：个位对个位，十分位对十分位，百分位对百分位。',
    steps: ['把小数点上下对齐。', '位数不够时，在末尾补 0。', '按整数加减法计算。', '最后把小数点照直落下来，并检查结果。'],
    example: '3.5 + 1.26 = 3.50 + 1.26 = 4.76。',
    tip: '“末尾对齐”适合小数乘法，不是小数加减法；加减法要“小数点对齐”。',
  },
  {
    id: 'area-perimeter',
    keywords: ['面积', '周长', '长方形', '正方形', '边长'],
    title: '周长和面积，别再傻傻分不清',
    idea: '周长是“绕着图形走一圈的长度”；面积是“图形里面铺了多少块大小相同的面积单位”。',
    steps: ['先问自己：求的是围一圈，还是铺里面？', '长方形周长 =（长 + 宽）× 2。', '长方形面积 = 长 × 宽。', '正方形周长 = 边长 × 4，面积 = 边长 × 边长。', '最后检查单位：周长用长度单位，面积用平方单位。'],
    example: '长 5 厘米、宽 3 厘米的长方形：周长 (5+3)×2=16 厘米，面积 5×3=15 平方厘米。',
    tip: '单位不同，不能直接比较“周长 16 厘米”和“面积 15 平方厘米”。',
  },
  {
    id: 'equation',
    keywords: ['方程', '解方程', '未知数', '等式', 'x是多少'],
    title: '解方程：像天平一样保持平衡',
    idea: '等号两边就像天平。只要两边同时做同样的事——同加、同减、同乘或同除以一个不为 0 的数——天平仍然平衡。',
    steps: ['先写“解：”。', '把含 x 的项留在一边，常数项移到另一边，移项要变号。', '两边同时除以 x 前面的系数。', '把答案代回原方程验算。'],
    example: '2x + 5 = 17 → 2x = 12 → x = 6。验算：2×6+5=17。',
    tip: '移项过等号时，加变减、减变加；算出答案后一定要代回去检查。',
  },
  {
    id: 'chicken-rabbit',
    keywords: ['鸡兔同笼', '鸡和兔', '头和脚', '几只脚'],
    title: '鸡兔同笼：先假设，再找差值',
    idea: '先假设全是鸡，算出脚数；和实际脚数比较，少掉的脚是因为把兔子也当成鸡了。每只兔子比鸡多 2 只脚，所以用少的脚数除以 2，就是兔子数。',
    steps: ['假设全是鸡：脚数 = 头数 × 2。', '实际脚数 − 假设脚数 = 少的脚数。', '每只兔比鸡多 2 只脚：兔数 = 少的脚数 ÷ 2。', '鸡数 = 总头数 − 兔数。', '检查头数和脚数是否都对。'],
    example: '35 个头、94 只脚：全当鸡有 35×2=70 只脚，少了 24 只，兔有 24÷2=12 只，鸡有 35−12=23 只。',
    tip: '也可以假设全是兔，方法一样；关键是每一步都写清楚它表示什么。',
  },
  {
    id: 'speed',
    keywords: ['速度', '路程', '时间', '相遇', '千米每小时', '每小时行'],
    title: '行程问题：抓住“速度 × 时间 = 路程”',
    idea: '无论题目怎么变，都先找速度、时间、路程三个量。相遇问题中，如果两人同时相向出发，可以用“速度和 × 相遇时间 = 总路程”。',
    steps: ['画一条线段图，标出出发点、方向和相遇点。', '看清是“速度”“时间”还是“路程”不知道。', '套用：路程 = 速度 × 时间。', '相遇问题：总路程 = 速度和 × 相遇时间。', '最后检查单位是否统一。'],
    example: '甲每小时走 4 千米，乙每小时走 5 千米，相向而行 2 小时相遇：(4+5)×2=18 千米。',
    tip: '单位要统一：如果速度是“千米/时”，时间就要用“小时”。',
  },
  {
    id: 'sum-difference',
    keywords: ['和差', '和倍', '差倍', '一共', '相差', '倍'],
    title: '和差倍问题：画线段图最清楚',
    idea: '把较小的量画成 1 份，较大的量按倍数画成几份。和倍用“和 ÷ 总份数”，差倍用“差 ÷ 份数差”。',
    steps: ['找出谁和谁在比较，谁是一倍数。', '画线段图：较小量 1 份，较大量几份。', '和倍：和 ÷（倍数+1）= 一倍量。', '差倍：差 ÷（倍数−1）= 一倍量。', '求出另一个量并验算。'],
    example: '和是 24，大数是小数的 3 倍：小数 = 24÷(3+1)=6，大数 = 6×3=18。',
    tip: '画图不是浪费时间，它能把藏在文字里的关系变得看得见。',
  },
  {
    id: 'reading',
    keywords: ['阅读理解', '短文', '中心思想', '概括', '段落大意', '读了这篇'],
    title: '阅读理解：答案要在文中找“证据”',
    idea: '阅读理解不是猜作者心思，而是带着问题回到文章里找线索，再用自己的话组织答案。',
    steps: ['先读题目，圈出关键词。', '再读文章，标出自然段和关键句。', '定位答案所在的段落，画出证据。', '按“问什么答什么”组织语言。', '概括主要内容可以用：谁 + 在什么情况下 + 做了什么 + 结果怎样。'],
    example: '问“为什么”，答案通常附近有“因为、所以、原来”；问“心情”，要结合人物的动作和语言。',
    tip: '答完整句子，不要只写一个词；能引用原文关键词，答案会更准确。',
  },
  {
    id: 'writing',
    keywords: ['作文', '写话', '日记', '怎么写', '开头', '结尾'],
    title: '作文小妙招：把“大场面”写成“小镜头”',
    idea: '不要只说“今天很开心”，而要写清楚你看到了什么、听到了什么、做了什么，让读者像看电影一样看见画面。',
    steps: ['开头：交代时间、地点、人物和事情。', '中间：挑一个最精彩的“小镜头”，写动作、语言、神态和心理。', '用上至少两种感官：看到的、听到的、闻到的、摸到的。', '结尾：写感受或收获，不要突然结束。', '写完读一遍，改掉重复和不顺的句子。'],
    example: '“我很紧张”可以改成：“我的手心全是汗，铅笔在纸上轻轻发抖，连呼吸都变慢了。”',
    tip: '一篇好作文不用写很多事，把一件小事写具体，就已经很动人。',
  },
];
