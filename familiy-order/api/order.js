// api/order.js
// Vercel Serverless 函数：接收订单 → 推送到爸爸微信（通过 Server酱）

export default async function handler(req, res) {
  // 允许跨域（本地测试时有用，部署后同域其实不需要，但加上无妨）
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  // 处理预检请求
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: '只支持 POST' });
  }

  try {
    const { customer, note, items, orderText } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ success: false, error: '订单为空' });
    }

    // ========== 配置区：改成你的 Server酱 SendKey ==========
    // 去 https://sct.ftqq.com 微信扫码登录，复制 SendKey 填这里
    // 强烈建议用 Vercel 环境变量（见下文第 5 步），而不是硬编码
const SENDKEY=process.env.SERVERCHAN_KEY||'SCT509933Ts7ysc3u5mDUfeYlU19GCyJf7'; // ====================================================

    if (!SENDKEY || SENDKEY === 'SCT509933Ts7ysc3u5mDUfeYlU19GCyJf7') {
      return res.status(500).json({
        success: false,
        error: '未配置 SERVERCHAN_KEY，请在 Vercel 环境变量中设置'
      });
    }

    // 构建 Markdown 格式的订单内容（Server酱支持 markdown）
    const itemsMd = items.map(i => `- ${i.name} × ${i.quantity}`).join('\n');

    const title = `🍲 新点单：${customer}点了${items.length}道菜`;
    const desp = `
### 🍲 新点单来啦

**点单人：** ${customer}

**菜品：**
${itemsMd}

${note ? `**备注：** ${note}\n` : ''}
**时间：** ${new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })}

---
来自家庭点餐网页
`.trim();

    // 调用 Server酱 API 推送到微信
    const response = await fetch(`https://sctapi.ftqq.com/${SENDKEY}.send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        title: title,
        desp: desp
      })
    });

    const result = await response.json();

    // Server酱返回 code=0 表示成功
    if (result.code !== 0) {
      console.error('Server酱返回错误：', result);
      return res.status(500).json({
        success: false,
        error: `推送失败：${result.message || '未知错误'}`
      });
    }

    console.log('✅ 推送成功：', title);
    return res.status(200).json({ success: true });

  } catch (err) {
    console.error('❌ 服务异常：', err);
    return res.status(500).json({
      success: false,
      error: err.message || '服务器内部错误'
    });
  }
}