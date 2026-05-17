# 创作者分析器

**功能：** 分析任意创作者的所有视频，提取内容，沉淀知识图谱

---

## 🎯 使用流程

```
用户ID/首页 → 获取视频列表 → 批量转文字 → AI分析 → 知识图谱
```

---

## 📁 文件说明

| 文件 | 功能 |
|------|------|
| `extract-videos.ts` | 从用户主页提取视频链接 |
| `batch-analyze.sh` | 批量处理所有视频 |
| `analysis-prompt.md` | AI分析模板 |
| `output-template.md` | 知识图谱输出模板 |

---

## 🚀 快速开始

### 步骤1：获取视频链接
```bash
# 输入用户首页URL
npx ts-node extract-videos.ts --user "https://v.douyin.com/xxxxx"

# 输出：videos.txt（视频链接列表）
```

### 步骤2：批量处理
```bash
# 批量转换所有视频为文字
sh batch-analyze.sh videos.txt

# 输出：texts/目录（所有视频的文本）
```

### 步骤3：AI分析
```bash
# 汇总分析所有文本
cat texts/*.txt | npx ts-node analyze.ts --output "知识图谱.md"
```

---

## 📊 输出示例

**知识图谱包含：**
- 核心观点库（30-50个核心观点）
- 内容结构模板（开头-中间-结尾）
- 选题方向分类（5-10个类别）
- 金句/钩子库（可复用的表达）
- 更新频率/时间规律
- 互动策略分析

---

## ⚠️ 使用须知

- 仅用于个人学习研究
- 尊重创作者版权
- 不用于商业用途
- 注意平台反爬规则
