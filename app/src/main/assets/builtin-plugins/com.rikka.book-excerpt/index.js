// 书摘工作室 —— 华灯 / RikkaHub 插件后端
// 运行环境：QuickJS（ES5 子集，无 window/document，仅 fetch / dataStore / config / exports）

var DEFAULT_WATERMARK = "RikkaHub · 书摘";

function keyName(x) {
  if (typeof x === "string") return x;
  if (x && typeof x === "object") return x.key || x.name || x.path || "";
  return "";
}

function listKeys(prefix) {
  if (typeof dataStore === "undefined") return [];
  var r;
  try {
    r = dataStore.list(prefix);
  } catch (e) {
    return [];
  }
  if (!r) return [];
  if (Array.isArray(r)) return r.map(keyName).filter(Boolean);
  if (typeof r === "object") {
    if (Array.isArray(r.keys)) return r.keys.map(keyName).filter(Boolean);
    if (Array.isArray(r.items)) return r.items.map(keyName).filter(Boolean);
  }
  return [];
}

function safeGet(key) {
  try {
    return dataStore.get(key);
  } catch (e) {
    return null;
  }
}

function parseSaved(v) {
  if (v == null) return null;
  if (typeof v === "object") return v;
  try {
    return JSON.parse(String(v));
  } catch (e) {
    return { text: String(v) };
  }
}

function keyTime(k) {
  var m = String(k).match(/(\d{10,})/);
  return m ? Number(m[1]) : 0;
}

// 供 AI 调用的工具函数：保存书摘
function save_excerpt(params) {
  params = params || {};
  var text = String(params.text || "").trim();
  if (!text) {
    return { success: false, error: "摘录正文不能为空" };
  }
  var thought = String(params.thought || "").trim();
  var author = String(params.author || "").trim();
  var source = String(params.source || "").trim();

  var now = Date.now();
  var key = "excerpt:" + now + ":" + Math.random().toString(36).slice(2, 7);
  var payload = {
    id: key,
    text: text,
    thought: thought,
    author: author,
    source: source,
    savedAt: now
  };

  try {
    if (typeof dataStore !== "undefined") {
      dataStore.set(key, JSON.stringify(payload));
    }
    return {
      success: true,
      message: "书摘已成功保存至书摘工作室！",
      excerpt: payload
    };
  } catch (e) {
    return { success: false, error: "保存失败：" + (e && e.message ? e.message : String(e)) };
  }
}

// 供 AI 调用的工具函数：列出保存的书摘
function list_saved_excerpts(params) {
  params = params || {};
  var limit = Number(params.limit) || 10;
  var keys = listKeys("excerpt:");
  keys.sort(function (a, b) {
    return keyTime(b) - keyTime(a);
  });

  var list = [];
  var take = keys.slice(0, limit);
  for (var i = 0; i < take.length; i++) {
    var item = parseSaved(safeGet(take[i]));
    if (item) {
      list.push(item);
    }
  }

  return {
    success: true,
    total: keys.length,
    list: list
  };
}

// 插件详情页状态卡片
function renderCard() {
  var count = 0;
  try {
    count = listKeys("excerpt:").length;
  } catch (e) {}

  return {
    title: "📖 书摘工作室",
    items: [
      { label: "已存书摘", value: String(count) + " 条" },
      { label: "卡片工坊", value: "支持 8 套模板排版与长图导出" },
      { label: "AI 联动", value: "对话中可让 AI 调用 save_excerpt 存金句" }
    ],
    note: "点击小程序「书摘卡片工坊」开启排版与创作"
  };
}

// 导出供沙箱注册
exports.save_excerpt = save_excerpt;
exports.list_saved_excerpts = list_saved_excerpts;
exports.renderCard = renderCard;

