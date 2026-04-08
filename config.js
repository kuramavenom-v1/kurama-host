// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//           𖤍 Yoru Bot - Config 𖤍
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const config = {

    botName:    "𖤍Yoru𖤍",
    botTag:     "@Yoru",
    botVersion: "1.0.0",
    botDev:     "♡Jana♡",

    sessions:   "sessions",
    botNumber:  "201225286082",

    // ┌──────────────────────────────────────┐
    // │  👑 الأونر - الأرقام العادية        │
    // └──────────────────────────────────────┘
    owner: [
        "201002435496",
            "21320687419474",
            "201090224383",
            "201225286082",
            "4915510233070",
            "223858628030524",
            "201286920067",
    ],

    // ┌──────────────────────────────────────┐
    // │  👑 الأونر - أرقام LID الجديدة      │
    // └──────────────────────────────────────┘
    ownerLid: [
        "4642960339169",
    ],

    prems:    [],
    premsLid: [],

    prefix: /^[°•π÷×¶∆£¢€¥®™✓=|~!?#%^&.]/,

    ch: {
        main: "000000000000000000@newsletter",
    },

    theme: {
        border:    "⚡",
        icon:      "💎",
        separator: "━━━━━━━━━━━━━━━━━━━━━━",
        header:    (title) => `╔═══「 ⚡ ${title} ⚡ 」═══╗`,
        subHeader: (title) => `┌─「 💎 ${title} 」`,
        tail:      `╚══════════════════════╝`,
        subTail:   `└──────────────────────`,
        footer:    `〔 𖤍 Yoru 𖤍 〕`,
        row:       (key, val) => `│ ⚡ ${key}: 〘${val}〙`,
    },

    links: {
        channel: "https://whatsapp.com/channel/0029VbCJtCILI8YQz9VFQQ2w",
        group:   "https://chat.whatsapp.com/HsAfjrdXiCrHqfCC8GRRqE?mode=gi_t",
        support: "https://chat.whatsapp.com/HsAfjrdXiCrHqfCC8GRRqE?mode=gi_t",
        github:  "https://github.com/yourname/yourbot",
        dev:     "https://wa.me/201225286082",
    },

    images: {
        menu:       "https://file.garden/aauvg01sjleV_ic1/7ed94d6ff5a1314190fa5cefbe181d97.jpg",
        owner:      "https://file.garden/aauvg01sjleV_ic1/2.jpg",
        group:      "https://file.garden/aauvg01sjleV_ic1/3.jpg",
        economy:    "https://file.garden/aauvg01sjleV_ic1/4.jpg",
        games:      "https://file.garden/aauvg01sjleV_ic1/5.jpg",
        tools:      "https://file.garden/aauvg01sjleV_ic1/6.jpg",
        info:       "https://file.garden/aauvg01sjleV_ic1/7.jpg",
        downloader: "https://file.garden/aauvg01sjleV_ic1/8.jpg",
        ai:         "https://file.garden/aauvg01sjleV_ic1/9.jpg",
    },

    // ┌──────────────────────────────────────┐
    // │       ⚡ إعدادات الزرف               │
    // │  عدّل هنا وكل الأوامر هتاخد منه    │
    // └──────────────────────────────────────┘
    zarf: {
        // اسم الجروب بعد الزرف — لو فاضي هيستخدم اسم البوت تلقائياً
        groupName: "",

        // وصف الجروب بعد الزرف — لو فاضي هيتبنى من الروابط
        groupDesc: "",

        // رسالة المنشن — لو فاضية هتستخدم الرسالة الافتراضية
        mentionMsg: "",

        // الرسالة الختامية — لو فاضية هتستخدم الافتراضية
        finalMsg: "",
    },

    opts: {
        queque:    false,
        restrict:  false,
        noprint:   false,
        autoread:  true,
        autoReact: true,
    },
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//  تحويل لـ global
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
global.botName    = config.botName
global.botTag     = config.botTag
global.botVersion = config.botVersion
global.botDev     = config.botDev
global.sessions   = config.sessions
global.botNumber  = config.botNumber
global.owner      = config.owner
global.ownerLid   = config.ownerLid
global.prems      = config.prems
global.premsLid   = config.premsLid
global.prefix     = config.prefix
global.ch         = config.ch
global.theme      = config.theme
global.links      = config.links
global.images     = config.images
global.zarf       = config.zarf

// ✅ دمج مع opts الموجودة من yargs بدل الكتابة فوقيها
global.opts = { ...config.opts, ...(global.opts || {}) }

export default config
