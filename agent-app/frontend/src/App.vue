<script setup>
import { ref, nextTick, onMounted } from "vue";
import {
  ElSelect,
  ElOption,
  ElOptionGroup,
  ElDialog,
  ElInput,
  ElButton,
  ElMessage,
} from "element-plus";
import { ElBubble } from "element-plus-x/es/components/bubble/index.mjs";
import {
  KeyRound,
  PanelLeft,
  PanelRight,
  FolderOpen,
  SquarePen,
  Settings2,
  ArrowUp,
  Paperclip,
  Square,
  GitBranch,
  Files,
  CodeXml,
  ScanSearch,
  MessageSquare,
  ChevronRight,
  X,
  Copy,
  Pencil,
  Trash2,
  Terminal,
  Check,
} from "lucide-vue-next";
import { marked } from "marked";
import DOMPurify from "dompurify";
const selected = ref(localStorage.getItem("works.model") || "");
function choose(model) {
  localStorage.setItem("works.model", model);
}
function groups(models = []) {
  return Object.groupBy(models, (id) =>
    id === "gpt-reserve" ? "其他" : "GPT " + id.split("-")[1],
  );
}
const innerWidthSafe = () => innerWidth > 760;
const side = ref(innerWidth > 760),
  panel = ref(false),
  settings = ref(false),
  key = ref(""),
  cfg = ref({}),
  project = ref({ files: [] });
const sessions = ref([]),
  id = ref(""),
  messages = ref([]),
  text = ref(""),
  run = ref(""),
  approval = ref(),
  activity = ref([]),
  input = ref(),
  feed = ref(),
  preview = ref(""),
  sourceText = ref(""),
  attachment = ref(),
  busy = ref(false);
const prompts = [
  [ScanSearch, "了解项目", "请阅读项目目录，解释项目结构和启动流程。"],
  [CodeXml, "审查代码", "请检查项目代码，列出最值得修复的问题和相关文件。"],
  [GitBranch, "制定计划", "请先了解项目，再为下一步开发制定计划。"],
];
const html = (s) =>
  DOMPurify.sanitize(marked.parse(s), {
    FORBID_TAGS: ["img", "style", "form", "video", "audio"],
    FORBID_ATTR: ["style"],
  });
