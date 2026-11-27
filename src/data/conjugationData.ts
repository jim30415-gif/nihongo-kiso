import type { AdjSeed, VerbSeed } from '../types';

export const VERB_SEEDS: VerbSeed[] = [
  // N5 Core Verbs (All 3 groups + famous exceptions!)
  { id: 'vb-n5-01', level: 'N5', dictionary: '書く', ruby: '書[か]く', reading: 'かく', group: 'godan', meaningZh: '寫' },
  { id: 'vb-n5-02', level: 'N5', dictionary: '行く', ruby: '行[い]く', reading: 'いく', group: 'godan', meaningZh: '去', exceptionNote: 'て形・た形為特別促音便（行って／行った）' },
  { id: 'vb-n5-03', level: 'N5', dictionary: '泳ぐ', ruby: '泳[およ]ぐ', reading: 'およぐ', group: 'godan', meaningZh: '游泳' },
  { id: 'vb-n5-04', level: 'N5', dictionary: '話す', ruby: '話[はな]す', reading: 'はなす', group: 'godan', meaningZh: '說話、交談' },
  { id: 'vb-n5-05', level: 'N5', dictionary: '待つ', ruby: '待[ま]つ', reading: 'まつ', group: 'godan', meaningZh: '等待' },
  { id: 'vb-n5-06', level: 'N5', dictionary: '飲む', ruby: '飲[の]む', reading: 'のむ', group: 'godan', meaningZh: '喝、服藥' },
  { id: 'vb-n5-07', level: 'N5', dictionary: '遊ぶ', ruby: '遊[あそ]ぶ', reading: 'あそぶ', group: 'godan', meaningZh: '玩耍' },
  { id: 'vb-n5-08', level: 'N5', dictionary: '買う', ruby: '買[か]う', reading: 'かう', group: 'godan', meaningZh: '買', exceptionNote: 'ない形語尾變「わ」（買わない）' },
  { id: 'vb-n5-09', level: 'N5', dictionary: '帰る', ruby: '帰[かえ]る', reading: 'かえる', group: 'godan', meaningZh: '回家、回去', exceptionNote: '假性一段！雖為え段+る，卻是五段動詞（帰ります／帰って）' },
  { id: 'vb-n5-10', level: 'N5', dictionary: '食べる', ruby: '食[た]べる', reading: 'たべる', group: 'ichidan', meaningZh: '吃' },
  { id: 'vb-n5-11', level: 'N5', dictionary: '見る', ruby: '見[み]る', reading: 'みる', group: 'ichidan', meaningZh: '看' },
  { id: 'vb-n5-12', level: 'N5', dictionary: '起きる', ruby: '起[お]きる', reading: 'おきる', group: 'ichidan', meaningZh: '起床、發生' },
  { id: 'vb-n5-13', level: 'N5', dictionary: '来る', ruby: '来[く]る', reading: 'くる', group: 'irregular', meaningZh: '來', exceptionNote: 'カ行變格不規則：来(き)ます・来(こ)ない・来(き)て' },
  { id: 'vb-n5-14', level: 'N5', dictionary: 'する', ruby: 'する', reading: 'する', group: 'irregular', meaningZh: '做', exceptionNote: 'サ行變格不規則：します・しない・して・できる' },

  // N4 Verbs (potential, passive, causative, volitional, conditional)
  { id: 'vb-n4-01', level: 'N4', dictionary: '走る', ruby: '走[はし]る', reading: 'はしる', group: 'godan', meaningZh: '跑', exceptionNote: '假性一段！五段動詞（走らない／走って）' },
  { id: 'vb-n4-02', level: 'N4', dictionary: '選ぶ', ruby: '選[えら]ぶ', reading: 'えらぶ', group: 'godan', meaningZh: '選擇' },
  { id: 'vb-n4-03', level: 'N4', dictionary: '調べる', ruby: '調[しら]べる', reading: 'しらべる', group: 'ichidan', meaningZh: '調查、查詢' },
  { id: 'vb-n4-04', level: 'N4', dictionary: '覚える', ruby: '覚[おぼ]える', reading: 'おぼえる', group: 'ichidan', meaningZh: '記住、背起來' },
  { id: 'vb-n4-05', level: 'N4', dictionary: '間に合う', ruby: '間[ま]に合[あ]う', reading: 'まにあう', group: 'godan', meaningZh: '趕得上' },
  { id: 'vb-n4-06', level: 'N4', dictionary: '直す', ruby: '直[なお]す', reading: 'なおす', group: 'godan', meaningZh: '修理、改正' },
  { id: 'vb-n4-07', level: 'N4', dictionary: '死ぬ', ruby: '死[し]ぬ', reading: 'しぬ', group: 'godan', meaningZh: '死亡', exceptionNote: '現代日語唯一的「ぬ」結尾五段動詞（死んで／死んだ）' },

  // N3 Verbs (complex voice, passive/causative fluency)
  { id: 'vb-n3-01', level: 'N3', dictionary: '断る', ruby: '断[ことわ]る', reading: 'ことわる', group: 'godan', meaningZh: '拒絕、婉拒' },
  { id: 'vb-n3-02', level: 'N3', dictionary: '認める', ruby: '認[みと]める', reading: 'みとめる', group: 'ichidan', meaningZh: '承認、認可' },
  { id: 'vb-n3-03', level: 'N3', dictionary: '頼む', ruby: '頼[たの]む', reading: 'たのむ', group: 'godan', meaningZh: '拜託、委託' },
  { id: 'vb-n3-04', level: 'N3', dictionary: '諦める', ruby: '諦[あきら]める', reading: 'あきらめる', group: 'ichidan', meaningZh: '放棄' },
  { id: 'vb-n3-05', level: 'N3', dictionary: '気づく', ruby: '気[き]づく', reading: 'きづく', group: 'godan', meaningZh: '察覺、注意到' },

  // N2 & N1 Verbs (advanced morphology & formal contexts)
  { id: 'vb-n2-01', level: 'N2', dictionary: '補う', ruby: '補[おぎな]う', reading: 'おぎなう', group: 'godan', meaningZh: '彌補、補充' },
  { id: 'vb-n2-02', level: 'N2', dictionary: '省く', ruby: '省[はぶ]く', reading: 'はぶく', group: 'godan', meaningZh: '省去、剔除' },
  { id: 'vb-n2-03', level: 'N2', dictionary: '兼ねる', ruby: '兼[か]ねる', reading: 'かねる', group: 'ichidan', meaningZh: '兼任、兼顧' },
  { id: 'vb-n1-01', level: 'N1', dictionary: '培う', ruby: '培[つちか]う', reading: 'つちかう', group: 'godan', meaningZh: '培養、積累' },
  { id: 'vb-n1-02', level: 'N1', dictionary: '覆す', ruby: '覆[くつがえ]す', reading: 'くつがえす', group: 'godan', meaningZh: '推翻、顛覆' },
  { id: 'vb-n1-03', level: 'N1', dictionary: '怠る', ruby: '怠[おこた]る', reading: 'おこたる', group: 'godan', meaningZh: '怠惰、疏忽' },
];