async function api(path, body, method = body ? "POST" : "GET") {
  const res = await fetch("/api/v1/" + path, {
    method,
    headers: body ? { "Content-Type": "application/json" } : {},
    body: JSON.stringify(body),
  });
  const result = await res.json();
  if (!res.ok) {
    ElMessage.error(result.message || "请求失败");
    throw Error(result.message);
  }
  return result;
}
async function refresh() {
  sessions.value = await api("sessions");
}
async function load() {
  cfg.value = await api("settings");
  if (!cfg.value.models.includes(selected.value))
    selected.value = cfg.value.models.includes(cfg.value.model)
      ? cfg.value.model
      : "gpt-6-luna";
  project.value = await api("workspace");
  await refresh();
}
async function save() {
  await api("settings", { key: key.value });
  key.value = "";
  settings.value = false;
  await load();
  ElMessage.success("密钥已保存");
}
async function scroll() {
  await nextTick();
  feed.value.scrollTop = feed.value.scrollHeight;
}
async function select(s) {
  if (run.value || busy.value) return ElMessage.info("请先停止当前任务");
  busy.value = true;
  try {
    id.value = s?.id || "";
    localStorage.sessionId = id.value;
    messages.value = s ? await api("sessions/" + id.value + "/messages") : [];
    text.value = "";
    attachment.value = null;
    activity.value = [];
    if (innerWidth < 760) side.value = false;
    if (s) {
      const live = await api("sessions/" + id.value + "/active");
      if (live.id) listen(live.id);
    }
    scroll();
  } finally {
    busy.value = false;
  }
}
async function rename(s) {
  let title = prompt("会话名称", s.title);
  if (title?.trim()) {
    await api("sessions/" + s.id, { title }, "PATCH");
    refresh();
  }
}
async function remove(s) {
  if (confirm("删除这条会话及其记录？")) {
    await api("sessions/" + s.id, null, "DELETE");
    if (id.value === s.id) await select();
    refresh();
  }
}
function listen(r) {
  run.value = r;
  activity.value = [];
  messages.value.push({ role: "assistant", content: "" });
  const stream = new EventSource("/api/v1/runs/" + r + "/events");
  stream.onmessage = async (ev) => {
    const e = JSON.parse(ev.data),
      last = messages.value.at(-1);
    if (e.type === "delta") last.content += e.text;
    if (e.type === "tool")
      activity.value.push(
        {
          project_list: "浏览项目",
          project_read: "读取文件",
          project_write: "写入文件",
          project_shell: "请求执行命令",
        }[e.name] +
          " " +
          (e.path || ""),
      );
    if (e.type === "toolEnd")
      activity.value.push(e.error ? "工具执行失败" : "工具执行完成");
    if (e.type === "approval") approval.value = e;
    if (e.type === "decision") {
      approval.value = null;
      activity.value.push(e.ok ? "已允许命令" : "已拒绝命令");
    }
    if (["done", "closed"].includes(e.type)) {
      stream.close();
      approval.value = null;
      last.content = e.answer || "任务已中断";
      run.value = "";
      load();
    }
    scroll();
  };
}
async function send() {
  if (busy.value || run.value || !text.value.trim()) return;
  if (!cfg.value.ready) {
    settings.value = true;
    return;
  }
  busy.value = true;
  try {
    if (!id.value) {
      id.value = (await api("sessions", {})).id;
      localStorage.sessionId = id.value;
    }
    const q =
      text.value.trim() +
      (attachment.value
        ? "\n\n附件 " + attachment.value.name + "\n" + attachment.value.text
        : "");
    const r = await api("runs", {
      session: id.value,
      text: q,
      model: selected.value,
    });
    messages.value.push({ role: "user", content: q });
    attachment.value = null;
    text.value = "";
    listen(r.id);
    refresh();
    scroll();
  } finally {
    busy.value = false;
  }
}
async function attach(e) {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  if (f.size > 64000) return ElMessage.warning("请选用 64 KB 以内的文本");
  attachment.value = { name: f.name, text: await f.text() };
}
async function view(path) {
  sourceText.value = (
    await api("workspace/file?path=" + encodeURIComponent(path))
  ).text;
  preview.value = path;
}
function copy(s) {
  navigator.clipboard.writeText(s);
  ElMessage.success("已复制");
}
onMounted(async () => {
  await load();
  const s = sessions.value.find((x) => x.id === localStorage.sessionId);
  if (s) select(s);
});
</script>
<template>
  <div class="shell">
    <aside v-if="side">
      <div class="logo">
        <GitBranch /> 枝序 <small>AGENT</small
        ><button @click="side = false"><PanelLeft /></button>
      </div>
      <button class="new" @click="select()"><SquarePen />新建对话</button>
      <button
        class="link"
        @click="
          panel = !panel;
          side = innerWidthSafe();
        "
      >
        <FolderOpen />{{ project.name || "项目" }}<ChevronRight />
      </button>
      <label>最近对话</label>
      <div class="history">
        <div
          v-for="s in sessions"
          :key="s.id"
          :class="{ active: id === s.id }"
          @click="select(s)"
        >
          <MessageSquare /><span>{{ s.title }}</span
          ><button @click.stop="rename(s)"><Pencil /></button
          ><button @click.stop="remove(s)"><Trash2 /></button>
        </div>
        <p v-if="!sessions.length">对话会保存在这台电脑上</p>
      </div>
      <button class="link settings" @click="settings = true">
        <Settings2 />设置<span :class="{ dot: cfg.ready }">{{
          cfg.ready ? "已配置" : "待配置"
        }}</span>
      </button>
    </aside>
    <main>
      <header>
        <button v-if="!side" @click="side = true"><PanelLeft /></button
        ><FolderOpen />{{ project.name }} <i>/</i
        ><b>{{ sessions.find((s) => s.id === id)?.title || "新对话" }}</b
        ><button title="项目面板" @click="panel = !panel">
          <PanelRight />
        </button>
      </header>
      <section ref="feed" :class="{ empty: !messages.length }">
        <div class="wrap" v-if="messages.length">
          <article v-for="(m, i) in messages" :key="i">
            <ElBubble
              v-if="m.role === 'user'"
              :content="m.content"
              placement="end"
              :content-style="{
                whiteSpace: 'pre-wrap',
                background: '#efeee9',
                borderRadius: '16px',
              }"
            />
            <template v-else
              ><strong><GitBranch /> 枝序</strong>
              <details v-if="i === messages.length - 1 && activity.length">
                <summary>{{ activity.at(-1) }}</summary>
                <div v-for="a in activity">{{ a }}</div>
              </details>
              <div class="md" v-html="html(m.content || '正在处理…')"></div>
              <button v-if="m.content" title="复制" @click="copy(m.content)">
                <Copy /></button
            ></template>
          </article>
        </div>
        <div v-else class="welcome">
          <div class="art">
            <svg width="108" height="90" viewBox="0 0 108 90">
              <g fill="none" stroke="currentColor" stroke-width="2.5">
                <path
                  v-for="i in 9"
                  :d="
                    'M54 82 Q' +
                    (10 + i * 4) +
                    ' 43 ' +
                    (2 + i * 5) +
                    ' ' +
                    (49 - i * 4) +
                    ' Q60 30 54 82'
                  "
                />
                <path
                  v-for="i in 7"
                  :d="
                    'M54 82 Q' +
                    (91 - i * 4) +
                    ' 49 ' +
                    (105 - i * 6) +
                    ' ' +
                    (49 - i * 6) +
                    ' Q50 34 54 82'
                  "
                />
              </g>
            </svg>
          </div>
          <h1>今天想一起做点什么？</h1>
          <p>在 {{ project.name }} 中探索代码、修改文件或运行命令</p>
        </div>
      </section>
      <footer class="wrap">
        <div v-if="approval" class="approval">
          <b><Terminal /> 允许在 {{ project.name }} 中运行此命令？</b>
          <pre>{{ approval.command }}</pre>
          <button
            v-for="allow in [false, true]"
            @click="api('approvals/' + approval.id, { allow })"
          >
            {{ allow ? "允许一次" : "拒绝" }}
          </button>
        </div>
        <div class="composer">
          <button v-if="attachment" @click="attachment = null">
            {{ attachment.name }} <X />
          </button>
          <textarea
            ref="input"
            rows="3"
            placeholder="描述任务，或问一个关于代码的问题…"
            v-model="text"
            @keydown.enter.exact="
              (e) => {
                if (!e.isComposing) {
                  e.preventDefault();
                  send();
                }
              }
            "
          ></textarea>
          <div class="bar">
            <input type="file" hidden ref="upload" @change="attach" /><button
              title="添加文本附件"
              @click="$refs.upload.click()"
            >
              <Paperclip />
            </button>
            <ElSelect
              v-model="selected"
              class="model-picker"
              aria-label="选择模型"
              filterable
              placement="top-start"
              :disabled="!!run || busy"
              @change="choose"
              no-match-text="没有匹配的模型"
              :fit-input-width="false"
              popper-class="model-options"
            >
              <ElOptionGroup
                v-for="(items, label) in groups(cfg.models)"
                :key="label"
                :label="label"
              >
                <ElOption
                  v-for="model in items"
                  :label="model"
                  :value="model"
                  :key="model"
                /> </ElOptionGroup
            ></ElSelect>
            <button
              title="API 密钥设置"
              aria-label="API 密钥设置"
              @click="settings = true"
            >
              <KeyRound /><span class="light" :class="{ on: cfg.ready }"></span>
            </button>
            <button
              class="send"
              v-if="run"
              @click="api('runs/' + run + '/stop', {})"
            >
              <Square />
            </button>
            <button
              class="send"
              v-else
              :disabled="busy || !text.trim()"
              @click="send"
            >
              <ArrowUp />
            </button>
          </div>
        </div>
        <div v-if="!messages.length" class="prompts">
          <button
            v-for="[icon, name, q] in prompts"
            @click="
              text = q;
              input.focus();
            "
          >
            <component :is="icon" />{{ name }}
          </button>
        </div>
        <small v-else>可直接修改工作区文件 · 执行命令前询问</small>
      </footer>
    </main>
    <aside v-if="panel" class="right">
      <div class="logo">
        <Files /> 项目文件<button @click="panel = false"><X /></button>
      </div>
      <label>{{ project.name }} · {{ project.files.length }}</label>
      <div class="history">
        <button v-for="file in project.files" @click="view(file)">
          {{ file }}
        </button>
      </div>
    </aside>
    <ElDialog
      v-model="settings"
      @closed="key = ''"
      title="API 密钥设置"
      width="min(440px,92vw)"
      ><p>当前模型 · {{ selected }}</p>
      <p>{{ cfg.url }}</p>
      <ElInput
        type="password"
        v-model="key"
        :placeholder="
          cfg.ready ? '已配置，输入新密钥可替换' : '请输入云枢 API Key'
        "
      />
      <p>
        所有模型共用一把密钥，替换后从下一次请求生效。密钥保存在本机
        backend/.env。
      </p>
      <ElButton type="primary" :disabled="!key.trim()" @click="save">{{
        cfg.ready ? "替换密钥" : "保存密钥"
      }}</ElButton></ElDialog
    >
    <ElDialog
      :model-value="!!preview"
      @close="preview = ''"
      :title="preview"
      width="80%"
    >
      <pre>{{ sourceText }}</pre>
    </ElDialog>
  </div>
</template>