export const ADJ_SEEDS: AdjSeed[] = [
  // N5 Adjectives
  { id: 'aj-n5-01', level: 'N5', dictionary: '高い', ruby: '高[たか]い', reading: 'たかい', adjType: 'i_adj', meaningZh: '高的、昂貴的' },
  { id: 'aj-n5-02', level: 'N5', dictionary: 'いい', ruby: 'いい', reading: 'いい', adjType: 'i_adj', meaningZh: '好的', trapNote: '必考特例！所有變化都從「よい」出發：よくない・よかった・よくて！' },
  { id: 'aj-n5-03', level: 'N5', dictionary: '新しい', ruby: '新[あたら]しい', reading: 'あたらしい', adjType: 'i_adj', meaningZh: '新的' },
  { id: 'aj-n5-04', level: 'N5', dictionary: '忙しい', ruby: '忙[いそが]しい', reading: 'いそがしい', adjType: 'i_adj', meaningZh: '忙碌的' },
  { id: 'aj-n5-05', level: 'N5', dictionary: '静か', ruby: '静[しず]か', reading: 'しずか', adjType: 'na_adj', meaningZh: '安靜的' },
  { id: 'aj-n5-06', level: 'N5', dictionary: 'きれい', ruby: 'きれい', reading: 'きれい', adjType: 'na_adj', meaningZh: '漂亮的、乾淨的', trapNote: '經典陷阱！字尾有「い」但其實是漢字「綺麗」，屬於な形容詞（きれいじゃない／きれいな部屋）！' },
  { id: 'aj-n5-07', level: 'N5', dictionary: '有名', ruby: '有名[ゆうめい]', reading: 'ゆうめい', adjType: 'na_adj', meaningZh: '有名的', trapNote: '發音以「い」結尾（ゆうめい），但為な形容詞（有名な店／有名ではない）！' },
  { id: 'aj-n5-08', level: 'N5', dictionary: '嫌い', ruby: '嫌[きら]い', reading: 'きらい', adjType: 'na_adj', meaningZh: '討厭的', trapNote: '經典陷阱！寫出「い」但屬於な形容詞（嫌いな食べ物／嫌いじゃない）！' },

  // N4 Adjectives
  { id: 'aj-n4-01', level: 'N4', dictionary: '細かい', ruby: '細[こま]かい', reading: 'こまかい', adjType: 'i_adj', meaningZh: '細微的、零散的' },
  { id: 'aj-n4-02', level: 'N4', dictionary: '複雑', ruby: '複雑[ふくざつ]', reading: 'ふくざつ', adjType: 'na_adj', meaningZh: '複雜的' },
  { id: 'aj-n4-03', level: 'N4', dictionary: '丁寧', ruby: '丁寧[ていねい]', reading: 'ていねい', adjType: 'na_adj', meaningZh: '禮貌的、細心的', trapNote: '長音「ていねい」結尾，為な形容詞（丁寧に説明する）！' },
  { id: 'aj-n4-04', level: 'N4', dictionary: '珍しい', ruby: '珍[めずら]しい', reading: 'めずらしい', adjType: 'i_adj', meaningZh: '稀奇的、罕見的' },

  // N3 Adjectives
  { id: 'aj-n3-01', level: 'N3', dictionary: '親しい', ruby: '親[した]しい', reading: 'したしい', adjType: 'i_adj', meaningZh: '親近的、熟識的' },
  { id: 'aj-n3-02', level: 'N3', dictionary: '的確', ruby: '的確[てきかく]', reading: 'てきかく', adjType: 'na_adj', meaningZh: '精準的、切中要害的' },
  { id: 'aj-n3-03', level: 'N3', dictionary: '怪しい', ruby: '怪[あや]しい', reading: 'あやしい', adjType: 'i_adj', meaningZh: '可疑的、靠不住的' },

  // N2 & N1 Adjectives
  { id: 'aj-n2-01', level: 'N2', dictionary: '柔軟', ruby: '柔軟[じゅうなん]', reading: 'じゅうなん', adjType: 'na_adj', meaningZh: '靈活的、柔軟的' },
  { id: 'aj-n2-02', level: 'N2', dictionary: '乏しい', ruby: '乏[とぼ]しい', reading: 'とぼしい', adjType: 'i_adj', meaningZh: '缺乏的、貧乏的' },
  { id: 'aj-n1-01', level: 'N1', dictionary: '疎か', ruby: '疎[おろそ]か', reading: 'おろそか', adjType: 'na_adj', meaningZh: '疏忽的、輕率的' },
  { id: 'aj-n1-02', level: 'N1', dictionary: '潔い', ruby: '潔[いさぎよ]い', reading: 'いさぎよい', adjType: 'i_adj', meaningZh: '乾脆俐落的、坦蕩的' },
];
